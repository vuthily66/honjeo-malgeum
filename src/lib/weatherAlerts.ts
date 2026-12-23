import type { DerivedWeather } from '../types/weather';
import { STRONG_WIND_MS } from './weatherLogic';

/** 찜한 곳의 날씨가 바뀌었는지 판단합니다 (기상청 실황끼리 비교, 예보·추천 점수와는 무관) */

export interface PlaceState {
  wet: boolean;
  windy: boolean;
  clear: boolean;
}

export type ChangeKind = 'rainStopped' | 'cleared' | 'windCalmed' | 'rainStarted' | 'windRose';
export const BETTER_CHANGES: ReadonlySet<ChangeKind> = new Set(['rainStopped', 'cleared', 'windCalmed']);

export interface PlaceRecord extends PlaceState {
  /** 비교한 관측 시각 (ISO) */
  observedAt: string;
  /** 가장 최근에 바뀐 내용 */
  change?: { kind: ChangeKind; at: string };
}

/** 이보다 오래된 기록과는 비교하지 않음 (‘방금 그쳤다’고 잘못 알리지 않게) */
export const COMPARE_LIMIT_MS = 6 * 3_600_000;

export const stateOf = (weather: Pick<DerivedWeather, 'isPrecipitating' | 'windSpeed' | 'condition'>): PlaceState => ({
  wet: weather.isPrecipitating,
  windy: weather.windSpeed >= STRONG_WIND_MS,
  clear: weather.condition === 'clear',
});

/** 한 번에 하나만: 비 → 바람 → 맑음 순으로 중요한 것 */
export function changeOf(before: PlaceState, after: PlaceState): ChangeKind | null {
  if (before.wet !== after.wet) return after.wet ? 'rainStarted' : 'rainStopped';
  if (before.windy !== after.windy) return after.windy ? 'windRose' : 'windCalmed';
  if (!after.wet && !before.clear && after.clear) return 'cleared';
  return null;
}

/** 새 관측으로 기록을 고치고, 알릴 변화가 있으면 함께 돌려줍니다 */
export function updateRecord(
  previous: PlaceRecord | undefined,
  weather: Pick<DerivedWeather, 'isPrecipitating' | 'windSpeed' | 'condition' | 'observedAt'>,
): { record: PlaceRecord; change: ChangeKind | null } {
  const { observedAt } = weather;
  const state = stateOf(weather);
  if (!previous) return { record: { ...state, observedAt }, change: null };
  const gap = Date.parse(observedAt) - Date.parse(previous.observedAt);
  if (!(gap >= 0)) return gap < 0 ? { record: previous, change: null } : { record: { ...state, observedAt }, change: null };
  if (gap > COMPARE_LIMIT_MS) return { record: { ...state, observedAt }, change: null };
  const kind = changeOf(previous, state);
  return { record: { ...state, observedAt, change: kind ? { kind, at: observedAt } : previous.change }, change: kind };
}
