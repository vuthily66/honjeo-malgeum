import type { LatLng } from '../data/jeju';
import { loadKakaoMaps } from '../lib/kakaoMap';

/** 장소 가까이의 주차장 (카카오 장소 검색). 요금·빈자리는 알 수 없음 */
export interface ParkingLot {
  id: string;
  name: string;
  position: LatLng;
  /** 장소에서의 직선거리(m) */
  meters: number;
}

type Raw = Record<string, unknown>;

/** 이름이 맞는 주차장을 찾는 거리 · 공영 주차장 · 이름 없는 주차장 (m) */
const RADIUS = { own: 3000, open: 1000, other: 500 } as const;
const MAX = 3;
/** 이름이 맞는 주차장도 가장 가까운 곳보다 이만큼 더 멀면 다른 동네일 수 있어 뺌 (m) */
const SPREAD = 500;
/** 손님·주민만 쓰는 곳으로 보이는 이름 */
const PRIVATE = /전용|거주자|충전소|호텔|리조트|콘도|펜션|식당|카페|커피|스타벅스|도넛|마트|농협|편의점|카센타|아파트|빌라|병원|의원|학교|교회|주유소|횟집|해장국|오메기떡|갈치|게스트하우스|차고지|장애인|전기차|골프|CC|점 ?주차장/;
const SUFFIX =
  /(해수욕장|해변|해안산책로|해안경승지|해안도로|해안|탐방로|둘레길|숲길|자연휴양림|자연생활공원|동백나무군락|재래시장|매일올레시장|습지|오름)$/;
/** 이름이 다르지만 그곳 방문객이 쓰는 주차장 */
const ALIAS: Record<string, string> = { '빛의섬 루미버스': '제주민속촌', 제주현대미술관: '저지문화예술인마을' };
/** 가게 이름이 없는 주차장 (다른 가게의 손님용 주차장으로 안내하지 않게) */
const UNNAMED = /^(무료|공용|노외|노상|공한지)*주차장\d*$/;
/** 여러 곳에 두루 붙어 그곳의 주차장인지 알 수 없는 말 */
const COMMON = new Set([
  '제주', '서귀포', '서귀포시', '야시장', '식당', '둘레길', '해안도로', '야경', '야간조명', '야간개장', '밤거리', '밤바다', '별빛놀이', '은하수',
]);

/** ‘협재해수욕장’ → 협재, ‘항파두리 항몽유적지’ → 항파두리 · 항몽유적지 … 주차장 이름과 맞춰 볼 말 */
export function parkingWords(name: string): string[] {
  const words = name.replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/ & .*/, '').split(/\s+/).filter(Boolean);
  const cores = [words.join(''), ...(words.length > 1 ? words.filter((word) => word.length >= 3) : [])].flatMap((word) => {
    const plain = word.replace(/^제주(?=..)/, '');
    return [plain, plain.replace(SUFFIX, '')];
  });
  const alias = ALIAS[name] ? [ALIAS[name]] : [];
  return [...new Set([...cores, ...alias])].filter((word) => word.length >= 2 && !COMMON.has(word));
}

/** 그 장소의 주차장 → 공영 주차장 → 그 밖의 순서로, 같은 순서 안에서는 가까운 순 */
export function rankParking(name: string, items: readonly Raw[]): ParkingLot[] {
  const words = parkingWords(name);
  const found = new Map<string, ParkingLot & { tier: number }>();
  for (const item of items) {
    const lot = String(item.place_name ?? '').trim();
    const category = String(item.category_name ?? '');
    const position: LatLng = [Number(item.y), Number(item.x)];
    const meters = Number(item.distance);
    if (!lot || !/주차장/.test(category) || PRIVATE.test(lot) || !position.every(Number.isFinite) || item.distance === '' || !Number.isFinite(meters)) continue;
    const plain = lot.replace(/\s/g, '');
    const own = words.some((word) => plain.includes(word));
    const open = /공영/.test(category + lot);
    if (!own && !open && !UNNAMED.test(plain)) continue;
    if (meters > (own ? RADIUS.own : open ? RADIUS.open : RADIUS.other)) continue;
    const before = found.get(plain);
    if (before && before.meters <= meters) continue;
    found.set(plain, { id: String(item.id), name: lot, position, meters, tier: own ? 0 : open ? 1 : 2 });
  }
  const nearestOwn = Math.min(...[...found.values()].filter((lot) => lot.tier === 0).map((lot) => lot.meters));
  return [...found.values()]
    .filter((lot) => lot.tier !== 0 || lot.meters <= nearestOwn + SPREAD)
    .sort((a, b) => a.tier - b.tier || a.meters - b.meters)
    .slice(0, MAX)
    .map(({ id, name: lot, position, meters }) => ({ id, name: lot, position, meters }));
}

const cache = new Map<string, Promise<ParkingLot[]>>();

/** name은 한국어 이름. 같은 장소는 앱을 여는 동안 한 번만 찾음 */
export function findParking(name: string, position: LatLng): Promise<ParkingLot[]> {
  const key = `${name}@${position.join(',')}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const request = search(name, position);
  cache.set(key, request);
  request.catch(() => cache.delete(key));
  return request;
}

async function search(name: string, [lat, lng]: LatLng): Promise<ParkingLot[]> {
  const maps = await loadKakaoMaps();
  const services = maps.services;
  if (!services) throw new Error('KAKAO');
  const places = new services.Places();
  const location = new maps.LatLng(lat, lng);
  const ask = (run: (done: (data: Raw[], status: string) => void) => void) =>
    new Promise<Raw[]>((resolve, reject) => {
      run((data, status) => {
        if (status === services.Status.OK) resolve(data);
        else if (status === services.Status.ZERO_RESULT) resolve([]);
        else reject(new Error('KAKAO'));
      });
    });
  const [near, named] = await Promise.all([
    ask((done) => places.categorySearch('PK6', done, { location, radius: RADIUS.open, sort: services.SortBy.DISTANCE })),
    // 넓은 관광지는 입구 주차장이 멀어서 이름으로도 찾음
    ask((done) => places.keywordSearch(`${parkingWords(name).at(-1) ?? name} 주차장`, done, { location, radius: RADIUS.own })),
  ]);
  return rankParking(name, [...near, ...named]);
}
