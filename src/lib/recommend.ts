import type { DerivedWeather, HourForecast, PrecipType, RegionId, SkyState } from '../types/weather';
import { REGIONS, driveMinutes } from '../data/jeju';
import { calcFeelsLike, isCold, STRONG_WIND_MS } from './weatherLogic';

/**
 * 홈과 AI 가이드가 함께 쓰는 추천 함수.
 *   best    날씨가 가장 좋은 곳: 지금 관측값만 비교 (거리는 보지 않음)
 *   overall 종합 추천: 도착 예정 시각의 예보 + 이동 시간 + 도착 뒤 3시간 예보
 *   nearest 가장 가까운 방문 가능 지역: 지금도 도착할 때도 비·강풍이 없는 곳 중 이동 시간이 가장 짧은 곳
 * 문장은 만들지 않고 이유 코드만 돌려줍니다 (문장은 lib/recommendText.ts).
 */

/** 도착한 뒤 비가 오는지 살피는 시간 */
export const STAY_HOURS = 3;
const HOUR_MS = 3_600_000;
/** 이 강수확률(%) 이상이면 비가 올 수 있다고 알립니다 (관광지 적합도의 highPop과 같은 기준) */
const HIGH_POP = 60;
/** 이 풍속(m/s) 미만이면 바람이 약하다고 말합니다 */
export const CALM_WIND_MS = 6;

/** 도착 예정 시각의 날씨 */
export interface ArrivalWeather {
  temp: number;
  sky: SkyState;
  precipType: PrecipType;
  pop: number | null;
  windSpeed: number;
  feelsLike: number;
  /** forecast: 단기예보 · observed: 지금 계신 곳이라 관측값 그대로 */
  from: 'forecast' | 'observed';
}

export type RecommendReason =
  | { code: 'clearNow' | 'clearestNow' | 'clearAtArrival' | 'dryAtArrival' | 'dryLater' | 'closest' | 'hereOk' | 'cold' | 'noForecast' | 'badAtArrival' }
  | { code: 'calm' | 'breezy'; wind: number }
  | { code: 'rainLater'; hour: number; precipType: PrecipType }
  | { code: 'popLater'; pop: number };

export interface RegionOption {
  regionId: RegionId;
  /** 이동 시간 추정값 (권역 대표 지점 사이, 평시 기준) */
  minutes: number;
  weather: DerivedWeather;
  /** 예보를 받지 못했으면 null */
  arrival: ArrivalWeather | null;
  /** 도착한 뒤 3시간. 예보가 모자라면 null */
  outlook: { rain: { hour: number; precipType: PrecipType } | null; pop: number } | null;
  /** 지금도, 도착할 때도 비·강풍이 없음 */
  visitable: boolean;
  score: number;
}

export interface Pick extends RegionOption {
  reasons: RecommendReason[];
}

/**
 * stay: 지금 맑은 이곳 · here: 맑지는 않지만 이곳이 가장 나음 · escape: 맑은 권역으로
 * dry: 맑은 곳은 없고 비를 피해 이동 · better: 도착할 때까지 보면 더 나은 곳으로 · none: 갈 만한 권역 없음
 */
export type RecommendKind = 'stay' | 'here' | 'escape' | 'dry' | 'better' | 'none';

export interface Recommendation {
  kind: RecommendKind;
  best: Pick | null;
  overall: Pick | null;
  nearest: Pick | null;
  /** 이동해야 하는 종합 추천 (지금 계신 곳이 가장 나으면 null) */
  primary: Pick | null;
  current: RegionOption;
  /** 6개 권역 모두 (지도 카드·대신 갈 곳이 같은 계산을 다시 쓰도록) */
  options: RegionOption[];
  /** 지금 맑은 권역이 하나도 없음 */
  noneClear: boolean;
  allRainy: boolean;
}

/** 예보 칸(KST YYYYMMDD + 시)의 실제 시각 */
export function forecastTime({ date, hour }: HourForecast): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(4, 6)) - 1, Number(date.slice(6, 8)), hour - 9);
}

/** 도착 시각에 가장 가까운 정시의 예보 (한 시간 넘게 떨어져 있으면 없음) */
export function forecastAt(hours: readonly HourForecast[] | undefined, at: number): HourForecast | null {
  let best: HourForecast | null = null;
  let bestGap = HOUR_MS + 1;
  for (const entry of hours ?? []) {
    const gap = Math.abs(forecastTime(entry) - at);
    if (gap < bestGap) {
      best = entry;
      bestGap = gap;
    }
  }
  return best;
}

export function arrivalOf(weather: DerivedWeather, minutes: number, at: number): ArrivalWeather | null {
  const { temp, sky, precipType, pop, windSpeed, feelsLike } = weather;
  if (minutes === 0) return { temp, sky, precipType, pop, windSpeed, feelsLike, from: 'observed' };
  const hour = forecastAt(weather.hourly, at);
  if (!hour || hour.temp === null || hour.sky === null) return null;
  return {
    temp: hour.temp,
    sky: hour.sky,
    precipType: hour.precipType,
    pop: hour.pop,
    windSpeed: hour.windSpeed,
    feelsLike: Math.round(calcFeelsLike(hour.temp, hour.windSpeed, weather.humidity) * 10) / 10,
    from: 'forecast',
  };
}

function outlookOf(weather: DerivedWeather, at: number): RegionOption['outlook'] {
  const span = (weather.hourly ?? []).filter((entry) => {
    const time = forecastTime(entry);
    return time > at - HOUR_MS / 2 && time <= at + STAY_HOURS * HOUR_MS;
  });
  if (span.length < STAY_HOURS) return null;
  const wet = span.find((entry) => entry.precipType !== 'none');
  return {
    rain: wet ? { hour: wet.hour, precipType: wet.precipType } : null,
    pop: Math.max(...span.map((entry) => entry.pop)),
  };
}

const SKY_SCORE: Record<SkyState, number> = { clear: 100, partlyCloudy: 75, overcast: 55 };
const SKY_RANK: Record<SkyState, number> = { clear: 0, partlyCloudy: 1, overcast: 2 };

export const isBad = (w: { precipType: PrecipType; windSpeed: number }) => w.precipType !== 'none' || w.windSpeed >= STRONG_WIND_MS;

/** 종합 점수: 도착할 때 하늘(최대 100)에서 이동 시간·비·바람·추위만큼 뺍니다 */
function scoreOf(at: ArrivalWeather | DerivedWeather, minutes: number, outlook: RegionOption['outlook']): number {
  let score = SKY_SCORE[at.sky] - minutes * 0.4 - Math.max(0, at.windSpeed - CALM_WIND_MS) * 5;
  score -= Math.max(at.pop ?? 0, outlook?.pop ?? 0) * 0.3;
  if (outlook?.rain) score -= 30;
  if (isCold(at)) score -= 25;
  return score;
}

export function recommend(currentId: RegionId, regions: Record<RegionId, DerivedWeather>, now: Date): Recommendation {
  const options: RegionOption[] = REGIONS.map(({ id }) => {
    const weather = regions[id];
    const minutes = driveMinutes(currentId, id);
    const at = now.getTime() + minutes * 60_000;
    const arrival = arrivalOf(weather, minutes, at);
    const outlook = outlookOf(weather, at);
    return {
      regionId: id,
      minutes,
      weather,
      arrival,
      outlook,
      visitable: weather.tone !== 'rainy' && !(arrival && isBad(arrival)),
      score: scoreOf(arrival ?? weather, minutes, outlook),
    };
  });
  const current = options.find((option) => option.regionId === currentId)!;
  const dryNow = options.filter((option) => option.weather.tone !== 'rainy');
  const visitable = options.filter((option) => option.visitable);
  const noneClear = options.every((option) => option.weather.tone !== 'sunny');

  // 지금 하늘: 춥지 않고, 하늘이 맑고, 바람이 약하고, 따뜻한 순
  const best = [...dryNow].sort(
    (a, b) =>
      Number(isCold(a.weather)) - Number(isCold(b.weather)) ||
      SKY_RANK[a.weather.sky] - SKY_RANK[b.weather.sky] ||
      a.weather.windSpeed - b.weather.windSpeed ||
      b.weather.temp - a.weather.temp,
  )[0];
  const overall = [...visitable].sort((a, b) => b.score - a.score || a.minutes - b.minutes)[0];
  const nearest = [...visitable].sort((a, b) => a.minutes - b.minutes || b.score - a.score)[0];

  const primary = overall && overall !== current ? overall : null;
  let kind: RecommendKind;
  if (!overall) kind = 'none';
  else if (!primary) kind = current.weather.tone === 'sunny' ? 'stay' : 'here';
  else if (primary.weather.tone === 'sunny' && current.weather.tone !== 'sunny') kind = 'escape';
  else if (noneClear && current.weather.tone === 'rainy') kind = 'dry';
  else kind = 'better';

  const withReasons = (option: RegionOption | undefined, reasons: (option: RegionOption) => RecommendReason[]) =>
    option ? { ...option, reasons: reasons(option) } : null;
  const picked = {
    best: withReasons(best, bestReasons),
    overall: withReasons(overall, overallReasons),
    nearest: withReasons(nearest, nearestReasons),
  };

  return {
    kind,
    ...picked,
    primary: primary ? picked.overall : null,
    current,
    options,
    noneClear,
    allRainy: dryNow.length === 0,
  };
}

/* ───────── 이유 ───────── */

const windReason = (wind: number): RecommendReason => ({ code: wind < CALM_WIND_MS ? 'calm' : 'breezy', wind });

function laterReasons({ outlook }: RegionOption): RecommendReason[] {
  if (!outlook) return [{ code: 'noForecast' }];
  if (outlook.rain) return [{ code: 'rainLater', ...outlook.rain }];
  if (outlook.pop >= HIGH_POP) return [{ code: 'popLater', pop: outlook.pop }];
  return [{ code: 'dryLater' }];
}

function bestReasons(option: RegionOption): RecommendReason[] {
  const { weather, arrival } = option;
  const reasons: RecommendReason[] = [
    { code: weather.tone === 'sunny' ? 'clearNow' : 'clearestNow' },
    windReason(weather.windSpeed),
  ];
  if (isCold(weather)) reasons.push({ code: 'cold' });
  if (arrival && isBad(arrival)) reasons.push({ code: 'badAtArrival' });
  return reasons;
}

function overallReasons(option: RegionOption): RecommendReason[] {
  const { weather, arrival, minutes } = option;
  const reasons: RecommendReason[] = [];
  if (minutes === 0) reasons.push({ code: weather.tone === 'sunny' ? 'clearNow' : 'hereOk' });
  else if (arrival) reasons.push({ code: arrival.sky === 'clear' ? 'clearAtArrival' : 'dryAtArrival' });
  else if (weather.tone === 'sunny') reasons.push({ code: 'clearNow' });
  reasons.push(...laterReasons(option), windReason((arrival ?? weather).windSpeed));
  if (isCold(arrival ?? weather)) reasons.push({ code: 'cold' });
  return reasons;
}

function nearestReasons(option: RegionOption): RecommendReason[] {
  return [{ code: option.minutes === 0 ? 'hereOk' : 'closest' }, ...laterReasons(option)];
}

/* ───────── 첫 화면의 ‘현재 위치’ 기본값 ───────── */

/**
 * 비·강풍 권역 중 추천 권역까지 가장 빨리 갈 수 있는 곳.
 * 여행자가 머무는 해안 권역을 우선하고, 산간은 다른 비 권역이 없을 때만 고릅니다.
 */
export function pickDefaultCurrentRegion(regions: Record<RegionId, DerivedWeather>, now: Date): RegionId {
  const wet = REGIONS.filter((region) => regions[region.id].tone === 'rainy');
  const coastal = wet.filter((region) => region.id !== 'hallasan');
  const pool = coastal.length > 0 ? coastal : wet;
  if (pool.length === 0) {
    const cloudy = REGIONS.find((region) => regions[region.id].tone === 'cloudy');
    return (cloudy ?? REGIONS[0]).id;
  }
  const minutes = (id: RegionId) => recommend(id, regions, now).primary?.minutes ?? Number.POSITIVE_INFINITY;
  return pool.map(({ id }) => ({ id, minutes: minutes(id) })).reduce((a, b) => (b.minutes < a.minutes ? b : a)).id;
}

/* ───────── 오래된 데이터 ───────── */

/** 관측은 매시 정시, 제공은 10분 뒤라 정상일 때도 2시간 가까이 지난 값일 수 있습니다 */
export const STALE_OBSERVED_MS = 2 * HOUR_MS;
/** 10분마다 새로 받으므로 30분 넘게 못 받았으면 오래된 것 */
export const STALE_FETCHED_MS = 30 * 60_000;

export function isStale({ observedAt, fetchedAt }: { observedAt: string; fetchedAt: string }, now: Date): boolean {
  return now.getTime() - Date.parse(observedAt) > STALE_OBSERVED_MS || now.getTime() - Date.parse(fetchedAt) > STALE_FETCHED_MS;
}
