import type { RegionId } from '../types/weather';
import type { LatLng } from './jeju';

/**
 * 제주특별자치도 재난안전대책본부(bangjae.jeju.go.kr)가 공개하는 실시간 CCTV (HLS).
 *  - 재해위험지구(해안) 12곳 · 적설감시(산간 도로) 8곳
 *  - 공식 페이지가 사전 협의 없는 앱 연결·재중계를 금지해, 허락받을 때까지 앱에서 재생하지 않고 공식 페이지로만 연결합니다 (HQ_ALLOWED).
 *  - 좌표는 설치 지점 이름을 바탕으로 한 대략적인 위치입니다(가까운 카메라를 고르는 용도).
 * 한라산 국립공원(hallacctv.kr, 제주도청 ‘한라산 실시간 CCTV’ 페이지) 5곳은 이용 조건이 적혀 있지 않아, 허락받을 때까지 공식 페이지로만 연결합니다 (HALLA_ALLOWED).
 * 출처 목록: 공공데이터포털 「제주관광공사_비짓제주_안전관광카메라목록」, 재난안전대책본부 CCTV 페이지 (2026-12 확인)
 */

export type JejuCctvKind = '해안 재해위험지구' | '산간 적설감시' | '한라산 국립공원' | '영상 미연결';

/** 실시간 CCTV 탭의 지역 묶음 (날씨 권역과는 별개) */
export const CCTV_GROUPS = ['north', 'west', 'east', 'south', 'halla', 'road'] as const;
export type CctvGroup = (typeof CCTV_GROUPS)[number];

export interface JejuCctv {
  id: string;
  name: string;
  kind: JejuCctvKind;
  regionId: RegionId;
  group: CctvGroup;
  position: LatLng;
  /** 스트림 경로 (재난안전대책본부 미디어 서버 기준). 공식 영상 주소를 아직 모르면 null: 여기에 주소만 넣으면 앱에서 재생됩니다 */
  path: string | null;
  /** path가 없을 때 열 공식 페이지 (없으면 kind별 안내 페이지) */
  page?: string;
}

const stream = (code: number) => `/media/api/v1/hls/vurix/192871/${code}/0/0`;

/**
 * 재난안전대책본부의 허락을 받았는지. 허락받으면 true로 바꾸고, 영상 중계 설정(/media/api: vercel.json · netlify.toml · vite.config.ts · server.mjs)도
 * 이 줄을 추가한 커밋을 참고해 되돌려야 재생됩니다.
 */
const HQ_ALLOWED: boolean = false;
/** 한라산 국립공원 CCTV의 허락을 받았는지. true로 바꾸면 바로 다시 재생됩니다 (중계 설정 필요 없음) */
const HALLA_ALLOWED: boolean = false;
const isHq = ({ kind }: JejuCctv) => kind === '해안 재해위험지구' || kind === '산간 적설감시';

const HALLA_PAGE = 'https://www.jeju.go.kr/tool/hallacctv/';
/** 경찰청 도시교통정보센터(UTIC) CCTV 지도 */
const ROAD_PAGE = 'https://www.utic.go.kr/map/map.do?menu=cctv';

const halla = (code: number) => `https://hallacctv.kr/media/api/v1/hls/vurix/194434/${code}/0/1`;

export const JEJU_CCTVS: readonly JejuCctv[] = [
  // 해안 재해위험지구
  { id: 'tapdong', name: '탑동', kind: '해안 재해위험지구', regionId: 'jeju-city', group: 'north', position: [33.5182, 126.5256], path: stream(100001) },
  { id: 'gujwa-office', name: '구좌읍사무소(세화)', kind: '해안 재해위험지구', regionId: 'seongsan-gujwa', group: 'east', position: [33.5207, 126.853], path: stream(100002) },
  { id: 'sinchang', name: '신창리포구', kind: '해안 재해위험지구', regionId: 'aewol-hallim', group: 'west', position: [33.3455, 126.179], path: stream(100004) },
  { id: 'ongpo', name: '옹포항', kind: '해안 재해위험지구', regionId: 'aewol-hallim', group: 'west', position: [33.4083, 126.252], path: stream(100005) },
  { id: 'namwon', name: '남원어촌계', kind: '해안 재해위험지구', regionId: 'pyoseon-namwon', group: 'south', position: [33.2768, 126.7142], path: stream(100006) },
  { id: 'beophwan-port', name: '법환포구', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', group: 'south', position: [33.2365, 126.5147], path: stream(100007) },
  { id: 'beophwan-fishery', name: '법환어촌계', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', group: 'south', position: [33.2361, 126.5152], path: stream(100008) },
  { id: 'seogwi-port', name: '서귀포항', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', group: 'south', position: [33.2398, 126.564], path: stream(100009) },
  { id: 'jungmun-beach', name: '중문해수욕장', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', group: 'south', position: [33.2454, 126.4091], path: stream(100010) },
  { id: 'onpyeong', name: '온평어촌계', kind: '해안 재해위험지구', regionId: 'seongsan-gujwa', group: 'east', position: [33.4065, 126.9021], path: stream(100011) },
  { id: 'sanbangsan', name: '산방산', kind: '해안 재해위험지구', regionId: 'seogwipo-jungmun', group: 'west', position: [33.2488, 126.2992], path: stream(100012) },
  { id: 'pyeonghwa-bridge', name: '평화교', kind: '해안 재해위험지구', regionId: 'pyoseon-namwon', group: 'south', position: [33.3422, 126.8465], path: stream(100013) },

  // 산간 적설감시
  { id: 'bijarim-ro', name: '비자림로', kind: '산간 적설감시', regionId: 'seongsan-gujwa', group: 'east', position: [33.4615, 126.73], path: stream(100015) },
  { id: 'pyeonghwa-ro', name: '평화로 입구', kind: '산간 적설감시', regionId: 'jeju-city', group: 'road', position: [33.468, 126.452], path: stream(100017) },
  { id: 'yeongsil', name: '영실', kind: '산간 적설감시', regionId: 'hallasan', group: 'halla', position: [33.356, 126.496], path: stream(100023) },
  { id: 'samdasoo', name: '삼다수공장(교래)', kind: '산간 적설감시', regionId: 'hallasan', group: 'road', position: [33.429, 126.695], path: stream(100217) },
  { id: 'isidore', name: '금악 이시돌목장', kind: '산간 적설감시', regionId: 'aewol-hallim', group: 'road', position: [33.357, 126.319], path: stream(100218) },
  { id: 'moseulpo', name: '모슬포 예비군훈련장 입구', kind: '산간 적설감시', regionId: 'seogwipo-jungmun', group: 'west', position: [33.23, 126.26], path: stream(100219) },
  { id: 'topyeong', name: '토평 감귤유통센터', kind: '산간 적설감시', regionId: 'seogwipo-jungmun', group: 'south', position: [33.265, 126.59], path: stream(100220) },

  { id: 'jewon', name: '제원목장', kind: '산간 적설감시', regionId: 'aewol-hallim', group: 'road', position: [33.375, 126.38], path: stream(100216) },

  // 한라산 국립공원
  { id: 'baengnokdam', name: '백록담', kind: '한라산 국립공원', regionId: 'hallasan', group: 'halla', position: [33.3617, 126.5292], path: halla(100001) },
  { id: 'wanggwanneung', name: '왕관릉', kind: '한라산 국립공원', regionId: 'hallasan', group: 'halla', position: [33.3686, 126.536], path: halla(100002) },
  { id: 'witseoreum', name: '윗세오름', kind: '한라산 국립공원', regionId: 'hallasan', group: 'halla', position: [33.359, 126.512], path: halla(100003) },
  { id: 'eoseungsaengak', name: '어승생악', kind: '한라산 국립공원', regionId: 'hallasan', group: 'halla', position: [33.3925, 126.496], path: halla(100004) },
  { id: 'road1100', name: '1100도로', kind: '한라산 국립공원', regionId: 'hallasan', group: 'halla', position: [33.3578, 126.4628], path: halla(100005) },

  // 공식 영상 주소를 아직 확보하지 못한 곳 (좌표는 대략적인 위치). 누르면 공식 페이지가 열립니다
  { id: 'seongpanak', name: '성판악', kind: '영상 미연결', regionId: 'hallasan', group: 'halla', position: [33.385, 126.6195], path: null, page: HALLA_PAGE },
  { id: 'gwaneumsa', name: '관음사', kind: '영상 미연결', regionId: 'hallasan', group: 'halla', position: [33.4225, 126.5575], path: null, page: HALLA_PAGE },
  { id: 'airport', name: '제주국제공항', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.507, 126.493], path: null },
  { id: 'iho', name: '이호테우해수욕장', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.4978, 126.453], path: null },
  { id: 'dodubong', name: '도두봉 북측 해안', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.51, 126.466], path: null },
  { id: 'donghandugi', name: '동한두기(용연)', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.516, 126.512], path: null },
  { id: 'ramada', name: '라마다호텔 앞', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.5165, 126.516], path: null },
  { id: 'seobudu', name: '탑동 서부두(김만덕기념관)', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.519, 126.531], path: null },
  { id: 'tamna-plaza', name: '탐라문화광장', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.514, 126.528], path: null },
  { id: 'samyang', name: '삼양검은모래해수욕장 동측', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.5255, 126.588], path: null },
  { id: 'woldae', name: '광령천 월대교', kind: '영상 미연결', regionId: 'jeju-city', group: 'north', position: [33.493, 126.431], path: null },
  { id: 'gamun', name: '하귀 가문동포구', kind: '영상 미연결', regionId: 'aewol-hallim', group: 'west', position: [33.486, 126.393], path: null },
  { id: 'gwakji', name: '곽지해수욕장', kind: '영상 미연결', regionId: 'aewol-hallim', group: 'west', position: [33.451, 126.305], path: null },
  { id: 'hyeopjae', name: '협재해수욕장', kind: '영상 미연결', regionId: 'aewol-hallim', group: 'west', position: [33.394, 126.24], path: null },
  { id: 'sagye', name: '사계리 해안', kind: '영상 미연결', regionId: 'seogwipo-jungmun', group: 'west', position: [33.228, 126.302], path: null },
  { id: 'hamdeok', name: '함덕해수욕장', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.543, 126.669], path: null },
  { id: 'segial', name: '김녕 세기알해변', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.558, 126.758], path: null },
  { id: 'woljeong', name: '월정리해수욕장', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.5565, 126.7958], path: null },
  { id: 'pyeongdae', name: '평대해수욕장', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.533, 126.842], path: null },
  { id: 'seongsan-port', name: '성산항', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.473, 126.933], path: null },
  { id: 'haumok', name: '우도 하우목동항', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.511, 126.943], path: null },
  { id: 'cheonjin', name: '우도 천진항', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'east', position: [33.4945, 126.9495], path: null },
  { id: 'secheon', name: '세천포구', kind: '영상 미연결', regionId: 'pyoseon-namwon', group: 'south', position: [33.272, 126.67], path: null },
  { id: 'hacheon', name: '하천리 해안', kind: '영상 미연결', regionId: 'pyoseon-namwon', group: 'south', position: [33.337, 126.842], path: null },
  { id: 'sillyecheon', name: '신례천', kind: '영상 미연결', regionId: 'pyoseon-namwon', group: 'south', position: [33.28, 126.64], path: null },
  { id: 'marine-9', name: '해병9여단 앞', kind: '영상 미연결', regionId: 'jeju-city', group: 'road', position: [33.453, 126.463], path: null, page: ROAD_PAGE },
  { id: 'sancheondan', name: '산천단 입구', kind: '영상 미연결', regionId: 'jeju-city', group: 'road', position: [33.444, 126.569], path: null, page: ROAD_PAGE },
  { id: 'daecheon', name: '대천동 사거리', kind: '영상 미연결', regionId: 'seongsan-gujwa', group: 'road', position: [33.431, 126.73], path: null, page: ROAD_PAGE },
  { id: 'tamna-univ', name: '(구)탐라대 사거리', kind: '영상 미연결', regionId: 'seogwipo-jungmun', group: 'road', position: [33.287, 126.45], path: null, page: ROAD_PAGE },
  { id: 'beoeunae', name: '버으내 교차로·덕흥사', kind: '영상 미연결', regionId: 'aewol-hallim', group: 'road', position: [33.414, 126.392], path: null, page: ROAD_PAGE },
];

/** 재생이 안 될 때 안내할 재난안전대책본부 CCTV 페이지 */
export const JEJU_CCTV_PAGE: Record<JejuCctvKind, string> = {
  '해안 재해위험지구': 'https://bangjae.jeju.go.kr/realtimeinfor/cctv/danger.htm',
  '산간 적설감시': 'https://bangjae.jeju.go.kr/realtimeinfor/cctv/snow.htm',
  '한라산 국립공원': HALLA_PAGE,
  '영상 미연결': 'https://bangjae.jeju.go.kr/realtimeinfor/cctv.htm',
};

/** 재난안전대책본부 미디어 서버 주소. 기본값은 개발 서버 프록시(같은 출처의 /media/api) */
const JEJU_CCTV_BASE_URL = (import.meta.env.VITE_JEJU_CCTV_BASE_URL ?? '').replace(/\/+$/, '');

export type LiveJejuCctv = JejuCctv & { path: string };
/** 앱 안에서 재생하는 카메라 */
export const isLiveCctv = (cctv: JejuCctv): cctv is LiveJejuCctv => cctv.path !== null && (isHq(cctv) ? HQ_ALLOWED : HALLA_ALLOWED);
/** 영상은 있지만 공식 페이지에서만 볼 수 있는 카메라 */
export const isLinkOnlyCctv = (cctv: JejuCctv) => cctv.path !== null && !isLiveCctv(cctv);
export const jejuCctvPage = (cctv: JejuCctv) => cctv.page ?? JEJU_CCTV_PAGE[cctv.kind];
export const jejuCctvUrl = (cctv: LiveJejuCctv) => (cctv.path.startsWith('https:') ? cctv.path : `${JEJU_CCTV_BASE_URL}${cctv.path}`);
