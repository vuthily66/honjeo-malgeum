import type { DerivedWeather, RegionId } from '../types/weather';
import type { LatLng, Spot } from '../data/jeju';
import { TICKET_TYPES, spotInfo, type SpotPrice, type TicketType } from '../data/spotInfo';
import { pad2, toKst } from './format';
import type { NightSpot } from '../data/nightSpots';

/** 날씨 연동 자동 할인 쿠폰 + ☀️ 맑음 포인트로 교환한 쿠폰(points) */
export type CouponId = 'escape' | 'rainIndoor' | 'nightEarly' | 'points';
export const COUPON_IDS: readonly CouponId[] = ['escape', 'rainIndoor', 'nightEarly', 'points'];
export const COUPON_OFF: Record<CouponId, number> = { escape: 15, rainIndoor: 15, nightEarly: 20, points: 10 };

/** 상세·예매 시트가 여는 관광지 (낮·밤 관광지 공용) */
export interface BookTarget {
  kind: 'day' | 'night';
  id: string;
  regionId: RegionId;
  /** 한국어 이름 (카카오맵·티켓 기록용) */
  koName: string;
  position: LatLng;
  /** 지붕·실내라 비를 피할 수 있는 곳 */
  indoor: boolean;
  /** 별 보기 명소 (맑은 밤 추천 문구) */
  stars: boolean;
  weather: DerivedWeather;
}

export interface CouponContext {
  target: Pick<BookTarget, 'kind' | 'regionId' | 'indoor' | 'weather'>;
  currentId: RegionId;
  currentWeather: DerivedWeather | null;
  /** 커뮤니티 맑음 포인트로 교환한 쿠폰이 남아 있는지 */
  hasPointsVoucher?: boolean;
}

const wet = (weather: DerivedWeather) => weather.precipType !== 'none';

/** 지금 날씨에서 쓸 수 있는 쿠폰 */
export function eligibleCoupons({ target, currentId, currentWeather, hasPointsVoucher = false }: CouponContext): CouponId[] {
  const result: CouponId[] = [];
  // ☀️ 비 오는 권역(내 위치)에서 비 안 오는 다른 권역 관광지로 피할 때
  if (currentWeather && wet(currentWeather) && !wet(target.weather) && target.regionId !== currentId) result.push('escape');
  // ☔ 관광지에 비가 올 때 실내 관광지
  if (wet(target.weather) && target.indoor) result.push('rainIndoor');
  // 🌙 밤 여행 모드 관광지
  if (target.kind === 'night') result.push('nightEarly');
  // ☀️ 맑음 포인트 쿠폰 (날씨와 상관없이)
  if (hasPointsVoucher) result.push('points');
  return result;
}

/** 쓸 수 있는 쿠폰 중 할인이 가장 큰 것 (자동 선택) */
export function bestCoupon(coupons: readonly CouponId[]): CouponId | null {
  return coupons.reduce<CouponId | null>((best, id) => (best === null || COUPON_OFF[id] > COUPON_OFF[best] ? id : best), null);
}

/** 10원 단위로 맞춤 */
const round10 = (won: number) => Math.round(won / 10) * 10;

/** 앱 전용가 (1인) */
export const appUnitPrice = (price: SpotPrice, type: TicketType) => round10((price[type] * (100 - price.appOff)) / 100);

export type Counts = Record<TicketType, number>;
export const totalPeople = (counts: Counts) => TICKET_TYPES.reduce((sum, type) => sum + counts[type], 0);

export interface Quote {
  /** 정가 합계 */
  regular: number;
  /** 앱 전용 할인액 */
  appDiscount: number;
  /** 날씨 쿠폰 할인액 */
  couponDiscount: number;
  /** 최종 결제 금액 */
  total: number;
  /** 총 할인액 */
  saved: number;
}

/** 최종 결제 금액 계산: 정가 → 앱 전용가 → 날씨 쿠폰(앱 전용가에 추가 할인) */
export function quote(price: SpotPrice, counts: Counts, couponOff: number): Quote {
  const regular = TICKET_TYPES.reduce((sum, type) => sum + price[type] * counts[type], 0);
  const afterApp = TICKET_TYPES.reduce((sum, type) => sum + appUnitPrice(price, type) * counts[type], 0);
  const couponDiscount = round10((afterApp * couponOff) / 100);
  const total = afterApp - couponDiscount;
  return { regular, appDiscount: regular - afterApp, couponDiscount, total, saved: regular - total };
}

/** KST 날짜 키 'YYYY-MM-DD' (오늘 + days일) */
export function kstDateKey(now: Date, days = 0): string {
  const k = toKst(new Date(now.getTime() + days * 86_400_000));
  return `${k.getUTCFullYear()}-${pad2(k.getUTCMonth() + 1)}-${pad2(k.getUTCDate())}`;
}

/** 'YYYY-MM-DD' → 그 날 정오(KST)의 Date (요일·날짜 표시용) */
export const dateFromKey = (key: string) => new Date(`${key}T12:00:00+09:00`);

/* ── 낮·밤 관광지 → 예매 대상 ── */

export function dayTarget(spot: Spot, weather: DerivedWeather): BookTarget {
  return {
    kind: 'day',
    id: spot.id,
    regionId: spot.regionId,
    koName: spot.name,
    position: spot.position,
    indoor: spot.category === '실내/전시' || spotInfo(spot.id).amenities.includes('indoor'),
    stars: false,
    weather,
  };
}

export function nightTarget(spot: NightSpot, weather: DerivedWeather): BookTarget {
  return {
    kind: 'night',
    id: spot.id,
    regionId: spot.regionId,
    koName: spot.name.ko,
    position: spot.position,
    // 지붕 있는 야시장 + 실내 전시관이 있는 곳(별빛누리공원)
    indoor: spot.covered || spotInfo(spot.id).amenities.includes('indoor'),
    stars: spot.category === 'stars',
    weather,
  };
}

/** ‘지금 날씨 추천 포인트’ (최대 2개) */
export type WeatherPoint =
  | { key: 'rainIndoor' | 'rainOutdoor' | 'clearStars' | 'needsRain' | 'mild' }
  | { key: 'windStrong' | 'calmOutdoor'; wind: number }
  | { key: 'cold'; feels: number };

export function weatherPoints(target: Pick<BookTarget, 'id' | 'indoor' | 'stars' | 'weather'>): WeatherPoint[] {
  const { weather, indoor, stars } = target;
  const points: WeatherPoint[] = [];
  const wind = Math.round(weather.windSpeed * 10) / 10;
  if (wet(weather)) points.push({ key: indoor ? 'rainIndoor' : 'rainOutdoor' });
  else if (!indoor && weather.windSpeed >= 9) points.push({ key: 'windStrong', wind });
  else if (spotInfo(target.id).afterRain) points.push({ key: 'needsRain' });
  else if (stars && weather.sky === 'clear') points.push({ key: 'clearStars' });
  else if (!indoor && weather.windSpeed < 4) points.push({ key: 'calmOutdoor', wind });
  if (wet(weather) && !indoor && weather.windSpeed >= 9) points.push({ key: 'windStrong', wind });
  else if (weather.feelsLike <= 3) points.push({ key: 'cold', feels: Math.round(weather.feelsLike) });
  if (points.length === 0) points.push({ key: 'mild' });
  return points.slice(0, 2);
}
