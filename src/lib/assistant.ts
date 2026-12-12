import type { DerivedWeather, RegionId, Suitability, WeatherSnapshot } from '../types/weather';
import { REGIONS, SPOTS, SPOT_BY_ID } from '../data/jeju';
import { assessSpot, type EscapePlan } from './weatherLogic';
import { round1 } from './format';
import type { Messages } from '../i18n/messages';
import type { PlaceNames } from '../i18n/context';
import { conditionLabel, precipSummary, windDirLabel } from '../i18n/labels';
import { matchPlace, normalizePlaceText } from '../i18n/placeAliases';

/**
 * 날씨 도우미의 답변 엔진.
 * 외부 LLM 없이 화면에 있는 실시간(또는 시뮬레이션) 데이터만으로 답합니다.
 * 6개 언어의 핵심어로 의도를 고르고, 지명은 다국어 별칭 매처로 찾습니다.
 */

export type AssistantAction = { kind: 'cctv' | 'spots'; regionId: RegionId };

export interface AssistantReply {
  /** 화면 언어가 바뀌면 지난 답변도 새 언어로 다시 그릴 수 있게 함수로 둡니다 */
  render: (t: Messages, place: PlaceNames) => string;
  actions: AssistantAction[];
  /** 답하면서 바로 실행할 동작 (CCTV 열기 등) */
  autoAction?: AssistantAction;
}

export interface AssistantContext {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  plan: EscapePlan;
  spotWeather: (spotId: string) => DerivedWeather;
}

/* ───────── 의도 판별 ───────── */

type Intent = 'help' | 'cctv' | 'coast' | 'wind' | 'rain' | 'sunny' | 'weather';

/**
 * 라틴·키릴 핵심어는 낱말 앞부분이 맞아야 하고(“region” 속 “gio” 같은 오탐 방지),
 * 한글·한자·가나 핵심어는 띄어쓰기 없이 포함되기만 하면 됩니다.
 */
const KEYWORDS: Record<Intent, { words: string[]; cjk: string[] }> = {
  help: {
    words: ['help', 'what can you', 'how to use', 'giup', 'huong dan', 'ban lam duoc gi', 'помощ', 'помоги', 'что ты умеешь', 'что умеешь'],
    cjk: ['도움', '도와', '사용법', '뭘물어', '무엇을물어', '뭐할수', '帮助', '怎么用', '你能做什么', 'ヘルプ', '使い方', '何ができ'],
  },
  cctv: {
    words: ['cctv', 'camera', 'webcam', 'live cam', 'livecam', 'video', 'may quay', 'hinh anh truc tiep', 'камер', 'видео', 'вебкам', 'трансляц'],
    cjk: ['cctv', '씨씨티비', '카메라', '영상', '라이브캠', '摄像', '监控', '監控', '直播', '画面', 'カメラ', 'ライブ', '映像', '監視'],
  },
  coast: {
    words: ['beach', 'beaches', 'sea', 'coast', 'shore', 'ocean', 'wave', 'bien', 'bai bien', 'bo bien', 'пляж', 'море', 'морск', 'побереж', 'волн'],
    cjk: ['해변', '바다', '바닷', '해안', '해수욕장', '파도', '海边', '海滩', '海岸', '海浪', '大海', 'ビーチ', '海辺', '海水浴', '波'],
  },
  wind: {
    words: ['wind', 'gust', 'breez', 'gio', 'ветер', 'ветр', 'ветен'],
    cjk: ['바람', '풍속', '강풍', '风', '風'],
  },
  rain: {
    words: ['rain', 'shower', 'umbrella', 'storm', 'mua', 'дожд', 'ливен', 'ливн', 'зонт', 'осадк'],
    cjk: ['우산', '강수', '소나기', '장마', '雨', '降水', '伞', '傘'],
  },
  sunny: {
    words: ['sun', 'clear', 'bright', 'nang', 'quang dang', 'troi dep', 'солн', 'ясн'],
    cjk: ['맑', '화창', '햇빛', '햇볕', '쨍', '해뜬', '晴', '阳光', '陽光', '太阳', '日差し', '日光', '好天'],
  },
  weather: {
    words: ['weather', 'temperature', 'forecast', 'how is', 'thoi tiet', 'nhiet do', 'погод', 'температур', 'прогноз'],
    cjk: ['날씨', '기온', '온도', '어때', '天气', '气温', '天気', '気温', 'どう'],
  },
};

const NORMALIZED_KEYWORDS = Object.fromEntries(
  Object.entries(KEYWORDS).map(([intent, { words, cjk }]) => [
    intent,
    { words: words.map(spacedForm), cjk: cjk.map(normalizePlaceText) },
  ]),
) as Record<Intent, { words: string[]; cjk: string[] }>;

/** 낱말 경계를 살린 비교용 문자열 (결합 부호 제거, 문장부호 → 공백) */
function spacedForm(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .normalize('NFC')
    .replace(/[\p{P}\p{S}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 한국어 '비'는 '비자림'·'비교' 등과 헷갈리지 않도록 뒤따르는 글자로 확인합니다 */
const KOREAN_RAIN = /비(가|는|와|오|올|온|내|소식|도|$)|눈(이|오|와|올|온|내)/;

function detectIntents(text: string, placeAlias: string | undefined): Set<Intent> {
  // 지명 부분을 지운 뒤 판별 (“비자림”의 “비”, “Iho Tewoo Beach”의 beach 등을 의도로 오해하지 않게)
  let compact = normalizePlaceText(text);
  if (placeAlias) compact = compact.replace(placeAlias, ' ');
  const spaced = ` ${spacedForm(text)}`;

  const found = new Set<Intent>();
  for (const intent of Object.keys(NORMALIZED_KEYWORDS) as Intent[]) {
    const { words, cjk } = NORMALIZED_KEYWORDS[intent];
    if (words.some((word) => spaced.includes(` ${word}`)) || cjk.some((word) => compact.includes(word))) {
      found.add(intent);
    }
  }
  if (KOREAN_RAIN.test(compact)) found.add('rain');
  return found;
}

/* ───────── 답변 만들기 ───────── */

const verdictOf = (level: Suitability, t: Messages) =>
  level === 'good' ? t.chat.answers.regionGood : level === 'caution' ? t.chat.answers.regionCaution : t.chat.answers.regionAvoid;

const r1 = round1;
const temp = (weather: DerivedWeather) => Math.round(weather.temp);

function withSimNote(snapshot: WeatherSnapshot, render: AssistantReply['render']): AssistantReply['render'] {
  if (snapshot.source === 'kma') return render;
  return (t, place) => `${render(t, place)} ${t.chat.simNote}`;
}

const regionActions = (regionId: RegionId): AssistantAction[] => [
  { kind: 'spots', regionId },
  { kind: 'cctv', regionId },
];

function answerSunniest({ snapshot, currentId, plan }: AssistantContext): AssistantReply {
  const current = snapshot.regions[currentId];

  if (plan.kind === 'stay') {
    return {
      render: (t, place) =>
        t.chat.answers.stayHere({ name: place.regionName(currentId), cond: conditionLabel(current, t), temp: temp(current) }),
      actions: regionActions(currentId),
    };
  }
  if (plan.kind === 'escape' && plan.primary) {
    const { regionId, minutes, weather } = plan.primary;
    return {
      render: (t, place) =>
        t.chat.answers.sunniest({
          name: place.regionName(regionId),
          cond: conditionLabel(weather, t),
          temp: temp(weather),
          wind: r1(weather.windSpeed),
          minutes,
          from: place.regionName(currentId),
        }),
      actions: regionActions(regionId),
    };
  }

  const all = REGIONS.map((region) => ({ id: region.id, weather: snapshot.regions[region.id] }));
  if (all.every(({ weather }) => weather.tone === 'rainy')) {
    return { render: (t) => t.chat.answers.allRainy, actions: [] };
  }
  // 맑은 곳은 없을 때: 비 없는 곳 중 바람이 약하고 따뜻한 곳
  const best =
    plan.primary != null
      ? { id: plan.primary.regionId, weather: plan.primary.weather }
      : all
          .filter(({ weather }) => weather.tone !== 'rainy')
          .sort((a, b) => a.weather.windSpeed - b.weather.windSpeed || b.weather.temp - a.weather.temp)[0];
  return {
    render: (t, place) =>
      t.chat.answers.noSunny({ name: place.regionName(best.id), cond: conditionLabel(best.weather, t), temp: temp(best.weather) }),
    actions: regionActions(best.id),
  };
}

function answerRegion(regionId: RegionId, { snapshot }: AssistantContext): AssistantReply {
  const weather = snapshot.regions[regionId];
  const level = assessSpot(weather, '해변').level;
  return {
    render: (t, place) =>
      `${t.chat.answers.regionWeather({
        name: place.regionName(regionId),
        cond: conditionLabel(weather, t),
        temp: r1(weather.temp),
        feels: r1(weather.feelsLike),
        wind: r1(weather.windSpeed),
        precip: precipSummary(weather, t),
      })} ${verdictOf(level, t)}`,
    actions: regionActions(regionId),
  };
}

function answerSpot(spotId: string, { spotWeather }: AssistantContext): AssistantReply {
  const spot = SPOT_BY_ID[spotId];
  const weather = spotWeather(spotId);
  const level = assessSpot(weather, spot.category).level;
  return {
    render: (t, place) =>
      `${t.chat.answers.regionWeather({
        name: place.spotName(spotId),
        cond: conditionLabel(weather, t),
        temp: r1(weather.temp),
        feels: r1(weather.feelsLike),
        wind: r1(weather.windSpeed),
        precip: precipSummary(weather, t),
      })} ${verdictOf(level, t)}`,
    actions: regionActions(spot.regionId),
  };
}

function answerCoast(regionId: RegionId | undefined, { spotWeather }: AssistantContext): AssistantReply {
  const beaches = SPOTS.filter((spot) => spot.category === '해변' && (!regionId || spot.regionId === regionId)).map(
    (spot) => {
      const weather = spotWeather(spot.id);
      return { spot, weather, level: assessSpot(weather, '해변').level };
    },
  );
  if (beaches.length === 0 && regionId) return answerWind(regionId);

  const byWind = [...beaches].sort((a, b) => b.weather.windSpeed - a.weather.windSpeed);
  const windiest = byWind[0];
  const calmest = byWind[byWind.length - 1];

  if (regionId) {
    return {
      render: (t, place) =>
        t.chat.answers.coastRegion({
          name: place.regionName(regionId),
          spot: place.spotName(windiest.spot.id),
          wind: r1(windiest.weather.windSpeed),
          verdict: t.suitability[windiest.level],
        }),
      actions: regionActions(regionId),
    };
  }
  return {
    render: (t, place) => {
      const strongest = t.chat.answers.coastWind({
        spot: place.spotName(windiest.spot.id),
        wind: r1(windiest.weather.windSpeed),
        verdict: t.suitability[windiest.level],
      });
      if (calmest.spot.id === windiest.spot.id) return strongest;
      return `${strongest} ${t.chat.answers.coastCalm({ spot: place.spotName(calmest.spot.id), wind: r1(calmest.weather.windSpeed) })}`;
    },
    actions: regionActions(calmest.spot.regionId),
  };

  function answerWind(id: RegionId): AssistantReply {
    const weather = spotWeather(SPOTS.find((spot) => spot.regionId === id)!.id);
    return windReply(id, weather);
  }
}

function windReply(regionId: RegionId, weather: DerivedWeather): AssistantReply {
  return {
    render: (t, place) =>
      t.chat.answers.windRegion({ name: place.regionName(regionId), wind: r1(weather.windSpeed), dir: windDirLabel(weather.windDir, t) }),
    actions: regionActions(regionId),
  };
}

function answerRain({ snapshot }: AssistantContext): AssistantReply {
  const wet = REGIONS.filter((region) => snapshot.regions[region.id].precipType !== 'none');
  if (wet.length === 0) return { render: (t) => t.chat.answers.noRain, actions: [] };
  return {
    render: (t, place) =>
      t.chat.answers.rainWhere(
        wet.map((region) => `${place.regionName(region.id)} (${conditionLabel(snapshot.regions[region.id], t)})`).join(', '),
      ),
    actions: [],
  };
}

/** 사용자 질문(글 또는 음성 인식 결과)에 대한 답 */
export function answerQuestion(text: string, context: AssistantContext): AssistantReply {
  const { snapshot, currentId, plan } = context;
  const match = matchPlace(text);
  const intents = detectIntents(text, match?.alias);
  const regionId = match?.regionId;

  const help: AssistantReply = { render: (t) => t.chat.answers.help, actions: [] };
  let reply: AssistantReply;
  if (intents.has('help') && !match) {
    return help;
  } else if (intents.has('cctv')) {
    const target = regionId ?? plan.primary?.regionId ?? currentId;
    const action: AssistantAction = { kind: 'cctv', regionId: target };
    return { render: (t, place) => t.chat.answers.cctvOpening(place.regionName(target)), actions: [action], autoAction: action };
  } else if (intents.has('coast')) {
    reply = answerCoast(regionId, context);
  } else if (intents.has('wind')) {
    if (regionId) {
      reply = windReply(regionId, match?.spotId ? context.spotWeather(match.spotId) : snapshot.regions[regionId]);
    } else {
      const windiest = [...REGIONS].sort(
        (a, b) => snapshot.regions[b.id].windSpeed - snapshot.regions[a.id].windSpeed,
      )[0];
      reply = windReply(windiest.id, snapshot.regions[windiest.id]);
    }
  } else if (match?.spotId) {
    reply = answerSpot(match.spotId, context);
  } else if (regionId) {
    reply = answerRegion(regionId, context);
  } else if (intents.has('rain')) {
    reply = answerRain(context);
  } else if (intents.has('sunny') || intents.has('weather')) {
    reply = answerSunniest(context);
  } else {
    return help;
  }

  return { ...reply, render: withSimNote(snapshot, reply.render) };
}

