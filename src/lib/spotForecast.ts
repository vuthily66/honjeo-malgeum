import type { DerivedWeather, HourForecast, PrecipType, RegionId, SpotCategory } from '../types/weather';
import { SPOTS, driveMinutes } from '../data/jeju';
import type { BookTarget } from './booking';
import { isGoodNow, assessVisit, rankNightSpots } from './nightLogic';
import { arrivalOf, forecastTime, isBad, type ArrivalWeather, type Recommendation, type RegionOption } from './recommend';
import { SUITABILITY_RANK, assessSpot, deriveWeather } from './weatherLogic';

/**
 * 관광지 하나의 ‘도착할 때 날씨’와 ‘대신 갈 곳’.
 * 권역 추천(lib/recommend.ts)이 계산한 결과를 그대로 이어 쓰므로 홈·AI 가이드와 어긋나지 않습니다.
 */

const HOUR_MS = 3_600_000;
const NEXT_HOURS = 3;
const MAX_ALTERNATIVES = 2;

export interface Alternative {
  kind: BookTarget['kind'];
  id: string;
  regionId: RegionId;
  /** 이동 시간 추정값 */
  minutes: number;
  arrival: ArrivalWeather;
  /** 비·강풍이 예보된 권역이지만 실내라서 고른 곳 */
  indoor: boolean;
  /** 도착한 뒤 3시간 안의 비 예보 */
  rainLater: { hour: number; precipType: PrecipType } | null;
}

export interface SpotOutlook {
  minutes: number;
  /** 예보를 받지 못했으면 null */
  arrival: ArrivalWeather | null;
  /** 도착할 때 이 관광지에 비·강풍이 문제가 됨 */
  bad: boolean;
  /** bad일 때만 채움 */
  alternatives: Alternative[];
}

/** 도착할 때 값으로 바꾼 화면용 날씨 (시간당 강수량은 예보에 없어 0) */
export function weatherAt(weather: DerivedWeather, at: Pick<ArrivalWeather, 'temp' | 'sky' | 'precipType' | 'pop' | 'windSpeed'>): DerivedWeather {
  return deriveWeather({ ...weather, temp: at.temp, sky: at.sky, precipType: at.precipType, pop: at.pop, windSpeed: at.windSpeed, rain1h: 0 });
}

const INDOOR: SpotCategory = '실내/전시';

/** 실내는 비가 와도 갈 수 있으므로 위험할 만큼 바람이 셀 때만 나쁨 */
const isBadFor = (indoor: boolean, weather: DerivedWeather, arrival: ArrivalWeather) =>
  indoor ? assessSpot(weatherAt(weather, arrival), INDOOR).level === 'avoid' : isBad(arrival);

/** 앞으로 1~3시간의 예보. 세 시간이 다 있지 않으면 있는 만큼만 */
export function nextHours(weather: DerivedWeather, now: Date): HourForecast[] {
  return (weather.hourly ?? [])
    .filter((entry) => {
      const ahead = forecastTime(entry) - now.getTime();
      return ahead > 0 && ahead <= NEXT_HOURS * HOUR_MS && entry.temp !== null && entry.sky !== null;
    })
    .slice(0, NEXT_HOURS);
}

interface OutlookContext {
  plan: Recommendation;
  now: Date;
  /** 낮 관광지의 날씨 (관광지 격자가 있으면 그 값, 없으면 권역 값) */
  spotWeather: (spotId: string) => DerivedWeather;
}

export function spotOutlook(target: Pick<BookTarget, 'kind' | 'id' | 'regionId' | 'indoor' | 'weather'>, context: OutlookContext): SpotOutlook {
  const { plan, now } = context;
  const minutes = driveMinutes(plan.current.regionId, target.regionId);
  const arrival = arrivalOf(target.weather, minutes, now.getTime() + minutes * 60_000);
  const bad = arrival !== null && isBadFor(target.indoor, target.weather, arrival);
  return { minutes, arrival, bad, alternatives: bad ? findAlternatives(target, context) : [] };
}

interface Candidate extends Alternative {
  rank: number;
}

/** 비·강풍이 없는 가까운 곳 먼저, 하나도 없으면 실내. 예보를 모르는 곳은 권하지 않습니다 */
function findAlternatives(target: Pick<BookTarget, 'kind' | 'id'>, context: OutlookContext): Alternative[] {
  const candidates = target.kind === 'night' ? nightCandidates(context) : dayCandidates(context);
  const others = candidates.filter((candidate) => candidate.id !== target.id);
  const dry = others.filter((candidate) => !candidate.indoor);
  return (dry.length > 0 ? dry : others)
    .sort((a, b) => Number(a.rainLater !== null) - Number(b.rainLater !== null) || a.minutes - b.minutes || a.rank - b.rank)
    .slice(0, MAX_ALTERNATIVES)
    .map(({ kind, id, regionId, minutes, arrival, indoor, rainLater }) => ({ kind, id, regionId, minutes, arrival, indoor, rainLater }));
}

const optionOf = (plan: Recommendation, regionId: RegionId): RegionOption => plan.options.find((option) => option.regionId === regionId)!;

function dayCandidates({ plan, now, spotWeather }: OutlookContext): Candidate[] {
  const list: Candidate[] = [];
  for (const spot of SPOTS) {
    const option = optionOf(plan, spot.regionId);
    const at = now.getTime() + option.minutes * 60_000;
    const weather = spotWeather(spot.id);
    const arrival = arrivalOf(weather, option.minutes, at);
    if (!arrival) continue;
    const wet = !option.visitable || isBad(arrival);
    const isIndoor = spot.category === INDOOR;
    if (wet && !isIndoor) continue;
    // 문 닫을 시간·해 진 뒤도 도착하는 시각으로 봅니다
    const { level, reason } = assessVisit(spot, weatherAt(weather, arrival), new Date(at));
    if (level === 'avoid' || level === 'dark' || reason === 'needsRain') continue;
    list.push({
      kind: 'day',
      id: spot.id,
      regionId: spot.regionId,
      minutes: option.minutes,
      arrival,
      indoor: wet,
      rainLater: option.outlook?.rain ?? null,
      rank: SUITABILITY_RANK[level],
    });
  }
  return list;
}

function nightCandidates({ plan, now }: OutlookContext): Candidate[] {
  return plan.options.flatMap((option) => {
    const { arrival, minutes, regionId, visitable, outlook } = option;
    if (!arrival) return [];
    const regions = { [regionId]: weatherAt(option.weather, arrival) } as Record<RegionId, DerivedWeather>;
    return rankNightSpots(regions, new Date(now.getTime() + minutes * 60_000), { regionId })
      .filter((pick) => isGoodNow(pick) && (visitable || pick.spot.covered))
      .map(({ spot, score }): Candidate => ({
        kind: 'night',
        id: spot.id,
        regionId,
        minutes,
        arrival,
        indoor: !visitable,
        rainLater: outlook?.rain ?? null,
        rank: -score,
      }));
  });
}
