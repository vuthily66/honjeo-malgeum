import type { RegionId } from '../types/weather';
import type { LatLng } from './jeju';

/**
 * 제주특별자치도 재난안전대책본부(bangjae.jeju.go.kr)가 공개하는 실시간 CCTV (HLS).
 *  - 재해위험지구(해안) 12곳 · 적설감시(산간 도로) 7곳
 *  - 스트림 서버가 CORS 헤더를 주지 않아 vite.config.ts의 `/media/api` 프록시로 재생합니다.
 *  - 좌표는 설치 지점 이름을 바탕으로 한 대략적인 위치입니다(가까운 카메라를 고르는 용도).
 * 한라산 국립공원(hallacctv.kr, 제주도청 ‘한라산 실시간 CCTV’ 페이지) 5곳은 https·CORS를 지원해 바로 재생합니다.
 * 출처 목록: 공공데이터포털 「제주관광공사_비짓제주_안전관광카메라목록」, 재난안전대책본부 CCTV 페이지 (2026-12 확인)
 */

export type JejuCctvKind = '해안 재해위험지구' | '산간 적설감시' | '한라산 국립공원';

export interface JejuCctv {
  id: string;
  name: string;
  kind: JejuCctvKind;
  regionId: RegionId;
  position: LatLng;
  /** 스트림 경로 (재난안전대책본부 미디어 서버 기준) */
  path: string;
}

const stream = (code: number) => `/media/api/v1/hls/vurix/192871/${code}/0/0`;

const halla = (code: number) => `https://hallacctv.kr/media/api/v1/hls/vurix/194434/${code}/0/1`;

export const JEJU_CCTVS: readonly JejuCctv[] = [
  // 해안 재해위험지구
  { id: 'tapdong', name: '탑동', kind: '해안 재해위험지구', regionId: 'jeju-city', position: [33.5182, 126.5256], path: stream(100001) },
  { id: 'gujwa-office', name: '구좌읍사무소(세화)', kind: '해안 재해위험지구', regionId: 'seongsan-gujwa', position: [33.5207, 126.853], path: stream(100002) },
  { id: 'sinchang', name: '신창리포구', kind: '해안 재해위험지구', regionId: 'aewol-hallim', position: [33.3455, 126.179], path: stream(100004) },
  { id: 'ongpo', name: '옹포항', kind: '해안 재해위험지구', regionId: 'aewol-hallim', position: [33.4083, 126.252], path: stream(100005) },
  { id: 'namwon', name: '남원어촌계', kind: '해안 재해위험지구', regionId: 'pyoseon-namwon', position: [33.2768, 126.7142], path: stream(100006) },
  { id: 'beophwan-port', name: '법환포구', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', position: [33.2365, 126.5147], path: stream(100007) },
  { id: 'beophwan-fishery', name: '법환어촌계', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', position: [33.2361, 126.5152], path: stream(100008) },
  { id: 'seogwi-port', name: '서귀포항', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', position: [33.2398, 126.564], path: stream(100009) },
  { id: 'jungmun-beach', name: '중문해수욕장', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', position: [33.2454, 126.4091], path: stream(100010) },
  { id: 'onpyeong', name: '온평어촌계', kind: '해안 재해위험지구', regionId: 'seongsan-gujwa', position: [33.4065, 126.9021], path: stream(100011) },
  { id: 'sanbangsan', name: '산방산', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', position: [33.2488, 126.2992], path: stream(100012) },
  { id: 'pyeonghwa-bridge', name: '평화교', kind: '해안 재해위험지구', regionId: 'pyoseon-namwon', position: [33.3422, 126.8465], path: stream(100013) },

  // 산간 적설감시
  { id: 'bijarim-ro', name: '비자림로', kind: '산간 적설감시', regionId: 'seongsan-gujwa', position: [33.4615, 126.73], path: stream(100015) },
  { id: 'pyeonghwa-ro', name: '평화로 입구', kind: '산간 적설감시', regionId: 'jeju-city', position: [33.468, 126.452], path: stream(100017) },
  { id: 'yeongsil', name: '영실', kind: '산간 적설감시', regionId: 'hallasan', position: [33.356, 126.496], path: stream(100023) },
  { id: 'samdasoo', name: '삼다수공장(교래)', kind: '산간 적설감시', regionId: 'hallasan', position: [33.429, 126.695], path: stream(100217) },
  { id: 'isidore', name: '금악 이시돌목장', kind: '산간 적설감시', regionId: 'aewol-hallim', position: [33.357, 126.319], path: stream(100218) },
  { id: 'moseulpo', name: '모슬포 예비군훈련장 입구', kind: '산간 적설감시', regionId: 'seogwipo-jungmun', position: [33.23, 126.26], path: stream(100219) },
  { id: 'topyeong', name: '토평 감귤유통센터', kind: '산간 적설감시', regionId: 'seogwipo-jungmun', position: [33.265, 126.59], path: stream(100220) },

  // 한라산 국립공원
  { id: 'baengnokdam', name: '백록담', kind: '한라산 국립공원', regionId: 'hallasan', position: [33.3617, 126.5292], path: halla(100001) },
  { id: 'wanggwanneung', name: '왕관릉', kind: '한라산 국립공원', regionId: 'hallasan', position: [33.3686, 126.536], path: halla(100002) },
  { id: 'witseoreum', name: '윗세오름', kind: '한라산 국립공원', regionId: 'hallasan', position: [33.359, 126.512], path: halla(100003) },
  { id: 'eoseungsaengak', name: '어승생악', kind: '한라산 국립공원', regionId: 'hallasan', position: [33.3925, 126.496], path: halla(100004) },
  { id: 'road1100', name: '1100도로', kind: '한라산 국립공원', regionId: 'hallasan', position: [33.3578, 126.4628], path: halla(100005) },
];

/** 재생이 안 될 때 안내할 재난안전대책본부 CCTV 페이지 */
export const JEJU_CCTV_PAGE: Record<JejuCctvKind, string> = {
  '해안 재해위험지구': 'https://bangjae.jeju.go.kr/realtimeinfor/cctv/danger.htm',
  '산간 적설감시': 'https://bangjae.jeju.go.kr/realtimeinfor/cctv/snow.htm',
  '한라산 국립공원': 'https://www.jeju.go.kr/tool/hallacctv/',
};

/** 재난안전대책본부 미디어 서버 주소. 기본값은 개발 서버 프록시(같은 출처의 /media/api) */
const JEJU_CCTV_BASE_URL = (import.meta.env.VITE_JEJU_CCTV_BASE_URL ?? '').replace(/\/+$/, '');

export const jejuCctvUrl = (cctv: JejuCctv) => (cctv.path.startsWith('https:') ? cctv.path : `${JEJU_CCTV_BASE_URL}${cctv.path}`);
