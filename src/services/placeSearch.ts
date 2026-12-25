import type { LatLng } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import { withBase } from '../lib/basePath';
import { loadKakaoMaps } from '../lib/kakaoMap';
import type { RegionId } from '../types/weather';

/**
 * 제주 전체 장소 검색: 한국관광공사 TourAPI(요금·이용 시간) + 카카오 장소 검색(가게·작은 장소).
 * 사용자가 ‘제주 전체에서 찾기’를 눌렀을 때만 검색어를 밖으로 보냅니다.
 */
export interface Place {
  id: string;
  name: string;
  address: string;
  position: LatLng;
  region: RegionId | null;
  phone: string;
  image: string;
  /** 관광공사 사진의 공공누리 유형 번호 (1 = 출처 표시, 3 = 출처 표시 + 변경 금지). 모르면 없음 */
  imageType?: string;
  source: 'tour' | 'kakao';
  /** 관광공사: 상세 조회에 쓰는 콘텐츠 종류 번호 */
  typeId?: string;
  /** 카카오: 분류 이름과 장소 페이지 */
  category?: string;
  url?: string;
}

export interface Admission {
  hours: string;
  closed: string;
  fee: string;
  parking: string;
  phone: string;
}

const JEJU_REGION_CODE = '50';
/** 제주도(추자도·마라도 포함)를 감싸는 사각형: 서,남,동,북 */
const JEJU_BOUNDS = '126.08,33.06,127.0,34.05';

type Raw = Record<string, unknown>;
const text = (value: unknown) =>
  String(value ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();

function toPlace(position: LatLng, rest: Omit<Place, 'position' | 'region'>): Place | null {
  const [lat, lng] = position;
  if (!rest.name || !Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) return null;
  return { ...rest, position, region: locateRegion(position) };
}

export function tourPlace(item: Raw): Place | null {
  return toPlace([Number(item.mapy), Number(item.mapx)], {
    id: `tour:${text(item.contentid)}`,
    name: text(item.title),
    address: [text(item.addr1), text(item.addr2)].filter(Boolean).join(' '),
    phone: text(item.tel),
    image: text(item.firstimage).replace(/^http:/, 'https:'),
    imageType: text(item.cpyrhtDivCd).match(/^Type([1-4])$/)?.[1],
    source: 'tour',
    typeId: text(item.contenttypeid),
  });
}

export function kakaoPlace(item: Raw): Place | null {
  const address = text(item.road_address_name) || text(item.address_name);
  if (!address.startsWith('제주')) return null;
  // 주차장·출입구는 여행지가 아니라서 뺌
  if (/(주차장|입출구)$/.test(text(item.category_name))) return null;
  return toPlace([Number(item.y), Number(item.x)], {
    id: `kakao:${text(item.id)}`,
    name: text(item.place_name),
    address,
    phone: text(item.phone),
    image: '',
    source: 'kakao',
    category: text(item.category_name).split('>').pop()?.trim(),
    url: text(item.place_url).replace(/^http:/, 'https:'),
  });
}

const plain = (name: string) => name.replace(/\(.*?\)|\[.*?\]|\s|제주특별자치도|제주/g, '').toLowerCase();
/** 약 300m */
const near = (a: LatLng, b: LatLng) => Math.abs(a[0] - b[0]) < 0.003 && Math.abs(a[1] - b[1]) < 0.0035;

/** 관광공사 결과를 먼저, 같은 곳(이름이 같고 가까움)인 카카오 결과는 뺌 */
export function mergePlaces(tour: readonly Place[], kakao: readonly Place[]): Place[] {
  return [...tour, ...kakao.filter((k) => !tour.some((t) => plain(t.name) === plain(k.name) && near(t.position, k.position)))];
}

async function tourItems(operation: string, params: Record<string, string>): Promise<Raw[]> {
  const query = new URLSearchParams({ MobileOS: 'ETC', MobileApp: 'HonjeoMalgeum', _type: 'json', ...params });
  const response = await fetch(withBase(`api/tour/B551011/KorService2/${operation}?${query}`), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as { response?: { header?: { resultCode?: string }; body?: { items?: { item?: Raw | Raw[] } | '' } } };
  if (body.response?.header?.resultCode !== '0000') throw new Error('TOUR_API');
  const items = body.response.body?.items;
  const list = items && typeof items === 'object' ? items.item ?? [] : [];
  return Array.isArray(list) ? list : [list];
}

async function searchTour(keyword: string): Promise<Place[]> {
  const items = await tourItems('searchKeyword2', { keyword, lDongRegnCd: JEJU_REGION_CODE, numOfRows: '15', pageNo: '1', arrange: 'A' });
  return items.map(tourPlace).filter((p): p is Place => p !== null);
}

async function searchKakao(keyword: string): Promise<Place[]> {
  const maps = await loadKakaoMaps();
  const services = maps.services;
  if (!services) throw new Error('KAKAO');
  return new Promise((resolve, reject) => {
    new services.Places().keywordSearch(
      keyword,
      (data, status) => {
        if (status === services.Status.OK) resolve(data.map(kakaoPlace).filter((p): p is Place => p !== null));
        else if (status === services.Status.ZERO_RESULT) resolve([]);
        else reject(new Error('KAKAO'));
      },
      { rect: JEJU_BOUNDS, size: 15 },
    );
  });
}

/** 한쪽이 실패해도 다른 쪽 결과는 보여 줌. partial: 한쪽을 못 받음 */
export async function findPlaces(keyword: string): Promise<{ places: Place[]; partial: boolean }> {
  const [tour, kakao] = await Promise.allSettled([searchTour(keyword), searchKakao(keyword)]);
  if (tour.status === 'rejected' && kakao.status === 'rejected') throw new Error('SEARCH');
  return {
    places: mergePlaces(tour.status === 'fulfilled' ? tour.value : [], kakao.status === 'fulfilled' ? kakao.value : []),
    partial: tour.status === 'rejected' || kakao.status === 'rejected',
  };
}

/** 관광 종류마다 항목 이름이 달라서 (관광지·문화시설·레포츠·숙박·쇼핑·음식점·행사) */
export function toAdmission(item: Raw): Admission {
  const first = (...keys: string[]) => keys.map((key) => text(item[key])).find(Boolean) ?? '';
  const stay = [text(item.checkintime), text(item.checkouttime)].filter(Boolean).join(' ~ ');
  return {
    hours: first('usetime', 'usetimeculture', 'usetimeleports', 'opentime', 'opentimefood', 'playtime') || stay,
    closed: first('restdate', 'restdateculture', 'restdateleports', 'restdateshopping', 'restdatefood'),
    fee: first('usefee', 'usefeeleports', 'usetimefestival'),
    parking: first('parking', 'parkingculture', 'parkingleports', 'parkingshopping', 'parkingfood', 'parkinglodging'),
    phone: first('infocenter', 'infocenterculture', 'infocenterleports', 'infocentershopping', 'infocenterfood', 'infocenterlodging'),
  };
}

/** 관광지 입장료는 소개 정보가 아니라 반복 안내(‘입 장 료’, ‘관람료’ 등)에 들어 있음 */
export function feeFromInfo(items: readonly Raw[]): string {
  return items
    .filter((item) => /^(?!.*주차).*(입장료|관람료|이용료|요금|체험료)/.test(text(item.infoname).replace(/\s/g, '')))
    .map((item) => text(item.infotext))
    .filter(Boolean)
    .join('\n');
}

export async function fetchAdmission(place: Place): Promise<Admission | null> {
  if (place.source !== 'tour' || !place.typeId) return null;
  const params = { contentId: place.id.slice('tour:'.length), contentTypeId: place.typeId };
  // 요금 안내를 못 받아도 이용 시간 등은 보여 줌
  const [[item], extra] = await Promise.all([tourItems('detailIntro2', params), tourItems('detailInfo2', params).catch(() => [])]);
  const info = toAdmission(item ?? {});
  return { ...info, fee: info.fee || feeFromInfo(extra) };
}
