/**
 * 관광지 카드의 ‘한눈에 보기’ 정보 + 앱 전용 할인 티켓 가격 (낮 관광지 SPOTS · 밤 관광지 NIGHT_SPOTS 공용, id로 찾음)
 *
 * ⚠️ 운영 시간·소요 시간·가격은 데모용 참고 값입니다. 계절·요일·요금 개정에 따라 실제와 다를 수 있어
 *    화면에도 ‘참고용 예시’ 안내를 함께 보여 주고, 결제·티켓도 데모(실제 결제·입장 불가)로만 동작합니다.
 * 밤 관광지의 운영 시간은 nightSpots.ts의 hours를 그대로 씁니다.
 */

export type Parking = 'free' | 'paid' | 'none';
export type Amenity = 'parkingFree' | 'parkingPaid' | 'stroller' | 'indoor' | 'wheelchair' | 'restroom' | 'cafe' | 'nightLights';
export type TicketType = 'adult' | 'youth' | 'child';
export const TICKET_TYPES: readonly TicketType[] = ['adult', 'youth', 'child'];

export interface SpotPrice {
  /** 정가(원) — 성인 · 청소년 · 어린이 */
  adult: number;
  youth: number;
  child: number;
  /** 앱 전용 기본 할인율(%) */
  appOff: number;
}

export interface SpotInfo {
  /** 낮 관광지 운영 시간 ('HH:MM'), null이면 상시 개방 (밤 관광지는 nightSpots의 hours 사용) */
  hours?: { open: string; close: string; lastEntry?: string } | null;
  /** 추천 소요 시간(분) */
  minutes: number;
  parking: Parking;
  /** null이면 무료 입장 (티켓 예매 없음) */
  price: SpotPrice | null;
  amenities: readonly Amenity[];
  /** 식당: ‘무료 입장’으로 보이지 않게 */
  food?: true;
  /** 큰비가 온 뒤에만 볼 수 있는 곳 */
  afterRain?: true;
  /** 매주 쉬는 요일 (0 일요일 ~ 6 토요일) */
  closedWeekday?: number;
}

const free = null;
const p = (adult: number, youth: number, child: number, appOff = 10): SpotPrice => ({ adult, youth, child, appOff });
const h = (open: string, close: string, lastEntry?: string) => ({ open, close, lastEntry });

export const SPOT_INFO: Record<string, SpotInfo> = {
  /* ── 낮 관광지 ── */
  yongduam: { hours: null, minutes: 30, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'iho-teu': { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom', 'stroller'] },
  'dongmun-market': { hours: h('08:00', '21:00'), minutes: 60, parking: 'paid', price: free, amenities: ['indoor', 'parkingPaid', 'stroller', 'restroom'] },
  saryeoni: { hours: h('09:00', '17:00'), minutes: 120, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'halla-arboretum': { hours: h('05:00', '23:00'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'stroller', 'restroom'] },
  hyeopjae: { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree', 'restroom', 'cafe'] },
  handam: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'cafe'] },
  'saebyeol-oreum': { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree'] },
  'geum-oreum': { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree'] },
  'hallim-park': { hours: h('09:00', '18:00', '17:00'), minutes: 120, parking: 'free', price: p(15000, 10000, 9000, 20), amenities: ['parkingFree', 'stroller', 'wheelchair', 'restroom', 'cafe'] },
  'seongsan-ilchulbong': { hours: h('07:00', '20:00', '19:00'), minutes: 90, parking: 'free', price: p(5000, 2500, 2500), amenities: ['parkingFree', 'restroom'] },
  seopjikoji: { hours: null, minutes: 60, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom', 'cafe'] },
  woljeong: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'cafe'] },
  bijarim: { hours: h('09:00', '18:00', '17:00'), minutes: 90, parking: 'free', price: p(3000, 1500, 1500), amenities: ['parkingFree', 'stroller', 'restroom'] },
  udo: { hours: h('08:00', '17:30'), minutes: 240, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom', 'cafe'] },
  'jungmun-saekdal': { hours: null, minutes: 60, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom'] },
  cheonjiyeon: { hours: h('09:00', '22:00', '21:20'), minutes: 60, parking: 'free', price: p(2000, 1000, 1000), amenities: ['parkingFree', 'stroller', 'wheelchair', 'restroom'] },
  jusangjeolli: { hours: h('09:00', '18:00', '17:40'), minutes: 40, parking: 'paid', price: p(2000, 1000, 1000), amenities: ['parkingPaid', 'restroom'] },
  yongmeori: { hours: h('09:00', '17:00'), minutes: 60, parking: 'free', price: p(2500, 1500, 1000), amenities: ['parkingFree', 'restroom'] },
  'camellia-hill': { hours: h('08:30', '18:00', '17:00'), minutes: 90, parking: 'free', price: p(10000, 8000, 7000, 15), amenities: ['parkingFree', 'stroller', 'restroom', 'cafe'] },
  'pyoseon-beach': { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom', 'stroller'] },
  seongeup: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  hueree: { hours: h('09:00', '18:00', '17:00'), minutes: 90, parking: 'free', price: p(13000, 11000, 10000, 15), amenities: ['parkingFree', 'stroller', 'restroom', 'cafe'] },
  keuneong: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  'jeju-folk-village': { hours: h('08:30', '18:00', '17:00'), minutes: 120, parking: 'free', price: p(15000, 12000, 11000, 20), amenities: ['parkingFree', 'stroller', 'wheelchair', 'restroom'] },
  eorimok: { hours: h('06:00', '17:00', '12:00'), minutes: 240, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom'] },
  yeongsil: { hours: h('06:00', '17:00', '12:00'), minutes: 240, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom'] },
  'gosi-1100': { hours: null, minutes: 30, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  ecoland: { hours: h('08:30', '17:30', '16:30'), minutes: 120, parking: 'free', price: p(16000, 13000, 11000, 15), amenities: ['parkingFree', 'stroller', 'wheelchair', 'restroom', 'cafe'] },
  seongpanak: { hours: h('06:00', '17:00', '12:00'), minutes: 480, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom'] },

  /* ── 로컬 명소 (localSpots.ts) ── */
  'wimi-camellia': { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  'sinheung-camellia': { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  soesokkak: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom', 'cafe'] },
  'okdom-village': { hours: h('08:00', '21:00'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], food: true },
  'pyoseon-haenyeo': { hours: h('09:00', '20:00'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], food: true },
  ttarabi: { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree'] },
  yeongjusan: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree'] },
  iseungak: { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree'] },
  boromwat: { hours: h('09:00', '18:00'), minutes: 60, parking: 'free', price: p(6000, 6000, 4000), amenities: ['parkingFree', 'restroom', 'cafe'] },
  'bulgeun-oreum': { hours: h('09:00', '17:00', '16:00'), minutes: 90, parking: 'paid', price: p(1000, 600, 300), amenities: ['parkingPaid', 'restroom'] },
  'jayeon-sarang': { hours: h('10:00', '17:00'), minutes: 60, parking: 'free', price: p(3000, 1000, 1000), amenities: ['parkingFree', 'indoor', 'restroom'] },
  'haenyeo-museum': { hours: h('09:00', '18:00', '17:30'), minutes: 60, parking: 'free', price: p(1100, 500, 0), amenities: ['parkingFree', 'indoor', 'restroom'], closedWeekday: 1 },
  manjanggul: { hours: h('09:00', '18:00', '17:00'), minutes: 60, parking: 'free', price: p(4000, 2000, 2000), amenities: ['parkingFree', 'indoor', 'restroom'] },
  gimnyeong: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'sehwa-beach': { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  hado: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  jimibong: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree'] },
  darangswi: { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'abu-oreum': { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  honinji: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'siheung-haenyeo': { hours: h('07:00', '20:00', '19:30'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], food: true },
  gwakji: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  geumneung: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  wollyeong: { hours: null, minutes: 30, parking: 'free', price: free, amenities: ['parkingFree'] },
  sinchang: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  suwolbong: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  jeoji: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  jeongmul: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree'] },
  hangpaduri: { hours: h('09:00', '18:00', '17:30'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'jeju-modern-art': { hours: h('09:00', '18:00', '17:30'), minutes: 60, parking: 'free', price: p(2000, 1000, 500), amenities: ['parkingFree', 'indoor', 'restroom'], closedWeekday: 1 },
  eongtto: { hours: h('09:00', '18:00'), minutes: 30, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'], afterRain: true },
  jeongbang: { hours: h('09:00', '17:10'), minutes: 40, parking: 'free', price: p(2000, 1000, 1000), amenities: ['parkingFree', 'restroom'] },
  jejigi: { hours: null, minutes: 40, parking: 'none', price: free, amenities: [] },
  'bomok-haenyeo': { hours: h('10:00', '20:00'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], food: true },
  gunsan: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  'andeok-valley': { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'sagye-coast': { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  songaksan: { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  chusa: { hours: h('09:00', '18:00', '17:30'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], closedWeekday: 1 },
  'gotjawal-park': { hours: h('09:00', '17:30', '15:00'), minutes: 90, parking: 'free', price: p(1000, 800, 500), amenities: ['parkingFree', 'restroom'] },
  hamdeok: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom', 'cafe'] },
  dodubong: { hours: null, minutes: 30, parking: 'free', price: free, amenities: ['parkingFree'] },
  samyang: { hours: null, minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'national-museum': { hours: h('09:00', '18:00', '17:30'), minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'indoor', 'restroom'], closedWeekday: 1 },
  'stone-park': { hours: h('09:00', '18:00', '17:00'), minutes: 120, parking: 'free', price: p(5000, 3500, 0), amenities: ['parkingFree', 'restroom'], closedWeekday: 1 },
  'dongbaek-dongsan': { hours: null, minutes: 90, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  eoseungsaengak: { hours: h('06:00', '17:00', '16:00'), minutes: 90, parking: 'paid', price: free, amenities: ['parkingPaid', 'restroom'] },
  'halla-ecoforest': { hours: h('09:00', '17:00'), minutes: 90, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  donnaeko: { hours: null, minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'restroom'] },
  'healing-forest': { hours: h('09:00', '17:00', '16:00'), minutes: 120, parking: 'paid', price: p(1000, 600, 0), amenities: ['parkingPaid', 'restroom'] },

  /* ── 밤 관광지 (운영 시간은 nightSpots.ts) ── */
  'dongmun-night-market': { minutes: 60, parking: 'paid', price: free, amenities: ['indoor', 'parkingPaid', 'stroller', 'nightLights'] },
  'arboretum-night-market': { minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'stroller'] },
  'yongyeon-sanjicheon': { minutes: 30, parking: 'free', price: free, amenities: ['parkingFree', 'nightLights'] },
  'jeju-light-garden': { minutes: 90, parking: 'free', price: p(12000, 10000, 8000, 15), amenities: ['parkingFree', 'stroller', 'nightLights', 'cafe'] },
  seonunjeongsa: { minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'nightLights'] },
  'handam-night': { minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'cafe'] },
  'seongsan-port': { minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
  'woljeong-night': { minutes: 60, parking: 'free', price: free, amenities: ['parkingFree', 'cafe', 'nightLights'] },
  'cheonjiyeon-night': { minutes: 60, parking: 'free', price: p(2000, 1000, 1000), amenities: ['parkingFree', 'stroller', 'nightLights'] },
  saeyeongyo: { minutes: 40, parking: 'free', price: free, amenities: ['parkingFree', 'nightLights'] },
  'olle-market': { minutes: 60, parking: 'paid', price: free, amenities: ['indoor', 'parkingPaid', 'stroller'] },
  lunafall: { minutes: 60, parking: 'free', price: p(22000, 18000, 15000, 20), amenities: ['parkingFree', 'nightLights'] },
  'herb-dongsan': { minutes: 90, parking: 'free', price: p(13000, 10000, 8000, 15), amenities: ['parkingFree', 'stroller', 'nightLights', 'cafe'] },
  lumiverse: { minutes: 90, parking: 'free', price: p(15000, 12000, 10000, 20), amenities: ['parkingFree', 'stroller', 'nightLights'] },
  'byeolbit-nuri': { minutes: 90, parking: 'free', price: p(5000, 3000, 2000), amenities: ['parkingFree', 'indoor', 'wheelchair', 'restroom'] },
  'gosi-1100-stars': { minutes: 40, parking: 'free', price: free, amenities: ['parkingFree'] },
};

const FALLBACK: SpotInfo = { hours: null, minutes: 60, parking: 'free', price: free, amenities: [] };
export const spotInfo = (id: string): SpotInfo => SPOT_INFO[id] ?? FALLBACK;
