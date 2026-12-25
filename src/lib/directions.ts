import type { LatLng } from '../data/jeju';
import { isInsideJeju } from './userLocation';

/** 출발지를 알 수 없을 때 쓰는 기본 출발지 */
export const AIRPORT = { koName: '제주국제공항', position: [33.5063344, 126.4952613] as LatLng };
/** 카카오맵에 보이는 GPS 출발지 이름 */
const MY_LOCATION_KO = '내 위치';

/** 사용자가 고른 출발지. auto는 고르지 않은 상태 */
export type OriginChoice =
  | { mode: 'auto' | 'airport' | 'gps' }
  | { mode: 'place'; kind: 'day' | 'night'; id: string };

export interface Origin {
  kind: 'airport' | 'gps' | 'place';
  /** 국내 지도에 넘기는 한국어 이름 */
  koName: string;
  position: LatLng;
}

export interface Stop {
  name: string;
  position: LatLng;
}

/**
 * 좌표가 정상·산속이라 카카오맵이 ‘길이 없어요’라고 하는 곳의 주차장이나 입구 도로 (OpenStreetMap에서 확인).
 * 카카오 검색 결과의 좌표는 저장하면 안 되므로 여기에 옮겨 적지 마세요.
 * 길찾기 링크에만 씀 — 날씨·지도 표시는 원래 좌표 그대로
 */
export const PARKING: ReadonlyArray<{ id: string; spot: LatLng; parking: LatLng }> = [
  { id: 'seongsan-ilchulbong', spot: [33.4589, 126.9425], parking: [33.4613, 126.93495] },
  { id: 'yeongsil', spot: [33.356, 126.496], parking: [33.34633, 126.49597] },
  { id: 'yeongjusan', spot: [33.4046, 126.7963], parking: [33.40293, 126.80475] },
  { id: 'eongtto', spot: [33.26843, 126.49996], parking: [33.26696, 126.49711] },
  { id: 'eoseungsaengak', spot: [33.3966, 126.4893], parking: [33.39212, 126.49469] },
];

/** 차로 갈 수 있는 지점 */
export const drivable = (position: LatLng): LatLng =>
  PARKING.find(({ spot }) => spot[0] === position[0] && spot[1] === position[1])?.parking ?? position;

/** 직접 고른 출발지 → 제주 안의 GPS 위치 → 제주국제공항 순서 */
export function resolveOrigin(choice: OriginChoice, gps: LatLng | null, picked: Stop | null): Origin {
  if (choice.mode === 'place' && picked) return { kind: 'place', koName: picked.name, position: picked.position };
  if (choice.mode !== 'airport' && gps && isInsideJeju(gps)) return { kind: 'gps', koName: MY_LOCATION_KO, position: gps };
  return { kind: 'airport', ...AIRPORT };
}

// 이름에 든 쉼표·빗금은 카카오맵 주소의 칸 나눔과 겹쳐서 뺌
const kakaoStop = ({ name, position }: Stop) =>
  `${encodeURIComponent(name.replace(/[,/]+/g, ' '))},${drivable(position).join(',')}`;

/** 카카오맵 자동차 길찾기: 첫 장소에서 출발해 차례로 */
export const kakaoRouteUrl = (stops: readonly Stop[]): string =>
  `https://map.kakao.com/link/by/car/${stops.map(kakaoStop).join('/')}`;

/** Google 지도 길찾기. 이동 수단은 정하지 않음 (한국에서는 자동차 경로가 안 나올 수 있어 Google이 고르게 둠) */
export const googleRouteUrl = (from: LatLng, to: LatLng, lang: string): string =>
  `https://www.google.com/maps/dir/?api=1&origin=${drivable(from).join('%2C')}&destination=${drivable(to).join('%2C')}&hl=${lang}`;
