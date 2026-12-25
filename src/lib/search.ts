import type { RegionId } from '../types/weather';
import { REGIONS, SPOTS, SPOT_BY_ID, type Spot } from '../data/jeju';
import { NIGHT_SPOTS, type NightSpot } from '../data/nightSpots';
import { spotInfo } from '../data/spotInfo';
import { MESSAGES } from '../i18n/messages';
import { matchPlace, normalizePlaceText } from '../i18n/placeAliases';

/** 통합 검색: 관광지·지역 이름과 #해시태그를 6개 언어로 찾습니다 (앱 안의 자료만 씀. ‘제주 전체에서 찾기’를 누를 때만 services/placeSearch가 밖으로 보냄) */

export const TAG_IDS = [
  'oreum', 'beach', 'forest', 'indoor', 'camellia', 'tangerine', 'waterfall', 'sunset', 'surfing', 'cafe', 'market', 'nightView', 'stars', 'free', 'haenyeoFood', 'coastRoad', 'hiddenOreum',
] as const;
export type TagId = (typeof TAG_IDS)[number];

/** 검색창을 눌렀을 때 먼저 보여 주는 해시태그 */
export const POPULAR_TAGS: readonly TagId[] = ['coastRoad', 'camellia', 'haenyeoFood', 'hiddenOreum', 'indoor', 'beach', 'cafe', 'nightView'];

export type SearchHit =
  | { kind: 'region'; id: RegionId; regionId: RegionId }
  | { kind: 'day'; id: string; regionId: RegionId }
  | { kind: 'night'; id: string; regionId: RegionId };

export interface SearchResult {
  hits: SearchHit[];
  /** 앱에 자료가 없는 주제: 지어내지 않고 카카오맵 검색으로 안내 */
  noData: TagId | null;
  /** 식당은 앱에 몇 곳뿐이라 카카오맵 검색도 함께 안내 */
  more?: true;
}

interface TagRule {
  day?: (spot: Spot) => boolean;
  night?: (spot: NightSpot) => boolean;
  /** 6개 언어 이름표 말고도 알아듣는 말 */
  words: readonly string[];
}

const idIn = (...ids: string[]) => (spot: { id: string }) => ids.includes(spot.id);

/** 관광지 자료(분류·소개·편의시설)에 근거가 있는 곳만 넣습니다 */
const RULES: Record<TagId, TagRule> = {
  oreum: { day: (s) => s.category === '오름', words: ['오름', 'oreum', '岳', 'オルム', 'орым'] },
  beach: { day: (s) => s.category === '해변', words: ['해변', '바다', '해수욕장', 'beach', 'sea', 'biển', '海边', '海滩', '海', 'ビーチ', '海岸', 'пляж', 'море'] },
  forest: { day: (s) => s.category === '숲길', words: ['숲', '숲길', '산책', 'forest', 'rừng', '森林', '林', '森', 'лес'] },
  indoor: { day: (s) => s.category === '실내/전시', night: (s) => s.covered, words: ['실내', '실내추천', '비오는날', '전시', 'indoor', 'rainy day', 'trong nhà', 'trời mưa', '室内', '雨天', '屋内', '雨の日', 'в помещении', 'дождь'] },
  camellia: { day: idIn('camellia-hill', 'hueree', 'wimi-camellia', 'sinheung-camellia', 'dongbaek-dongsan'), words: ['동백', '동백꽃', 'camellia', 'hoa trà', '山茶', '山茶花', '椿', 'камелия'] },
  tangerine: { day: idIn('hueree'), words: ['감귤', '귤', '귤따기', '감귤체험', 'tangerine', 'mandarin', 'quýt', '柑橘', '橘子', 'みかん', 'мандарин'] },
  waterfall: { day: idIn('cheonjiyeon', 'jeongbang', 'eongtto'), night: idIn('cheonjiyeon-night'), words: ['폭포', 'waterfall', 'thác', '瀑布', '滝', 'водопад'] },
  sunset: { day: idIn('iho-teu', 'sinchang', 'suwolbong'), words: ['일몰', '노을', '석양', 'sunset', 'hoàng hôn', '日落', '夕阳', '夕日', 'закат'] },
  surfing: { day: idIn('jungmun-saekdal'), words: ['서핑', 'surf', 'surfing', 'lướt sóng', '冲浪', 'サーフィン', 'сёрфинг'] },
  cafe: { day: (s) => spotInfo(s.id).amenities.includes('cafe'), night: (s) => spotInfo(s.id).amenities.includes('cafe'), words: ['카페', '카페거리', 'cafe', 'coffee', 'cà phê', '咖啡', 'カフェ', 'кафе', 'кофе'] },
  market: { day: idIn('dongmun-market'), night: (s) => s.category === 'market', words: ['시장', '야시장', '전통시장', 'market', 'chợ', '市场', '夜市', '市場', 'рынок'] },
  nightView: { night: (s) => s.category === 'nightView' || s.category === 'lightPark', words: ['야경', '밤', 'night view', 'cảnh đêm', '夜景', 'ночной вид'] },
  stars: { night: (s) => s.category === 'stars', words: ['별', '별보기', '은하수', 'stars', 'stargazing', 'ngắm sao', '星', '星空', 'звёзды'] },
  free: { day: (s) => spotInfo(s.id).price === null && !spotInfo(s.id).food, night: (s) => spotInfo(s.id).price === null, words: ['무료', '무료입장', 'free', 'miễn phí', '免费', '無料', 'бесплатно'] },
  coastRoad: { day: idIn('sinchang', 'sagye-coast', 'sehwa-beach', 'gimnyeong', 'hado', 'woljeong', 'handam', 'iho-teu'), words: ['해안도로', '드라이브', '러닝', '달리기', 'coast road', 'drive', 'running', 'đường ven biển', 'lái xe', 'chạy bộ', '海岸公路', '自驾', '跑步', '海岸道路', 'ドライブ', 'ランニング', 'прибрежная дорога', 'пробежка'] },
  hiddenOreum: { day: idIn('ttarabi', 'yeongjusan', 'iseungak', 'jimibong', 'abu-oreum', 'jeongmul', 'jeoji', 'gunsan', 'jejigi'), words: ['숨은오름', '숨은 오름', 'hidden oreum', '小众岳', '隠れたオルム'] },
  haenyeoFood: { day: (s) => spotInfo(s.id).food === true, words: ['해녀', '해녀식당', '해녀의집', '식당', '맛집', '음식', '해산물', 'haenyeo', 'restaurant', 'food', 'seafood', 'nhà hàng', 'quán ăn', 'hải sản', '海女', '餐厅', '美食', '海鲜', 'レストラン', '食堂', 'グルメ', 'ресторан', 'еда'] },
};

const LATIN = /^[\p{Script=Latin}\p{Script=Cyrillic}\d]+$/u;

let tagWords: Map<string, TagId> | null = null;
function tagOf(word: string): TagId | null {
  if (!tagWords) {
    tagWords = new Map();
    for (const id of TAG_IDS) {
      for (const messages of Object.values(MESSAGES)) tagWords.set(normalizePlaceText(messages.search.tags[id]), id);
      for (const alias of RULES[id].words) tagWords.set(normalizePlaceText(alias), id);
    }
  }
  return tagWords.get(word) ?? null;
}

interface NameEntry {
  hit: SearchHit;
  names: string[];
  /** 소개 글 (이름에 없을 때만 봄) */
  text: string;
}

let nameIndex: NameEntry[] | null = null;
function names(): NameEntry[] {
  if (nameIndex) return nameIndex;
  const dictionaries = Object.values(MESSAGES);
  const day = SPOTS.map((spot): NameEntry => ({
    hit: { kind: 'day', id: spot.id, regionId: spot.regionId },
    names: dictionaries.flatMap(({ places }) => places.spots[spot.id]?.name ?? []).map(normalizePlaceText),
    text: dictionaries.map(({ places }) => normalizePlaceText(places.spots[spot.id]?.description ?? '')).join('|'),
  }));
  const night = NIGHT_SPOTS.map((spot): NameEntry => ({
    hit: { kind: 'night', id: spot.id, regionId: spot.regionId },
    names: Object.values(spot.name).map(normalizePlaceText),
    text: Object.values(spot.note).map(normalizePlaceText).join('|'),
  }));
  const regions = REGIONS.map(({ id }): NameEntry => ({
    hit: { kind: 'region', id, regionId: id },
    names: dictionaries.flatMap(({ places }) => places.regions[id].name.split(/[·・/,，、]/)).map(normalizePlaceText),
    text: '',
  }));
  return (nameIndex = [...regions, ...day, ...night]);
}

export const hitKey = (hit: Pick<SearchHit, 'kind' | 'id'>) => `${hit.kind}:${hit.id}`;

const byTag = (id: TagId): SearchHit[] => [
  ...SPOTS.filter((spot) => RULES[id].day?.(spot)).map((spot): SearchHit => ({ kind: 'day', id: spot.id, regionId: spot.regionId })),
  ...NIGHT_SPOTS.filter((spot) => RULES[id].night?.(spot)).map((spot): SearchHit => ({ kind: 'night', id: spot.id, regionId: spot.regionId })),
];

/** 한 낱말(또는 전체 문장)로 찾기: 이름 → 지역 → 해시태그 → 소개 글 */
function find(raw: string): SearchResult {
  const word = normalizePlaceText(raw);
  // 영문·키릴 한두 글자는 아무 데나 걸려서 두 글자부터
  if (!word || (LATIN.test(word) && word.length < 2)) return { hits: [], noData: null };
  const isTag = raw.trim().startsWith('#');
  const tag = tagOf(word);
  const found = new Map<string, SearchHit>();
  const add = (hits: readonly SearchHit[]) => hits.forEach((hit) => found.has(hitKey(hit)) || found.set(hitKey(hit), hit));

  if (tag && (isTag || tag === 'haenyeoFood')) return { hits: byTag(tag), noData: RULES[tag].day || RULES[tag].night ? null : tag, ...(tag === 'haenyeoFood' && { more: true as const }) };

  const entries = names();
  add(entries.filter((entry) => entry.names.some((name) => name.startsWith(word))).map((entry) => entry.hit));
  add(entries.filter((entry) => entry.names.some((name) => name.includes(word))).map((entry) => entry.hit));
  if (tag) add(byTag(tag));
  const place = matchPlace(raw);
  if (place) {
    if (place.spotId) add([{ kind: 'day', id: place.spotId, regionId: place.regionId }]);
    // ‘협재’처럼 별칭 전체가 맞을 때만 지역으로 봄 (긴 문장은 AI 도우미에게)
    else if (place.alias === word) add([{ kind: 'region', id: place.regionId, regionId: place.regionId }]);
  }
  // 지역을 찾았으면 그 지역의 관광지도 함께
  for (const hit of [...found.values()]) {
    if (hit.kind === 'region') add(entries.filter((entry) => entry.hit.kind !== 'region' && entry.hit.regionId === hit.id).map((entry) => entry.hit));
  }
  if (word.length >= 2) add(entries.filter((entry) => entry.text.includes(word)).map((entry) => entry.hit));
  return { hits: [...found.values()], noData: null };
}

/** 검색. ‘애월 #오름’처럼 여러 낱말이면 모두 맞는 곳을 찾습니다 */
export function searchPlaces(query: string): SearchResult {
  // 한글을 치는 중에 남는 낱자(ㅇ, ㅏ)는 빼고 찾음
  const text = query.trim().replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '').trim();
  // 화면의 ‘번역 이름 (한국어 이름)’을 그대로 붙여 넣어도 찾게 괄호에서도 나눔
  const words = text.split(/[\s,()（）]+|(?=#)/).filter((word) => normalizePlaceText(word));
  const whole = words.length > 1 && words.some((word) => word.startsWith('#')) && !tagOf(normalizePlaceText(text)) ? { hits: [], noData: null } : find(text);
  if (whole.hits.length > 0 || whole.noData || words.length < 2) return whole;
  const parts = words.map(find);
  const noData = parts.find((part) => part.noData)?.noData ?? null;
  if (noData) return { hits: [], noData };
  const [first, ...rest] = parts;
  const keys = rest.map((part) => new Set(part.hits.map(hitKey)));
  return { hits: first.hits.filter((hit) => keys.every((set) => set.has(hitKey(hit)))), noData: null };
}

/** 앱에 없는 정보(식당 등)는 카카오맵에서 제주로 좁혀 찾기 */
export const kakaoSearchUrl = (query: string) => {
  const text = query.replaceAll('#', ' ').replace(/\s+/g, ' ').trim();
  return `https://map.kakao.com/link/search/${encodeURIComponent(/제주|jeju/i.test(text) ? text : `제주 ${text}`)}`;
};

/** 찜·검색 결과의 좌표와 한국어 이름을 찾을 때 */
export const daySpot = (id: string): Spot | undefined => SPOT_BY_ID[id];
export const nightSpot = (id: string): NightSpot | undefined => NIGHT_SPOTS.find((spot) => spot.id === id);
