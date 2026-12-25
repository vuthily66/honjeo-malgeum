import type { DerivedWeather, RegionId, SpotAssessment, WeatherSnapshot } from '../types/weather';
import { REGIONS, SPOTS, SPOT_BY_ID } from '../data/jeju';
import { SUITABILITY_RANK, assessSpot, isCold } from './weatherLogic';
import type { Recommendation } from './recommend';
import { groupPicks, recommendationText, alternativeName, alternativeReason, badText, outlookText } from './recommendText';
import { dayTarget } from './booking';
import { spotOutlook } from './spotForecast';
import { round1 } from './format';
import type { Messages } from '../i18n/messages';
import type { PlaceNames } from '../i18n/context';
import { conditionLabel, isWetCaution, precipSummary, suitabilityText, windDirLabel } from '../i18n/labels';
import { matchPlace, normalizePlaceText } from '../i18n/placeAliases';
import { assessVisit, isGoodNow, openState, rankNightSpots } from './nightLogic';
import { answerForecast, detectForecastWhen } from './forecastAnswer';
import { hoursText, openStatusText } from './nightText';
import type { PlaceCardData } from './chatTopics';

/**
 * 날씨 도우미의 답변 엔진.
 * 외부 LLM 없이 화면에 있는 실시간 데이터만으로 답합니다.
 * 6개 언어의 핵심어로 의도를 고르고, 지명은 다국어 별칭 매처로 찾습니다.
 */

export type AssistantAction = { kind: 'cctv' | 'spots'; regionId: RegionId };

export interface AssistantReply {
  /** 화면 언어가 바뀌면 지난 답변도 새 언어로 다시 그릴 수 있게 함수로 둡니다 */
  render: (t: Messages, place: PlaceNames) => string;
  actions: AssistantAction[];
  /** 답하면서 바로 실행할 동작 (CCTV 열기 등) */
  autoAction?: AssistantAction;
  /** 추천 장소 카드 (선택지 답변) */
  cards?: PlaceCardData[];
  /** 앱에 목록이 없는 카페·주차장은 카카오맵 검색으로 */
  link?: { kind: 'cafe' | 'parking'; regionId: RegionId; url: string };
  /** 답하지 못했거나 도움말이면 선택지를 바로 아래에 다시 보여 줌 */
  suggest?: boolean;
}

/** 날씨를 받지 못했을 때: CCTV·도움말·내일 이후 예보만 답하고 나머지는 못 한다고 알립니다 */
export function answerWithoutWeather(text: string, currentId: RegionId, now: Date): AssistantReply | Promise<AssistantReply> {
  const match = matchPlace(text);
  const intents = detectIntents(text, match?.alias);
  if (intents.has('cctv')) return openCctvReply(match?.regionId ?? currentId);
  const when = detectForecastWhen(text);
  if (when) return answerForecast(when, match, now);
  return { render: (t) => t.data.chatUnavailable, actions: [] };
}

function openCctvReply(regionId: RegionId): AssistantReply {
  const action: AssistantAction = { kind: 'cctv', regionId };
  return { render: (t, place) => t.chat.answers.cctvOpening(place.regionName(regionId)), actions: [action], autoAction: action };
}

export interface AssistantContext {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  /** 홈 화면과 같은 추천 */
  plan: Recommendation;
  spotWeather: (spotId: string) => DerivedWeather;
  /** 야간 관광지 영업 상태 계산용 (테스트에서 시각을 고정할 수 있게) */
  now?: Date;
}

/* ───────── 의도 판별 ───────── */

type Intent = 'recommend' | 'help' | 'cctv' | 'ferry' | 'hike' | 'indoor' | 'night' | 'coast' | 'wind' | 'rain' | 'sunny' | 'weather';

/**
 * 라틴·키릴 핵심어는 낱말 앞부분이 맞아야 하고(“region” 속 “gio” 같은 오탐 방지),
 * 한글·한자·가나 핵심어는 띄어쓰기 없이 포함되기만 하면 됩니다.
 */
const KEYWORDS: Record<Intent, { words: string[]; cjk: string[] }> = {
  recommend: {
    words: ['recommend', 'suggest', 'nearest', 'closest', 'where should', 'where to go', 'goi y', 'de xuat', 'gan nhat', 'nen di dau', 'di dau', 'рекоменд', 'посовет', 'ближайш', 'куда'],
    cjk: ['추천', '어디갈', '어디로', '가까운', '推荐', '最近的', '去哪', 'おすすめ', '近い', 'どこへ', 'どこに行'],
  },
  help: {
    words: ['help', 'what can you', 'how to use', 'giup', 'huong dan', 'ban lam duoc gi', 'помощ', 'помоги', 'что ты умеешь', 'что умеешь'],
    cjk: ['도움', '도와', '사용법', '뭘물어', '무엇을물어', '뭐할수', '帮助', '怎么用', '你能做什么', 'ヘルプ', '使い方', '何ができ'],
  },
  cctv: {
    words: ['cctv', 'camera', 'webcam', 'live cam', 'livecam', 'video', 'may quay', 'hinh anh truc tiep', 'камер', 'видео', 'вебкам', 'трансляц'],
    cjk: ['cctv', '씨씨티비', '카메라', '영상', '라이브캠', '摄像', '监控', '監控', '直播', '画面', 'カメラ', 'ライブ', '映像', '監視'],
  },
  // 운항·입산 여부는 앱이 모르는 정보라, 날씨만 보고 ‘좋다’고 답하지 않게 따로 가려냅니다 ('배'는 KOREAN_FERRY에서)
  ferry: {
    words: ['ferry', 'ferries', 'boat', 'di pha', 'chuyen pha', 'pha di', 'pha ra', 'pha co', 'tau cao toc', 'tau ra dao', 'thuyen', 'паром', 'катер', 'корабл'],
    cjk: ['여객선', '도항선', '유람선', '페리', '渡轮', '轮渡', '船', 'フェリー'],
  },
  hike: {
    words: ['hike', 'hiking', 'climb', 'trek', 'leo nui', 'восхожд', 'подняться', 'треккинг', 'хайкинг', 'в поход'],
    cjk: ['등산', '등반', '산행', '탐방로', '하이킹', '트레킹', '登山', '爬山', '徒步', '山登り', 'ハイキング'],
  },
  indoor: {
    words: ['indoor', 'museum', 'trong nha', 'bao tang', 'музе', 'крыт', 'в помещени'],
    cjk: ['실내', '박물관', '미술관', '전시', '室内', '屋内', '博物馆', '美术馆', '博物館', '美術館'],
  },
  night: {
    // 베트남어 'tôi'(나)와 헷갈리지 않게 'tối'는 'tối nay'·'buổi tối'처럼 두 낱말로만
    words: ['tonight', 'night', 'evening', 'after dark', 'toi nay', 'buoi toi', 'ban dem', 'dem nay', 'cho dem', 've dem', 'вечер', 'ночь', 'ночн', 'ночью'],
    cjk: ['밤', '저녁', '야간', '야경', '야시장', '今晚', '晚上', '夜', 'ナイト', '晩'],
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

/** 한국어 '배'는 '배고파'·'재배' 등과 헷갈리지 않도록 운항에 쓰는 말이 뒤따를 때만 */
const KOREAN_FERRY = /배(가|는|편|를)?(뜨|뜰|뜬|떠|안뜨|안떠|못뜨|타|탈|운항|다니|시간|편|결항|끊)/;

function detectIntents(text: string, placeAlias: string | undefined): Set<Intent> {
  // 지명 부분을 지운 뒤 판별 (“비자림”의 “비”, “Iho Tewoo Beach”의 beach 등을 의도로 오해하지 않게)
  let compact = normalizePlaceText(text);
  if (placeAlias) compact = compact.replace(placeAlias, ' ');
  // 베트남어 giờ(시각·지금)는 gió(바람)와 성조만 달라, 결합 부호를 지우기 전에 뺍니다
  const spaced = ` ${spacedForm(text.normalize('NFC').replace(/((bây|mấy)\s+)?giờ/gi, ' '))}`.replace(/ (bay|may|\d+) gio(?= |$)/g, ' ');

  const found = new Set<Intent>();
  for (const intent of Object.keys(NORMALIZED_KEYWORDS) as Intent[]) {
    const { words, cjk } = NORMALIZED_KEYWORDS[intent];
    if (words.some((word) => spaced.includes(` ${word}`)) || cjk.some((word) => compact.includes(word))) {
      found.add(intent);
    }
  }
  if (KOREAN_RAIN.test(compact)) found.add('rain');
  if (KOREAN_FERRY.test(compact)) found.add('ferry');
  return found;
}

/* ───────── 답변 만들기 ───────── */

const verdictOf = ({ level, reason }: SpotAssessment, t: Messages) => {
  if (reason === 'needsRain') return t.assess.needsRain();
  if (level === 'good') return t.chat.answers.regionGood;
  if (level === 'caution') return isWetCaution(reason) ? t.chat.answers.regionCautionWet : t.chat.answers.regionCaution;
  if (level === 'dark') return t.assess.afterDark();
  return t.chat.answers.regionAvoid;
};

/** 야외 판정: 비·바람이 괜찮아도 추우면 추위 안내로 바꿉니다 */
const outdoorVerdict = (assessment: SpotAssessment, weather: DerivedWeather, t: Messages) =>
  assessment.level === 'good' && isCold(weather) ? t.chat.answers.regionCold : verdictOf(assessment, t);

const r1 = round1;

const regionActions = (regionId: RegionId): AssistantAction[] => [
  { kind: 'spots', regionId },
  { kind: 'cctv', regionId },
];

/** ☀️ 어디로 갈까: 홈 화면과 같은 추천 3가지(종합 · 날씨 · 거리)와 이유 */
function answerRecommend({ plan, now = new Date() }: AssistantContext): AssistantReply {
  return {
    render: (t, place) => recommendationText(plan, t, place, now),
    actions: groupPicks(plan).map(({ pick }) => ({ kind: 'spots', regionId: pick.regionId })),
  };
}

const weatherFacts = (name: string, weather: DerivedWeather, t: Messages) =>
  t.chat.answers.regionWeather({
    name,
    cond: conditionLabel(weather, t),
    temp: r1(weather.temp),
    feels: r1(weather.feelsLike),
    wind: r1(weather.windSpeed),
    precip: precipSummary(weather, t),
  });

/** 배 운항·입산 통제처럼 앱이 모르는 것을 물었을 때: 답 앞에 확인하라는 안내를 붙입니다 */
function withNote(reply: AssistantReply, note: 'ferryNote' | 'hikeNote'): AssistantReply {
  return { ...reply, render: (t, place) => `${t.chat.answers[note]} ${reply.render(t, place)}` };
}

/** ⛴️ 배: 운항 여부는 모르므로 좋고 나쁨 없이 날씨 수치만 */
function answerFerry(regionId: RegionId, { snapshot }: AssistantContext): AssistantReply {
  return {
    render: (t, place) => weatherFacts(place.regionName(regionId), snapshot.regions[regionId], t),
    actions: [{ kind: 'cctv', regionId }],
  };
}

/** 🏛️ 실내: 분류가 실내/전시인 곳을 적합도 → 지금 권역 순으로 (물어본 권역에 없으면 섬 전체에서) */
function answerIndoor(regionId: RegionId | undefined, { spotWeather, currentId, now = new Date() }: AssistantContext): AssistantReply {
  const all = SPOTS.filter((spot) => spot.category === '실내/전시');
  const inRegion = all.filter((spot) => spot.regionId === regionId);
  const picks = (inRegion.length > 0 ? inRegion : all)
    .map((spot) => ({ spot, assessment: assessVisit(spot, spotWeather(spot.id), now) }))
    .sort(
      (a, b) =>
        SUITABILITY_RANK[a.assessment.level] - SUITABILITY_RANK[b.assessment.level] ||
        Number(b.spot.regionId === currentId) - Number(a.spot.regionId === currentId),
    )
    .slice(0, 3);
  return {
    render: (t, place) =>
      t.chat.answers.indoorPicks(
        picks
          .map(({ spot, assessment }) => `${place.spotName(spot.id)} (${place.regionName(spot.regionId)}, ${suitabilityText(assessment, t)})`)
          .join(', '),
      ),
    actions: [{ kind: 'spots', regionId: picks[0].spot.regionId }],
  };
}

function answerRegion(regionId: RegionId, { snapshot }: AssistantContext): AssistantReply {
  const weather = snapshot.regions[regionId];
  // 산간은 바다가 아니라 오름(능선) 기준으로 봅니다
  const assessment = assessSpot(weather, regionId === 'hallasan' ? '오름' : '해변');
  return {
    render: (t, place) => `${weatherFacts(place.regionName(regionId), weather, t)} ${outdoorVerdict(assessment, weather, t)}`,
    actions: regionActions(regionId),
  };
}

function answerSpot(spotId: string, { spotWeather, plan, now = new Date() }: AssistantContext): AssistantReply {
  const spot = SPOT_BY_ID[spotId];
  const weather = spotWeather(spotId);
  const assessment = assessVisit(spot, weather, now);
  // 관광지 카드와 같은 계산: 도착할 때 예보와, 그때 나쁘면 대신 갈 곳
  const outlook = spotOutlook(dayTarget(spot, weather), { plan, now, spotWeather });
  return {
    render: (t, place) => {
      const lines = [
        `${weatherFacts(place.spotName(spotId), weather, t)} ${
          spot.category === '실내/전시' ? verdictOf(assessment, t) : outdoorVerdict(assessment, weather, t)
        }`,
      ];
      const arrival = outlookText(outlook, t, now);
      if (arrival) lines.push(`🕒 ${arrival}`);
      if (outlook.bad) {
        lines.push(`⚠️ ${badText(outlook, t)}`);
        if (outlook.alternatives.length === 0) lines.push(t.arrive.noAlternative);
        else lines.push(`${t.arrive.instead}:`);
        for (const item of outlook.alternatives) lines.push(`▪ ${alternativeName(item, place)} — ${alternativeReason(item, t, now)}`);
      }
      return lines.join('\n');
    },
    actions: regionActions(spot.regionId),
  };
}

function answerCoast(regionId: RegionId | undefined, { spotWeather, now = new Date() }: AssistantContext): AssistantReply {
  const beaches = SPOTS.filter((spot) => spot.category === '해변' && (!regionId || spot.regionId === regionId)).map(
    (spot) => {
      const weather = spotWeather(spot.id);
      return { spot, weather, assessment: assessVisit(spot, weather, now) };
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
          verdict: suitabilityText(windiest.assessment, t),
        }),
      actions: regionActions(regionId),
    };
  }
  return {
    render: (t, place) => {
      const strongest = t.chat.answers.coastWind({
        spot: place.spotName(windiest.spot.id),
        wind: r1(windiest.weather.windSpeed),
        verdict: suitabilityText(windiest.assessment, t),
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

/** 🌙 오늘 밤 갈 곳: 영업 중이고 비·강풍 걱정이 적은 곳 3곳 (비가 오면 지붕 있는 곳 우선) */
function answerNight(regionId: RegionId | undefined, wantsDry: boolean, { snapshot, currentId, now = new Date() }: AssistantContext): AssistantReply {
  // 실제로 비가 오는 권역이 있을 때만 ‘비가 와서’라고 말하고, 비 걱정 질문이면 비 없는 곳을 앞으로
  const raining = REGIONS.some((region) => snapshot.regions[region.id].precipType !== 'none');
  const preferDry = wantsDry || raining;
  let picks = rankNightSpots(snapshot.regions, now, { currentId, regionId }).filter(isGoodNow);
  // 권역을 콕 집었는데 그곳에 갈 곳이 없으면 섬 전체에서
  if (picks.length === 0 && regionId) picks = rankNightSpots(snapshot.regions, now, { currentId }).filter(isGoodNow);
  if (preferDry) {
    // 비 걱정: 지붕 있는 곳(‘비 오는 밤 추천’) → 비 안 오는 권역 순
    const dryRank = (pick: (typeof picks)[number]) => (pick.tags.includes('rainPick') ? 0 : pick.weather.precipType === 'none' ? 1 : 2);
    picks = picks.filter((pick) => dryRank(pick) < 2).sort((a, b) => dryRank(a) - dryRank(b) || b.score - a.score);
  }
  const top = picks.slice(0, 3);
  if (top.length === 0) return { render: (t) => t.chat.answers.nightNone, actions: [] };

  return {
    render: (t, place) => {
      const list = top
        .map((pick, index) => {
          const status = openStatusText(openState(pick.spot.hours, now), t);
          const tag = pick.tags.length > 0 ? ` · ${pick.tags.map((tag) => t.night.tags[tag]).join(' · ')}` : '';
          return `${index + 1}) ${place.nightName(pick.spot.id)} (${place.regionName(pick.spot.regionId)}, ${hoursText(pick.spot.hours, t)} · ${status}${tag}) ${Math.round(pick.weather.temp)}°C`;
        })
        .join(' / ');
      return raining ? t.chat.answers.nightRainPicks(list) : t.chat.answers.nightPicks(list);
    },
    actions: [{ kind: 'cctv', regionId: top[0].spot.regionId }],
  };
}

/** 사용자 질문(글 또는 음성 인식 결과)에 대한 답. 내일·모레 질문은 예보를 받아 오느라 Promise로 돌려줍니다 */
export function answerQuestion(text: string, context: AssistantContext): AssistantReply | Promise<AssistantReply> {
  const { snapshot, currentId, plan } = context;
  const match = matchPlace(text);
  const intents = detectIntents(text, match?.alias);
  const regionId = match?.regionId;

  const help: AssistantReply = { render: (t) => `${t.chat.answers.help} ${t.chat.answers.helpNight}`, actions: [], suggest: true };
  let reply: AssistantReply;
  if (intents.has('help') && !match) {
    return help;
  }
  const when = intents.has('cctv') ? null : detectForecastWhen(text);
  const note = intents.has('cctv') ? null : intents.has('ferry') ? 'ferryNote' : intents.has('hike') ? 'hikeNote' : null;
  if (when) {
    // 지명 없이 등산을 물으면 한라산으로 봅니다
    const target = match ?? (note === 'hikeNote' ? matchPlace('한라산') : null);
    const forecast = answerForecast(when, target, context.now ?? new Date());
    if (!note) return forecast;
    return forecast instanceof Promise ? forecast.then((answer) => withNote(answer, note)) : withNote(forecast, note);
  }

  if (intents.has('cctv')) {
    return openCctvReply(regionId ?? plan.primary?.regionId ?? currentId);
  } else if (note === 'ferryNote') {
    reply = withNote(answerFerry(regionId ?? currentId, context), note);
  } else if (note === 'hikeNote') {
    reply = withNote(match?.spotId ? answerSpot(match.spotId, context) : answerRegion(regionId ?? 'hallasan', context), note);
  } else if (intents.has('night') && !match?.spotId) {
    reply = answerNight(regionId, intents.has('rain'), context);
  } else if (intents.has('indoor') && !match?.spotId) {
    reply = answerIndoor(regionId, context);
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
  } else if (intents.has('sunny') || intents.has('weather') || intents.has('recommend')) {
    reply = answerRecommend(context);
  } else {
    return { render: (t) => t.chat.topics.unknown, actions: [], suggest: true };
  }

  return reply;
}

