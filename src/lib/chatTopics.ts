import type { DerivedWeather, RegionId, SpotAssessment } from '../types/weather';
import { SPOTS, driveMinutes, type LatLng } from '../data/jeju';
import { NIGHT_SPOTS } from '../data/nightSpots';
import { spotInfo } from '../data/spotInfo';
import { haversineKm } from '../services/weatherApi';
import type { AssistantContext, AssistantReply } from './assistant';
import { dayTarget, nightTarget, type BookTarget } from './booking';
import { NIGHT_WIND_WARN, assessVisit, isGoodNow, openState, rankNightSpots, type OpenState } from './nightLogic';
import { kakaoSearchUrl } from './search';
import { SUITABILITY_RANK, isNightAt } from './weatherLogic';

/**
 * 도우미의 ‘선택지’ 답변: 누르면 지금 날씨에 맞는 말과 장소 카드를 돌려줍니다.
 * 홈의 추천 점수(lib/recommend.ts)는 바꾸지 않고, 그 결과(도착할 때 비·강풍 여부)만 가져다 씁니다.
 */

export const TOPIC_IDS = ['sunny', 'walk', 'rain', 'info'] as const;
export type TopicId = (typeof TOPIC_IDS)[number];

export interface PlaceCardData {
  kind: BookTarget['kind'];
  id: string;
  regionId: RegionId;
  /** 지금 권역에서 가는 시간 추정값 */
  minutes: number;
  /** 낮 관광지의 방문 적합도 (밤 관광지·날씨 없음이면 null) */
  assessment: SpotAssessment | null;
  open: OpenState;
  /** 날씨를 받지 못했으면 null */
  target: BookTarget | null;
}

/** 이 풍속(m/s) 미만이면 ‘바람이 약하다’고 봄 (홈 추천의 기준과 같음) */
const CALM_WIND_MS = 6;
/** ‘걷기 좋은 곳’에서는 반나절 넘게 걸리는 등산 코스를 뺌 */
const WALK_MAX_MINUTES = 120;
const MAX_CARDS = 3;
const MAX_NEARBY = 4;
const MAX_PER_REGION = 2;

/** 카카오맵 검색에 쓸 동네 이름 */
const SEARCH_AREA: Record<RegionId, string> = {
  'jeju-city': '제주시',
  'aewol-hallim': '애월',
  'seongsan-gujwa': '성산',
  'seogwipo-jungmun': '중문',
  'pyoseon-namwon': '표선',
  hallasan: '어리목',
};

const canEnter = ({ status }: OpenState) => status === 'open' || status === 'always' || status === 'closingSoon';

interface Candidate extends PlaceCardData {
  target: BookTarget;
  weather: DerivedWeather;
  outdoor: boolean;
}

/** 지금 출발하면 들어갈 수 있는 곳. 해가 졌으면 밤에 열려 있다고 확인된 곳만 */
function candidates({ snapshot, currentId, spotWeather, now = new Date() }: AssistantContext): Candidate[] {
  const arriveAt = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  if (isNightAt(now)) {
    return rankNightSpots(snapshot.regions, now, { currentId }).flatMap((pick) => {
      const { spot, weather, open } = pick;
      const minutes = driveMinutes(currentId, spot.regionId);
      const target = nightTarget(spot, weather);
      if (!canEnter(open) || !canEnter(openState(spot.hours, arriveAt(minutes)))) return [];
      // 실내는 비가 와도 되지만, 가는 길이 위험할 만큼 바람이 세면 뺌
      if (!isGoodNow(pick) && !(target.indoor && weather.windSpeed < NIGHT_WIND_WARN)) return [];
      return [{ kind: 'night' as const, id: spot.id, regionId: spot.regionId, minutes, assessment: null, open, target, weather, outdoor: !target.indoor }];
    });
  }
  return SPOTS.flatMap((spot) => {
    const weather = spotWeather(spot.id);
    const minutes = driveMinutes(currentId, spot.regionId);
    const hours = spotInfo(spot.id).hours ?? null;
    const open = openState(hours, now);
    const target = dayTarget(spot, weather);
    if (!canEnter(open) || !canEnter(openState(hours, arriveAt(minutes)))) return [];
    // 도착하면 해가 진 뒤인 곳도 뺌
    if (assessVisit(spot, weather, arriveAt(minutes)).level === 'dark') return [];
    const assessment = assessVisit(spot, weather, now);
    if (assessment.level === 'avoid' || assessment.level === 'dark') return [];
    return [{ kind: 'day' as const, id: spot.id, regionId: spot.regionId, minutes, assessment, open, target, weather, outdoor: !target.indoor }];
  });
}

/** 한 지역만 늘어놓지 않게 고르되, 모자라면 나머지로 채움 */
function pick(sorted: Candidate[]): Candidate[] {
  const count = new Map<RegionId, number>();
  const spread: Candidate[] = [];
  const rest: Candidate[] = [];
  for (const item of sorted) {
    const used = count.get(item.regionId) ?? 0;
    count.set(item.regionId, used + 1);
    (used < MAX_PER_REGION ? spread : rest).push(item);
  }
  return [...spread, ...rest].slice(0, MAX_CARDS);
}

const rankOf = ({ assessment }: Candidate) => (assessment ? SUITABILITY_RANK[assessment.level] : 0);

export function answerTopic(topic: Exclude<TopicId, 'info'>, context: AssistantContext): AssistantReply {
  const { plan, snapshot, currentId, now = new Date() } = context;
  const night = isNightAt(now);
  const all = candidates(context);
  const visitable = new Set(plan.options.filter((option) => option.visitable).map((option) => option.regionId));
  const outdoor = all.filter((item) => item.outdoor && visitable.has(item.regionId) && !item.weather.isPrecipitating);
  const indoor = all.filter((item) => !item.outdoor).sort((a, b) => a.minutes - b.minutes || rankOf(a) - rankOf(b));

  if (topic === 'rain') {
    const raining = snapshot.regions[currentId].isPrecipitating;
    return {
      render: (t, place) => {
        const p = t.chat.topics;
        const first = raining ? p.rainNow(place.regionName(currentId)) : p.rainNot(place.regionName(currentId));
        return `${first} ${indoor.length > 0 ? p.indoor : p.none} ${p.cafe}`;
      },
      actions: [],
      cards: pick(indoor),
      link: { kind: 'cafe', regionId: currentId, url: kakaoSearchUrl(`${SEARCH_AREA[currentId]} 실내 카페`) },
    };
  }

  // 비·강풍이 없는 야외가 하나도 없으면 실내로
  if (outdoor.length === 0) {
    return {
      render: (t) => (indoor.length > 0 ? `${t.chat.topics.noOutdoor} ${t.chat.topics.indoor}` : t.chat.topics.none),
      actions: [],
      cards: pick(indoor),
    };
  }

  if (topic === 'sunny') {
    const sunny = outdoor.filter((item) => item.weather.tone === 'sunny');
    const list = (sunny.length > 0 ? sunny : outdoor).sort((a, b) => rankOf(a) - rankOf(b) || a.minutes - b.minutes);
    return {
      render: ({ chat: { topics: p } }) => (night ? p.sunnyNight : sunny.length > 0 ? p.sunny : p.sunnyNone),
      actions: [],
      cards: pick(list),
    };
  }

  const walks = outdoor.filter((item) => spotInfo(item.id).minutes <= WALK_MAX_MINUTES);
  const calm = walks.filter((item) => item.weather.windSpeed < CALM_WIND_MS);
  const list = (calm.length > 0 ? calm : walks).sort((a, b) => a.weather.windSpeed - b.weather.windSpeed || a.minutes - b.minutes);
  return {
    render: ({ chat: { topics: p } }) =>
      list.length === 0 ? p.none : `${calm.length > 0 ? p.walk : p.walkWindy}${night ? ` ${p.dark}` : ''}`,
    actions: [],
    cards: pick(list),
  };
}

interface NearbyContext {
  currentId: RegionId;
  now: Date;
  /** 사용자 GPS 위치 (없으면 지금 권역에서 가까운 순) */
  position: LatLng | null;
  /** 날씨를 받지 못했으면 null */
  weather: Pick<AssistantContext, 'snapshot' | 'spotWeather'> | null;
}

/** 🅿️ 주변 관광지의 운영시간·주차. 날씨를 못 받았어도 답함 */
export function answerNearby({ currentId, now, position, weather }: NearbyContext): AssistantReply {
  const night = isNightAt(now);
  const places = night
    ? NIGHT_SPOTS.map((spot) => ({
        spot,
        open: openState(spot.hours, now),
        target: weather && nightTarget(spot, weather.snapshot.regions[spot.regionId]),
        assessment: null,
      }))
    : SPOTS.map((spot) => ({
        spot,
        open: openState(spotInfo(spot.id).hours ?? null, now),
        target: weather && dayTarget(spot, weather.spotWeather(spot.id)),
        assessment: weather && assessVisit(spot, weather.spotWeather(spot.id), now),
      }));
  const cards = places
    .map(({ spot, open, target, assessment }) => {
      const minutes = driveMinutes(currentId, spot.regionId);
      const distance = position ? haversineKm(position[0], position[1], spot.position[0], spot.position[1]) : minutes;
      const card: PlaceCardData = { kind: night ? 'night' : 'day', id: spot.id, regionId: spot.regionId, minutes, assessment, open, target };
      return { card, distance };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_NEARBY)
    .map(({ card }) => card)
    .sort((a, b) => Number(canEnter(b.open)) - Number(canEnter(a.open)));
  return {
    render: (t, place) => `${position ? t.chat.topics.nearMe : t.chat.topics.nearRegion(place.regionName(currentId))} ${t.chat.topics.parking}`,
    actions: [],
    cards,
    link: { kind: 'parking', regionId: currentId, url: kakaoSearchUrl(`${SEARCH_AREA[currentId]} 주차장`) },
  };
}
