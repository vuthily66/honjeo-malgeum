import type { RegionId, SpotCategory } from '../types/weather';
import { LOCAL_SPOTS } from './localSpots';

/** [위도, 경도] (WGS84) */
export type LatLng = readonly [lat: number, lng: number];

export interface Region {
  id: RegionId;
  name: string;
  direction: string;
  description: string;
  /** 지도 핀 위치 */
  anchor: LatLng;
  /** 대표 지점 해발고도(m) */
  refElevation: number;
  /** ‘CCTV로 하늘 확인하기’의 기본 관광지 */
  cctvSpotId: string;
}

export interface Spot {
  id: string;
  regionId: RegionId;
  name: string;
  category: SpotCategory;
  position: LatLng;
  /** 해발고도(m) */
  elevation: number;
  description: string;
  tip?: string;
  /** 특정 달에만 보여주는 계절 안내 */
  seasonal?: { months: readonly number[]; text: string };
}

export const REGIONS: readonly Region[] = [
  {
    id: 'jeju-city',
    name: '제주시권',
    direction: '북부',
    description: '공항 · 원도심 · 동문시장',
    anchor: [33.483, 126.53],
    refElevation: 20,
    cctvSpotId: 'yongduam',
  },
  {
    id: 'aewol-hallim',
    name: '애월·한림',
    direction: '북서부',
    description: '애월 카페거리 · 협재 해변',
    anchor: [33.413, 126.302],
    refElevation: 15,
    cctvSpotId: 'hyeopjae',
  },
  {
    id: 'seongsan-gujwa',
    name: '성산·구좌',
    direction: '동부',
    description: '성산일출봉 · 월정리 · 우도',
    anchor: [33.476, 126.838],
    refElevation: 15,
    cctvSpotId: 'seongsan-ilchulbong',
  },
  {
    id: 'seogwipo-jungmun',
    name: '서귀포·중문',
    direction: '남서부',
    description: '중문관광단지 · 천지연 · 산방산',
    anchor: [33.272, 126.425],
    refElevation: 40,
    cctvSpotId: 'jungmun-saekdal',
  },
  {
    id: 'pyoseon-namwon',
    name: '표선·남원',
    direction: '남동부',
    description: '표선 해변 · 성읍마을 · 큰엉',
    anchor: [33.335, 126.758],
    refElevation: 30,
    cctvSpotId: 'pyoseon-beach',
  },
  {
    id: 'hallasan',
    name: '한라산·산간',
    direction: '중앙 고지대',
    description: '어리목 · 영실 · 1100고지',
    anchor: [33.383, 126.545],
    refElevation: 850,
    cctvSpotId: 'gosi-1100',
  },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((region) => [region.id, region])) as Record<
  RegionId,
  Region
>;

export const SPOTS: readonly Spot[] = [
  // ── 제주시권 ─────────────────────────────
  {
    id: 'yongduam',
    regionId: 'jeju-city',
    name: '용두암',
    category: '해변',
    position: [33.5164, 126.5119],
    elevation: 5,
    description: '용이 승천하는 모습을 닮은 해안 용암 바위 · 공항에서 10분',
    tip: '파도가 높은 날엔 바위 쪽 접근이 통제될 수 있어요',
  },
  {
    id: 'iho-teu',
    regionId: 'jeju-city',
    name: '이호테우해변',
    category: '해변',
    position: [33.4978, 126.4531],
    elevation: 3,
    description: '빨간·하얀 목마 등대가 서 있는 공항 근처 해변',
    tip: '일몰 명소지만 바닷바람이 강하게 부는 편이에요',
  },
  {
    id: 'dongmun-market',
    regionId: 'jeju-city',
    name: '동문재래시장',
    category: '실내/전시',
    position: [33.5115, 126.5266],
    elevation: 15,
    description: '지붕 덮인 아케이드형 전통시장 · 비 오는 날 대피 1순위',
    tip: '야시장은 저녁 시간대에 열려요',
  },
  {
    id: 'saryeoni',
    regionId: 'jeju-city',
    name: '사려니숲길',
    category: '숲길',
    position: [33.4427, 126.623],
    elevation: 420,
    description: '삼나무·졸참나무가 우거진 해발 400m대 중산간 숲길',
    tip: '숲이 비바람을 막아줘 약한 비엔 오히려 운치 있어요',
  },
  {
    id: 'halla-arboretum',
    regionId: 'jeju-city',
    name: '한라수목원',
    category: '숲길',
    position: [33.4697, 126.4931],
    elevation: 230,
    description: '도심 가까이 있는 수목원과 광이오름 산책로',
  },

  // ── 애월·한림 ─────────────────────────────
  {
    id: 'hyeopjae',
    regionId: 'aewol-hallim',
    name: '협재해수욕장',
    category: '해변',
    position: [33.394, 126.2397],
    elevation: 3,
    description: '비양도가 보이는 에메랄드빛 얕은 바다',
    tip: '북서풍이 불면 해변 체감 바람이 특히 강해요',
  },
  {
    id: 'handam',
    regionId: 'aewol-hallim',
    name: '한담해안산책로',
    category: '해변',
    position: [33.4626, 126.3105],
    elevation: 8,
    description: '애월 카페거리와 이어지는 해안 산책로',
    tip: '강풍이 불면 파도가 산책로 위까지 넘쳐요',
  },
  {
    id: 'saebyeol-oreum',
    regionId: 'aewol-hallim',
    name: '새별오름',
    category: '오름',
    position: [33.3655, 126.3576],
    elevation: 450,
    description: '억새 능선이 아름다운 서부 대표 오름 (해발 519m)',
    tip: '정상 능선엔 바람을 막아줄 곳이 없어요',
  },
  {
    id: 'geum-oreum',
    regionId: 'aewol-hallim',
    name: '금오름',
    category: '오름',
    position: [33.3548, 126.3053],
    elevation: 400,
    description: '분화구 습지와 탁 트인 서부 전망',
    tip: '패러글라이딩 명소일 만큼 바람이 센 날이 많아요',
  },
  {
    id: 'hallim-park',
    regionId: 'aewol-hallim',
    name: '한림공원',
    category: '숲길',
    position: [33.3894, 126.2393],
    elevation: 10,
    description: '야자수길·용암동굴·정원이 모인 테마 공원',
    tip: '협재굴·쌍용굴 동굴 구간은 비를 피할 수 있어요',
  },

  // ── 성산·구좌 ─────────────────────────────
  {
    id: 'seongsan-ilchulbong',
    regionId: 'seongsan-gujwa',
    name: '성산일출봉',
    category: '오름',
    position: [33.4589, 126.9425],
    elevation: 120,
    description: '유네스코 세계자연유산 응회구 (해발 182m)',
    tip: '정상 계단 구간은 바닷바람이 그대로 들이쳐요',
  },
  {
    id: 'seopjikoji',
    regionId: 'seongsan-gujwa',
    name: '섭지코지',
    category: '해변',
    position: [33.4243, 126.9306],
    elevation: 15,
    description: '성산일출봉을 바라보는 해안 초원 산책길',
  },
  {
    id: 'woljeong',
    regionId: 'seongsan-gujwa',
    name: '월정리해변',
    category: '해변',
    position: [33.5563, 126.7958],
    elevation: 3,
    description: '투명한 바다와 카페거리가 있는 동북부 해변',
  },
  {
    id: 'bijarim',
    regionId: 'seongsan-gujwa',
    name: '비자림',
    category: '숲길',
    position: [33.491, 126.8114],
    elevation: 100,
    description: '수령 500~800년 비자나무 2,800여 그루의 숲',
    tip: '숲 안은 바깥보다 바람이 훨씬 약해요',
  },
  {
    id: 'udo',
    regionId: 'seongsan-gujwa',
    name: '우도',
    category: '해변',
    position: [33.504, 126.953],
    elevation: 30,
    description: '성산항에서 도항선으로 15분, 소가 누운 모양의 섬',
    tip: '풍랑특보·강풍이 있으면 도항선 운항이 통제돼요',
  },

  // ── 서귀포·중문 ─────────────────────────────
  {
    id: 'jungmun-saekdal',
    regionId: 'seogwipo-jungmun',
    name: '중문색달해변',
    category: '해변',
    position: [33.2446, 126.4115],
    elevation: 3,
    description: '서핑 명소인 중문관광단지 대표 해변',
  },
  {
    id: 'cheonjiyeon',
    regionId: 'seogwipo-jungmun',
    name: '천지연폭포',
    category: '숲길',
    position: [33.2467, 126.5543],
    elevation: 20,
    description: '난대림 계곡 속 높이 22m 폭포 산책로',
    tip: '계곡 지형이라 바람이 잔잔한 편이에요',
  },
  {
    id: 'jusangjeolli',
    regionId: 'seogwipo-jungmun',
    name: '주상절리대',
    category: '해변',
    position: [33.2378, 126.4255],
    elevation: 20,
    description: '육각 현무암 기둥이 늘어선 해안 절벽',
  },
  {
    id: 'yongmeori',
    regionId: 'seogwipo-jungmun',
    name: '용머리해안',
    category: '해변',
    position: [33.2318, 126.3146],
    elevation: 5,
    description: '산방산 아래 켜켜이 쌓인 사암층 해안',
    tip: '만조·높은 파도 땐 탐방이 통제돼요 (당일 확인 필수)',
  },
  {
    id: 'camellia-hill',
    regionId: 'seogwipo-jungmun',
    name: '카멜리아힐',
    category: '숲길',
    position: [33.2896, 126.3699],
    elevation: 160,
    description: '세계 각국의 동백나무가 모인 정원',
    seasonal: { months: [11, 12, 1, 2], text: '지금이 동백꽃 시즌이에요 🌺' },
  },

  // ── 표선·남원 ─────────────────────────────
  {
    id: 'pyoseon-beach',
    regionId: 'pyoseon-namwon',
    name: '표선해수욕장',
    category: '해변',
    position: [33.3266, 126.841],
    elevation: 3,
    description: '썰물 때 드넓은 원형 백사장이 드러나는 해변',
  },
  {
    id: 'seongeup',
    regionId: 'pyoseon-namwon',
    name: '성읍민속마을',
    category: '실내/전시',
    position: [33.3876, 126.8003],
    elevation: 125,
    description: '초가와 돌담이 남은 조선시대 정의현 읍성 마을',
    tip: '초가 내부·전시 공간 위주로 둘러볼 수 있어요',
  },
  {
    id: 'hueree',
    regionId: 'pyoseon-namwon',
    name: '휴애리자연생활공원',
    category: '숲길',
    position: [33.3087, 126.6339],
    elevation: 170,
    description: '계절 꽃 정원과 감귤 체험 농장',
    seasonal: { months: [12, 1], text: '동백꽃·감귤따기 체험 시즌이에요 🍊' },
  },
  {
    id: 'keuneong',
    regionId: 'pyoseon-namwon',
    name: '큰엉해안경승지',
    category: '해변',
    position: [33.2726, 126.706],
    elevation: 20,
    description: '한반도 모양 숲 터널과 해안 절벽 산책로',
  },
  {
    id: 'jeju-folk-village',
    regionId: 'pyoseon-namwon',
    name: '제주민속촌',
    category: '실내/전시',
    position: [33.3222, 126.8427],
    elevation: 5,
    description: '옛 제주 가옥을 옮겨 온 야외 민속 박물관',
    tip: '전시관·초가 실내 위주로 비 오는 날에도 둘러보기 좋아요',
  },

  // ── 한라산·산간 ─────────────────────────────
  {
    id: 'eorimok',
    regionId: 'hallasan',
    name: '어리목탐방로',
    category: '숲길',
    position: [33.3925, 126.4951],
    elevation: 970,
    description: '윗세오름(1,700m)으로 오르는 한라산 북서쪽 코스',
    tip: '대설·강풍 특보가 내려지면 입산이 통제돼요',
  },
  {
    id: 'yeongsil',
    regionId: 'hallasan',
    name: '영실탐방로',
    category: '오름',
    position: [33.356, 126.496],
    elevation: 1280,
    description: '병풍바위·오백나한을 지나는 가장 짧은 한라산 코스',
    tip: '겨울철엔 아이젠·스패츠가 필수예요',
  },
  {
    id: 'gosi-1100',
    regionId: 'hallasan',
    name: '1100고지 습지',
    category: '숲길',
    position: [33.3576, 126.4627],
    elevation: 1100,
    description: '1100도로 휴게소 옆 람사르 습지 데크길',
    tip: '겨울 상고대 명소 · 도로가 얼면 체인이 필요해요',
  },
  {
    id: 'ecoland',
    regionId: 'hallasan',
    name: '에코랜드',
    category: '숲길',
    position: [33.456, 126.6677],
    elevation: 400,
    description: '곶자왈 숲속을 달리는 기차 테마파크',
    tip: '기차 객실이 있어 비 오는 날에도 둘러보기 좋아요',
  },
  {
    id: 'seongpanak',
    regionId: 'hallasan',
    name: '성판악탐방로',
    category: '숲길',
    position: [33.3849, 126.6199],
    elevation: 750,
    description: '백록담 정상으로 이어지는 완만한 동쪽 코스',
    tip: '정상(백록담) 탐방은 사전 예약제예요',
  },
  /* 제주 곳곳의 로컬 명소 (동백꽃 · 해녀 식당 · 숨은 오름 · 해안도로) */
  ...LOCAL_SPOTS,
];

export const SPOT_BY_ID: Record<string, Spot> = Object.fromEntries(SPOTS.map((spot) => [spot.id, spot]));

export function spotsOf(regionId: RegionId): Spot[] {
  return SPOTS.filter((spot) => spot.regionId === regionId);
}

/**
 * 권역 대표 지점 사이 평균 자동차 이동 시간(분).
 * 평시 기준 대략값이며, 실제 동선은 길찾기 버튼으로 확인합니다.
 */
const DRIVE_MINUTES: Partial<Record<RegionId, Partial<Record<RegionId, number>>>> = {
  'jeju-city': {
    'aewol-hallim': 30,
    'seongsan-gujwa': 45,
    'seogwipo-jungmun': 50,
    'pyoseon-namwon': 50,
    hallasan: 30,
  },
  'aewol-hallim': {
    'seongsan-gujwa': 80,
    'seogwipo-jungmun': 30,
    'pyoseon-namwon': 70,
    hallasan: 35,
  },
  'seongsan-gujwa': {
    'seogwipo-jungmun': 70,
    'pyoseon-namwon': 25,
    hallasan: 45,
  },
  'seogwipo-jungmun': {
    'pyoseon-namwon': 45,
    hallasan: 30,
  },
  'pyoseon-namwon': {
    hallasan: 35,
  },
};

export function driveMinutes(from: RegionId, to: RegionId): number {
  if (from === to) return 0;
  return DRIVE_MINUTES[from]?.[to] ?? DRIVE_MINUTES[to]?.[from] ?? 60;
}
