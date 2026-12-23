import type { RegionId } from '../types/weather';
import type { LatLng } from '../data/jeju';
import { JEJU_CCTVS, type JejuCctv } from '../data/jejuCctv';
import { haversineKm } from '../services/weatherApi';

export interface CameraItem {
  cam: JejuCctv;
  km: number;
}

/** 기준 위치에서 가까운 순. 권역을 고르면 그 권역 카메라만 */
export function camerasNear(origin: LatLng, regionId: RegionId | 'all'): CameraItem[] {
  return JEJU_CCTVS.filter((cam) => regionId === 'all' || cam.regionId === regionId)
    .map((cam) => ({ cam, km: haversineKm(origin[0], origin[1], cam.position[0], cam.position[1]) }))
    .sort((a, b) => a.km - b.km);
}
