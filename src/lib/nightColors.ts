import type { NightCategory } from '../data/nightSpots';

/** 밤 지도·범례의 야간 관광지 불빛 색 (색상표 전환과 무관한 고정색) */
export const NIGHT_CATEGORY_LIGHT: Record<NightCategory, string> = {
  market: '#fdba74',
  nightView: '#7dd3fc',
  lightPark: '#c4b5fd',
  stars: '#fde68a',
};
