import type { DerivedWeather, RegionId, SpotAssessment } from '../types/weather';
import type { Spot } from '../data/jeju';
import { NIGHT_SPOTS, type NightHours, type NightSpot } from '../data/nightSpots';
import { spotInfo } from '../data/spotInfo';
import { toKst } from './format';
import { assessSpot, isNightAt } from './weatherLogic';

/**
 * 🌙 밤 여행 모드의 판단 규칙 (화면·AI 도우미가 같이 씁니다)
 *  · 운영 상태: 지금 시각(KST)과 운영 시간으로 영업중 / 입장마감 임박 / 영업 전 / 영업 종료 / 상시 개방
 *  · 날씨 태그: 비 → 지붕 있는 곳은 ‘비 오는 밤 추천’, 야외는 ‘우천 시 실내 추천’
 *              맑고 바람 약함 → 별 관측지는 ‘별 보기 좋은 밤’ · 구름 많으면 ‘별 보기 어려움’
 *              바람에 노출된 곳 + 강풍 → ‘강풍 주의’
 *              고지대 도로(1100고지) + 기온 0°C 이하 → ‘결빙 주의’
 */

export type OpenStatus = 'open' | 'closingSoon' | 'beforeOpen' | 'closed' | 'always';
export type NightTag = 'rainPick' | 'rainIndoor' | 'starGood' | 'starPoor' | 'windWarn' | 'freezeWarn';

/** 입장 마감까지 이 시간(분) 이하로 남으면 ‘입장마감 임박’ */
const CLOSING_SOON_MIN = 45;
/** 바람에 노출된 곳의 강풍 주의 기준 (m/s) */
export const NIGHT_WIND_WARN = 9;
/** 별 보기 좋은 밤의 최대 풍속 (m/s) */
const STAR_WIND_MAX = 8;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** 기기 시간대와 상관없이 제주(KST) 기준 0~1439분 */
export function kstMinutes(now: Date): number {
  const k = toKst(now);
  return k.getUTCHours() * 60 + k.getUTCMinutes();
}

export interface OpenState {
  status: OpenStatus;
  /** closingSoon: 입장 마감 시각 · beforeOpen: 여는 시각 */
  at?: string;
  /** closingSoon: 남은 분 */
  minutesLeft?: number;
}

export function openState(hours: NightHours | null, now: Date): OpenState {
  if (!hours) return { status: 'always' };
  const minute = kstMinutes(now);
  const open = toMinutes(hours.open);
  const entryEnd = toMinutes(hours.lastEntry ?? hours.close);
  if (minute >= open && minute < entryEnd) {
    const left = entryEnd - minute;
    return left <= CLOSING_SOON_MIN
      ? { status: 'closingSoon', at: hours.lastEntry ?? hours.close, minutesLeft: left }
      : { status: 'open' };
  }
  // 새벽(05시 전)은 ‘오늘 영업 종료’로, 그 뒤 여는 시각 전은 ‘영업 전’으로
  if (minute < open && minute >= 5 * 60) return { status: 'beforeOpen', at: hours.open };
  return { status: 'closed' };
}

/** 낮 관광지의 지금 운영 상태 (매주 쉬는 요일 포함) */
export function dayOpenState(spotId: string, now: Date): OpenState {
  const { hours, closedWeekday } = spotInfo(spotId);
  if (closedWeekday === toKst(now).getUTCDay()) return { status: 'closed' };
  return openState(hours ?? null, now);
}

/** 밤에도 갈 수 있는 낮 관광지 → 같은 곳의 야간 정보(운영 시간) */
const OPEN_AFTER_DARK: Record<string, string> = {
  'dongmun-market': 'dongmun-night-market',
  handam: 'handam-night',
  woljeong: 'woljeong-night',
  cheonjiyeon: 'cheonjiyeon-night',
};

/** 해가 졌고, 밤에 열려 있다고 확인된 곳도 아님 (문을 닫았거나 어두워 위험할 수 있음) */
export function isDarkAt(spotId: string, now: Date): boolean {
  if (!isNightAt(now)) return false;
  const nightSpot = NIGHT_SPOTS.find((spot) => spot.id === OPEN_AFTER_DARK[spotId]);
  if (!nightSpot) return true;
  const { status } = openState(nightSpot.hours, now);
  return status === 'closed' || status === 'beforeOpen';
}

/** 날씨와 지금 시각을 함께 본 방문 적합도. 비·강풍(avoid)이면 그 이유를 먼저 알립니다 */
export function assessVisit(spot: Pick<Spot, 'id' | 'category'>, weather: DerivedWeather, now: Date): SpotAssessment {
  const assessment = assessSpot(weather, spot.category);
  if (assessment.level === 'avoid') return assessment;
  if (isDarkAt(spot.id, now)) return { ...assessment, level: 'dark', reason: 'afterDark' };
  // 큰비가 온 뒤에만 볼 수 있는 곳은 맑아도 ‘가기 좋아요’라고 하지 않음 (며칠 치 강수량은 받지 않아 물이 흐르는지는 모름)
  if (spotInfo(spot.id).afterRain && !weather.isPrecipitating) return { ...assessment, level: 'caution', reason: 'needsRain' };
  return assessment;
}

export function nightTags(spot: NightSpot, weather: DerivedWeather): NightTag[] {
  const tags: NightTag[] = [];
  const wet = weather.isPrecipitating || weather.precipType !== 'none';
  if (wet) tags.push(spot.covered ? 'rainPick' : 'rainIndoor');
  if (spot.category === 'stars' && !wet) {
    tags.push(weather.sky === 'clear' && weather.windSpeed < STAR_WIND_MAX ? 'starGood' : 'starPoor');
  }
  if (spot.windExposed && weather.windSpeed >= NIGHT_WIND_WARN) tags.push('windWarn');
  if (spot.freezeRisk && weather.temp <= 0) tags.push('freezeWarn');
  return tags;
}

export interface NightPick {
  spot: NightSpot;
  weather: DerivedWeather;
  open: OpenState;
  tags: NightTag[];
  /** 높을수록 지금 가기 좋음 */
  score: number;
}

const STATUS_SCORE: Record<OpenStatus, number> = { open: 30, always: 26, closingSoon: 12, beforeOpen: 6, closed: -40 };
const TAG_SCORE: Record<NightTag, number> = { rainPick: 25, starGood: 20, rainIndoor: -30, starPoor: -10, windWarn: -25, freezeWarn: -30 };

/** 야간 관광지 전체를 지금 가기 좋은 순으로 (지금 있는 권역은 살짝 앞으로) */
export function rankNightSpots(
  regions: Record<RegionId, DerivedWeather>,
  now: Date,
  options: { currentId?: RegionId; regionId?: RegionId } = {},
): NightPick[] {
  return NIGHT_SPOTS.filter((spot) => !options.regionId || spot.regionId === options.regionId)
    .map((spot) => {
      const weather = regions[spot.regionId];
      const open = openState(spot.hours, now);
      const tags = nightTags(spot, weather);
      let score = STATUS_SCORE[open.status] + tags.reduce((sum, tag) => sum + TAG_SCORE[tag], 0);
      if (spot.regionId === options.currentId) score += 5;
      if (!weather.isPrecipitating && weather.precipType === 'none') score += 5;
      return { spot, weather, open, tags, score };
    })
    .sort((a, b) => b.score - a.score);
}

/** 지금 가도 되는 곳인지 (영업 중·상시 개방이고 비·강풍 경고가 없음) */
export const isGoodNow = (pick: NightPick) =>
  (pick.open.status === 'open' || pick.open.status === 'always' || pick.open.status === 'closingSoon') &&
  !pick.tags.includes('rainIndoor') &&
  !pick.tags.includes('freezeWarn') &&
  !pick.tags.includes('windWarn');

/** 기기 시계로 저녁 6시 ~ 새벽 5시인지 (밤 여행 모드 제안) */
export function isEveningOnDevice(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 18 || hour < 5;
}
