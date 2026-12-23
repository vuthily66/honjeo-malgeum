import type { DerivedWeather } from '../types/weather';
import { SPOTS, type LatLng, type Spot } from '../data/jeju';
import { MAP_HEIGHT, MAP_WIDTH, project } from '../data/jejuGeo';
import { isDarkAt } from './nightLogic';
import { haversineKm } from '../services/weatherApi';

/**
 * 제주도 GPS 범위 (위도 33.18~33.57 · 경도 126.14~126.98).
 * 남쪽은 가파도(33.17)·마라도(33.12)까지 들어오도록 33.10으로 넓혔습니다.
 */
export const JEJU_GPS_BOUNDS = { south: 33.1, north: 33.57, west: 126.14, east: 126.98 } as const;

export function isInsideJeju([lat, lng]: LatLng): boolean {
  const b = JEJU_GPS_BOUNDS;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

/**
 * 위경도 → 지도 위 위치(%, 왼쪽 위 기준).
 * 섬 그림과 같은 등장방형 투영(project)을 써서 해안선·권역과 정확히 겹칩니다.
 */
export function toMapPercent(position: LatLng): { x: number; y: number } {
  const point = project(position);
  return { x: (point.x / MAP_WIDTH) * 100, y: (point.y / MAP_HEIGHT) * 100 };
}

/** 오차(m)가 이보다 크면 ‘대략적인 위치’로 알리고 지도에 오차 범위를 원으로 그립니다 */
export const ROUGH_M = 1_000;
/** 오차가 이보다 크면 권역도 틀릴 수 있어 내 위치로 쓰지 않습니다 (PC의 인터넷 주소 추정 등) */
export const TOO_ROUGH_M = 10_000;

/**
 * 직선거리 → 차로 걸리는 시간(분) 어림값.
 * 제주 도로는 직선보다 약 1.35배 돌아가고, 시내·해안도로 평균 시속을 약 45km로 잡았습니다.
 */
export function estimateDriveMinutes(km: number): number {
  return Math.max(5, Math.round((((km * 1.35) / 45) * 60) / 5) * 5);
}

export interface SunnyRoute {
  spot: Spot;
  km: number;
  minutes: number;
  /** 해가 져서 낮에 가기를 권하는 곳 */
  dark: boolean;
}

/** 지금 맑은 관광지 중 직선거리(하버사인)로 가장 가까운 곳. 밤에는 밤에도 열린 곳을 먼저 고릅니다. 맑은 곳이 없으면 null */
export function nearestSunnySpot(position: LatLng, weatherOf: (spot: Spot) => DerivedWeather | null, now: Date): SunnyRoute | null {
  const [lat, lng] = position;
  let best: { spot: Spot; km: number; dark: boolean } | null = null;
  for (const spot of SPOTS) {
    if (weatherOf(spot)?.tone !== 'sunny') continue;
    const km = haversineKm(lat, lng, spot.position[0], spot.position[1]);
    const dark = isDarkAt(spot.id, now);
    if (!best || (dark === best.dark ? km < best.km : best.dark)) best = { spot, km, dark };
  }
  return best ? { ...best, minutes: estimateDriveMinutes(best.km) } : null;
}
