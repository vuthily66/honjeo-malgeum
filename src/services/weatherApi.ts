/**
 * 혼저맑음 — 외부 API 연동 레이어
 *
 * 1) 기상청 단기예보 조회서비스 (공공데이터포털 · VilageFcstInfoService_2.0)
 *    - getUltraSrtNcst  초단기실황 : 기온·습도·풍속·풍향·1시간 강수량·강수형태 (매시 정시 관측)
 *    - getUltraSrtFcst  초단기예보 : 하늘상태(SKY) 보강 — 초단기실황에는 SKY가 없습니다
 *    - getVilageFcst    단기예보   : 강수확률(POP) 보강 — 실황·초단기예보에는 POP가 없습니다
 *    세 오퍼레이션 모두 같은 서비스라 인증키 하나(KMA_API_KEY)로 호출됩니다.
 *
 * 2) 국가교통정보센터(ITS) CCTV 오픈API — cctvInfo (ITS_CCTV_API_KEY)
 *
 * 키가 없거나 호출이 실패하면 getJejuWeatherSnapshot()이 시뮬레이션 데이터로 자동 폴백합니다.
 * 브라우저는 같은 출처의 중계 주소(/api/kma, /api/its)만 부르고, 인증키는 서버(server/apiProxy.mjs)가 붙입니다.
 * 그래서 키는 빌드 결과(JS)에도, 브라우저가 보내는 주소에도 들어가지 않습니다.
 */
import type {
  DataMode,
  DerivedWeather,
  KmaGrid,
  PrecipType,
  RegionId,
  SkyState,
  WeatherReading,
  WeatherSnapshot,
} from '../types/weather';
import { REGIONS, spotsOf } from '../data/jeju';
import { JEJU_CCTVS, JEJU_CCTV_PAGE, jejuCctvUrl } from '../data/jejuCctv';
import { buildSimulationSnapshot } from '../data/simulation';
import { deriveWeather } from '../lib/weatherLogic';
import { floorToHour, pad2 } from '../lib/format';
import { apiStatusReady } from './apiStatus';

/* ───────────────────────── 환경 변수 ───────────────────────── */

const env = import.meta.env;
const trimSlash = (value: string) => value.replace(/\/+$/, '');

/** 기상청 단기예보 조회서비스 엔드포인트 (기본: 키를 붙여 주는 같은 출처 중계 → https://apis.data.go.kr) */
const KMA_BASE_URL = trimSlash(env.VITE_KMA_BASE_URL || '/api/kma/1360000/VilageFcstInfoService_2.0');
/** ITS CCTV 오픈API 엔드포인트 (기본: 키를 붙여 주는 같은 출처 중계 → https://openapi.its.go.kr:9443) */
const ITS_BASE_URL = trimSlash(env.VITE_ITS_BASE_URL || '/api/its');

const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 10 * 60_000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export class WeatherApiError extends Error {
  readonly code: string;

  constructor(message: string, code = 'UNKNOWN') {
    super(message);
    this.name = 'WeatherApiError';
    this.code = code;
  }
}

/** 화면 언어로 안내할 때 쓰는 오류 코드 */
export function apiErrorCode(error: unknown): string {
  return error instanceof WeatherApiError ? error.code : 'UNKNOWN';
}

export function describeApiError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return '알 수 없는 오류가 발생했어요';
}

/* ───────────────────────── 기상청 격자 좌표 ───────────────────────── */

/**
 * 권역별 대표 지점과 기상청 동네예보 격자 좌표(5km Lambert Conformal Conic).
 * latLngToKmaGrid()로 산출했으며, 대표 지점을 바꾸면 nx·ny도 함께 다시 계산하세요.
 */
export const JEJU_REGION_GRID: Record<RegionId, KmaGrid & { label: string; lat: number; lng: number }> = {
  'jeju-city': { nx: 53, ny: 38, label: '제주시청 일대', lat: 33.4996, lng: 126.5312 },
  'aewol-hallim': { nx: 49, ny: 37, label: '애월 곽지 일대', lat: 33.4505, lng: 126.304 },
  'seongsan-gujwa': { nx: 59, ny: 38, label: '구좌 종달 일대', lat: 33.48, lng: 126.895 },
  'seogwipo-jungmun': { nx: 52, ny: 32, label: '서귀포 강정 일대', lat: 33.248, lng: 126.49 },
  'pyoseon-namwon': { nx: 57, ny: 34, label: '남원 태흥 일대', lat: 33.3, lng: 126.77 },
  hallasan: { nx: 52, ny: 35, label: '어리목·영실 일대', lat: 33.37, lng: 126.49 },
};

/** 위경도 → 기상청 격자(nx, ny). 기상청 동네예보 격자 변환식(LCC, 표준위도 30°/60°)과 같습니다. */
export function latLngToKmaGrid(lat: number, lng: number): KmaGrid {
  const RE = 6371.00877; // 지구 반경(km)
  const GRID = 5.0; // 격자 간격(km)
  const SLAT1 = 30.0;
  const SLAT2 = 60.0;
  const OLON = 126.0;
  const OLAT = 38.0;
  const XO = 43;
  const YO = 136;
  const DEGRAD = Math.PI / 180;

  const re = RE / GRID;
  const slat1 = SLAT1 * DEGRAD;
  const slat2 = SLAT2 * DEGRAD;
  const olon = OLON * DEGRAD;
  const olat = OLAT * DEGRAD;

  let sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (sf ** sn * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / ro ** sn;

  let ra = Math.tan(Math.PI * 0.25 + lat * DEGRAD * 0.5);
  ra = (re * sf) / ra ** sn;
  let theta = lng * DEGRAD - olon;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  theta *= sn;

  return {
    nx: Math.floor(ra * Math.sin(theta) + XO + 0.5),
    ny: Math.floor(ro - ra * Math.cos(theta) + YO + 0.5),
  };
}

/* ───────────────────────── 발표 시각 계산 (KST) ───────────────────────── */

export interface KmaBaseTime {
  base_date: string;
  base_time: string;
}

function toBase(kstMillis: number, baseTime: string): KmaBaseTime {
  const d = new Date(kstMillis);
  return { base_date: `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`, base_time: baseTime };
}

/** 초단기실황: 매시 정시 관측, 매시 10분 이후 제공. (자료가 아직 없으면 호출부에서 한 시간 전으로 재시도) */
export function getUltraSrtNcstBase(now: Date, hoursBack = 0): KmaBaseTime {
  const t = now.getTime() + KST_OFFSET_MS - 10 * 60_000 - hoursBack * 3_600_000;
  return toBase(t, `${pad2(new Date(t).getUTCHours())}00`);
}

/** 초단기예보: 매시 30분 발표, 매시 45분 이후 제공 */
export function getUltraSrtFcstBase(now: Date): KmaBaseTime {
  const t = now.getTime() + KST_OFFSET_MS - 45 * 60_000;
  return toBase(t, `${pad2(new Date(t).getUTCHours())}30`);
}

/** 단기예보: 02·05·08·11·14·17·20·23시 발표, 발표 10분 이후 제공 */
export function getVilageFcstBase(now: Date): KmaBaseTime {
  const t = now.getTime() + KST_OFFSET_MS - 10 * 60_000;
  const hour = new Date(t).getUTCHours();
  const baseHour = [23, 20, 17, 14, 11, 8, 5, 2].find((candidate) => candidate <= hour);
  if (baseHour === undefined) return toBase(t - 24 * 3_600_000, '2300');
  return toBase(t, `${pad2(baseHour)}00`);
}

function kmaBaseToIso({ base_date: date, base_time: time }: KmaBaseTime): string {
  const utc = Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(4, 6)) - 1,
    Number(date.slice(6, 8)),
    Number(time.slice(0, 2)),
    Number(time.slice(2, 4)),
  );
  return new Date(utc - KST_OFFSET_MS).toISOString();
}

/** 지금 시각(KST)의 YYYYMMDDHH00 — 예보 시각 비교용 */
function kstHourKey(now: Date): string {
  const k = new Date(now.getTime() + KST_OFFSET_MS);
  return `${k.getUTCFullYear()}${pad2(k.getUTCMonth() + 1)}${pad2(k.getUTCDate())}${pad2(k.getUTCHours())}00`;
}

/* ───────────────────────── HTTP 공통 ───────────────────────── */

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) {
      // 기상청은 키 오류를 HTTP 401/403 + 본문의 오류 코드로 알려 줍니다 (예: SERVICE_KEY_IS_NOT_REGISTERED_ERROR)
      const body = await response.text().catch(() => '');
      const authCode = Object.keys(KMA_AUTH_MESSAGES).find((code) => body.includes(code));
      if (authCode) throw new WeatherApiError(KMA_AUTH_MESSAGES[authCode], authCode);
      if (body.includes('"NO_KEY"')) throw new WeatherApiError('서버에 인증키가 설정되지 않았어요', 'NO_KEY');
      throw new WeatherApiError(`API 서버가 HTTP ${response.status}로 응답했어요`, `HTTP_${response.status}`);
    }
    return await response.text();
  } catch (error) {
    if (error instanceof WeatherApiError) throw error;
    if (controller.signal.aborted) throw new WeatherApiError('API 응답 시간이 초과됐어요', 'TIMEOUT');
    throw new WeatherApiError('네트워크 오류로 API에 연결하지 못했어요', 'NETWORK');
  } finally {
    window.clearTimeout(timer);
  }
}

function pickXmlTag(xml: string, tag: string): string | null {
  const match = new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml);
  return match?.[1]?.trim() || null;
}

const KMA_AUTH_MESSAGES: Record<string, string> = {
  SERVICE_KEY_IS_NOT_REGISTERED_ERROR: '등록되지 않은 인증키예요. 활용신청 승인 직후라면 1~2시간 뒤 다시 시도하세요',
  SERVICE_ACCESS_DENIED_ERROR: '이 인증키로는 기상청 단기예보 서비스에 접근할 수 없어요',
  LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR: '오늘의 API 호출 한도를 초과했어요',
  SERVICE_KEY_IS_EXPIRED_ERROR: '인증키 사용 기간이 만료됐어요',
};

interface KmaItem {
  baseDate: string;
  baseTime: string;
  category: string;
  nx: number;
  ny: number;
  obsrValue?: string;
  fcstDate?: string;
  fcstTime?: string;
  fcstValue?: string;
}

interface KmaResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: KmaItem | KmaItem[] } | '' };
  };
}

type KmaOperation = 'getUltraSrtNcst' | 'getUltraSrtFcst' | 'getVilageFcst';

async function requestKma(operation: KmaOperation, params: Record<string, string | number>): Promise<KmaItem[]> {
  // 인증키(serviceKey)는 중계 서버가 붙입니다
  const query = new URLSearchParams({ pageNo: '1', numOfRows: '100', dataType: 'JSON' });
  for (const [key, value] of Object.entries(params)) query.set(key, String(value));
  const text = await fetchText(`${KMA_BASE_URL}/${operation}?${query.toString()}`);

  let json: KmaResponse;
  try {
    json = JSON.parse(text) as KmaResponse;
  } catch {
    // 인증키 오류 등은 dataType=JSON이어도 XML(OpenAPI_ServiceResponse)로 내려옵니다.
    const authMessage = pickXmlTag(text, 'returnAuthMsg');
    const reason =
      (authMessage && (KMA_AUTH_MESSAGES[authMessage] ?? authMessage)) ??
      pickXmlTag(text, 'resultMsg') ??
      '응답 형식을 해석할 수 없어요 (프록시 설정을 확인하세요)';
    throw new WeatherApiError(`기상청 API 오류: ${reason}`, authMessage ?? 'BAD_RESPONSE');
  }

  const header = json.response?.header;
  if (header?.resultCode !== '00') {
    const code = header?.resultCode === '03' ? 'NO_DATA' : (header?.resultCode ?? 'UNKNOWN');
    throw new WeatherApiError(`기상청 API 오류: ${header?.resultMsg ?? '알 수 없는 응답'} (${header?.resultCode ?? '-'})`, code);
  }
  const items = json.response?.body?.items;
  const item = items && typeof items === 'object' ? items.item : undefined;
  if (!item) throw new WeatherApiError('기상청 API 응답에 관측값이 없어요', 'NO_DATA');
  return Array.isArray(item) ? item : [item];
}

/* ───────────────────────── 기상청 값 해석 ───────────────────────── */

const PTY_CODE: Record<string, PrecipType> = {
  '0': 'none',
  '1': 'rain',
  '2': 'rainSnow',
  '3': 'snow',
  '4': 'shower',
  '5': 'drizzle',
  '6': 'drizzleSnow',
  '7': 'snowFlurry',
};

const SKY_CODE: Record<string, SkyState> = { '1': 'clear', '3': 'partlyCloudy', '4': 'overcast' };

/** 숫자 관측값 (±900 이상은 결측 처리) */
function toNumber(value: string | undefined): number | null {
  if (value == null) return null;
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) >= 900) return null;
  return parsed;
}

/** RN1: 실황은 숫자(mm), 예보는 ‘강수없음’·‘1mm 미만’·‘30.0~50.0mm’ 같은 문자열 */
function parseRain(value: string | undefined): number {
  if (!value || value.includes('없음')) return 0;
  if (value.includes('미만')) return 0.5;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 900 ? parsed : 0;
}

function estimateSky(precipType: PrecipType, humidity: number): SkyState {
  if (precipType !== 'none' || humidity >= 90) return 'overcast';
  if (humidity >= 75) return 'partlyCloudy';
  return 'clear';
}

async function fetchUltraSrtNcst(grid: KmaGrid, now: Date): Promise<{ items: KmaItem[]; base: KmaBaseTime }> {
  try {
    const base = getUltraSrtNcstBase(now);
    return { items: await requestKma('getUltraSrtNcst', { ...base, ...grid, numOfRows: 10 }), base };
  } catch (error) {
    if (!(error instanceof WeatherApiError) || error.code !== 'NO_DATA') throw error;
    // 이번 정시 자료가 아직 올라오지 않았으면 한 시간 전 자료를 씁니다.
    const base = getUltraSrtNcstBase(now, 1);
    return { items: await requestKma('getUltraSrtNcst', { ...base, ...grid, numOfRows: 10 }), base };
  }
}

async function fetchUltraSrtSky(grid: KmaGrid, now: Date): Promise<SkyState | null> {
  const items = await requestKma('getUltraSrtFcst', { ...getUltraSrtFcstBase(now), ...grid, numOfRows: 60 });
  const nearest = items
    .filter((item) => item.category === 'SKY' && item.fcstValue != null)
    .sort((a, b) => `${a.fcstDate}${a.fcstTime}`.localeCompare(`${b.fcstDate}${b.fcstTime}`))[0];
  return nearest ? (SKY_CODE[String(Math.round(Number(nearest.fcstValue)))] ?? null) : null;
}

async function fetchVilagePop(grid: KmaGrid, now: Date): Promise<number | null> {
  const items = await requestKma('getVilageFcst', { ...getVilageFcstBase(now), ...grid, numOfRows: 150 });
  const nowKey = kstHourKey(now);
  const pops = items
    .filter((item) => item.category === 'POP' && item.fcstDate && item.fcstTime)
    .map((item) => ({ key: `${item.fcstDate}${item.fcstTime}`, value: toNumber(item.fcstValue) }))
    .sort((a, b) => a.key.localeCompare(b.key));
  const upcoming = pops.find((pop) => pop.key >= nowKey) ?? pops.at(-1);
  return upcoming?.value ?? null;
}

async function loadGridWeather(grid: KmaGrid, now: Date): Promise<WeatherReading> {
  const [ncst, sky, pop] = await Promise.allSettled([
    fetchUltraSrtNcst(grid, now),
    fetchUltraSrtSky(grid, now),
    fetchVilagePop(grid, now),
  ]);
  if (ncst.status === 'rejected') throw ncst.reason;

  const values: Record<string, string | undefined> = {};
  for (const item of ncst.value.items) values[item.category] = item.obsrValue;

  const temp = toNumber(values.T1H);
  if (temp == null) throw new WeatherApiError('기온(T1H) 관측값이 비어 있어요', 'NO_DATA');
  const humidity = toNumber(values.REH) ?? 70;
  const precipType = PTY_CODE[String(Math.round(toNumber(values.PTY) ?? 0))] ?? 'none';
  const skyFromApi = sky.status === 'fulfilled' ? sky.value : null;

  return {
    temp,
    humidity,
    windSpeed: toNumber(values.WSD) ?? 0,
    windDir: toNumber(values.VEC) ?? 0,
    rain1h: parseRain(values.RN1),
    precipType,
    sky: skyFromApi ?? estimateSky(precipType, humidity),
    skyEstimated: skyFromApi == null,
    pop: pop.status === 'fulfilled' ? pop.value : null,
    observedAt: kmaBaseToIso(ncst.value.base),
    source: 'kma',
    grid,
  };
}

const gridCache = new Map<string, { at: number; promise: Promise<WeatherReading> }>();

/**
 * 기상청 격자(nx, ny)의 현재 날씨.
 * 초단기실황(필수) + 초단기예보 SKY + 단기예보 POP(선택)을 합쳐 돌려주며, 같은 격자는 10분 동안 캐시합니다.
 * 키가 없거나 실황 호출이 실패하면 WeatherApiError를 던집니다.
 */
export async function fetchJejuWeatherByGrid(nx: number, ny: number, options: { now?: Date } = {}): Promise<WeatherReading> {
  if (!(await apiStatusReady).kma) throw new WeatherApiError('서버에 KMA_API_KEY가 설정되지 않았어요', 'NO_KEY');
  const key = `${nx},${ny}`;
  const cached = gridCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.promise;

  const promise = loadGridWeather({ nx, ny }, options.now ?? new Date());
  gridCache.set(key, { at: Date.now(), promise });
  promise.catch(() => gridCache.delete(key)); // 실패한 응답은 캐시하지 않습니다
  return promise;
}

/** 단기예보의 한 시간치 */
export interface HourForecast {
  /** YYYYMMDD (KST) */
  date: string;
  hour: number;
  temp: number | null;
  sky: SkyState | null;
  precipType: PrecipType;
  pop: number;
  windSpeed: number;
}

const forecastCache = new Map<string, { at: number; promise: Promise<HourForecast[]> }>();

/** 지점의 시간별 단기예보 (모레까지). 같은 격자는 10분 동안 캐시합니다. 실패하면 WeatherApiError를 던집니다 */
export async function fetchHourlyForecast(lat: number, lng: number): Promise<HourForecast[]> {
  if (!(await apiStatusReady).kma) throw new WeatherApiError('서버에 KMA_API_KEY가 설정되지 않았어요', 'NO_KEY');
  const grid = latLngToKmaGrid(lat, lng);
  const key = `${grid.nx},${grid.ny}`;
  const cached = forecastCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.promise;
  const promise = requestKma('getVilageFcst', { ...getVilageFcstBase(new Date()), ...grid, numOfRows: 1000 }).then(toHourly);
  forecastCache.set(key, { at: Date.now(), promise });
  promise.catch(() => forecastCache.delete(key));
  return promise;
}

function toHourly(items: KmaItem[]): HourForecast[] {
  const hours = new Map<string, HourForecast>();
  for (const { fcstDate, fcstTime, category, fcstValue } of items) {
    if (!fcstDate || !fcstTime) continue;
    const key = fcstDate + fcstTime;
    let entry = hours.get(key);
    if (!entry) {
      entry = { date: fcstDate, hour: Number(fcstTime.slice(0, 2)), temp: null, sky: null, precipType: 'none', pop: 0, windSpeed: 0 };
      hours.set(key, entry);
    }
    const value = toNumber(fcstValue);
    if (value == null) continue;
    if (category === 'TMP') entry.temp = value;
    else if (category === 'SKY') entry.sky = SKY_CODE[String(value)] ?? null;
    else if (category === 'PTY') entry.precipType = PTY_CODE[String(value)] ?? 'none';
    else if (category === 'POP') entry.pop = value;
    else if (category === 'WSD') entry.windSpeed = value;
  }
  return [...hours.values()].filter((entry) => entry.temp !== null);
}

const NO_RETRY_CODES = new Set(['NO_KEY', 'BAD_RESPONSE', 'NO_DATA', ...Object.keys(KMA_AUTH_MESSAGES)]);

async function withRetry<T>(task: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await task();
  } catch (error) {
    const code = error instanceof WeatherApiError ? error.code : '';
    if (retries <= 0 || NO_RETRY_CODES.has(code)) throw error;
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    return withRetry(task, retries - 1);
  }
}

/* ───────────────────────── 화면용 스냅샷 (자동 폴백) ───────────────────────── */

/**
 * 화면 전체에 쓰는 6개 권역 날씨.
 * - scenarioA / scenarioB: 시뮬레이션
 * - live: 기상청 API. 키가 없거나 한 권역이라도 실패하면 시나리오 A 시뮬레이션으로 폴백(fallbackReason 포함)
 * 이 함수는 예외를 던지지 않습니다.
 */
export async function getJejuWeatherSnapshot(mode: DataMode, now: Date = new Date()): Promise<WeatherSnapshot> {
  if (mode === 'scenarioA') return buildSimulationSnapshot('A', now);
  if (mode === 'scenarioB') return buildSimulationSnapshot('B', now);
  if (!(await apiStatusReady).kma) {
    return { ...buildSimulationSnapshot('A', now, 'live'), fallbackReason: '서버에 KMA_API_KEY가 설정되지 않았어요', fallbackCode: 'NO_KEY' };
  }

  try {
    const entries = await Promise.all(
      REGIONS.map(async (region) => {
        const { nx, ny } = JEJU_REGION_GRID[region.id];
        const reading = await withRetry(() => fetchJejuWeatherByGrid(nx, ny, { now }));
        return [region.id, deriveWeather(reading)] as const;
      }),
    );
    const regions = Object.fromEntries(entries) as Record<RegionId, DerivedWeather>;
    const observedAt =
      entries
        .map(([, weather]) => weather.observedAt)
        .sort()
        .at(-1) ?? floorToHour(now).toISOString();
    return { mode: 'live', source: 'kma', scenario: null, regions, spots: null, observedAt, fetchedAt: now.toISOString() };
  } catch (error) {
    return { ...buildSimulationSnapshot('A', now, 'live'), fallbackReason: describeApiError(error), fallbackCode: apiErrorCode(error) };
  }
}

/**
 * 선택한 권역의 관광지별 날씨.
 * 실시간 모드에서는 관광지마다 자기 격자를 조회하고(같은 격자는 캐시 공유),
 * 실패한 관광지는 권역 대표 관측값으로 대신 표시합니다(approximate: true). 예외를 던지지 않습니다.
 */
export async function fetchSpotsWeather(
  regionId: RegionId,
  snapshot: WeatherSnapshot,
): Promise<Record<string, DerivedWeather>> {
  const spots = spotsOf(regionId);
  const result: Record<string, DerivedWeather> = {};

  if (snapshot.source === 'simulation') {
    for (const spot of spots) {
      const weather = snapshot.spots?.[spot.id];
      result[spot.id] = weather ?? { ...snapshot.regions[regionId], approximate: true };
    }
    return result;
  }

  const settled = await Promise.allSettled(
    spots.map((spot) => {
      const { nx, ny } = latLngToKmaGrid(spot.position[0], spot.position[1]);
      return fetchJejuWeatherByGrid(nx, ny);
    }),
  );
  spots.forEach((spot, index) => {
    const outcome = settled[index];
    result[spot.id] =
      outcome.status === 'fulfilled'
        ? deriveWeather(outcome.value)
        : { ...snapshot.regions[regionId], approximate: true };
  });
  return result;
}

/* ───────────────────────── ITS CCTV ───────────────────────── */

export interface CctvInfo {
  id: string;
  name: string;
  /** 스트림 주소 (HLS m3u8 · mp4 · jpg 등) */
  url: string;
  format: string;
  lat: number;
  lng: number;
  distanceKm: number;
  resolution: string | null;
  updatedAt: string | null;
  /** 영상 제공처 (화면 표시용, 한국어) */
  provider: string;
  /** 제공처 종류 — 화면 언어로 바꿔 보여줄 때 씁니다 */
  providerKind: 'jeju-coast' | 'jeju-mountain' | 'its';
  /** 재생이 안 될 때 열어 줄 원본 페이지 (없으면 url) */
  pageUrl?: string;
}

export interface NearbyCctvOptions {
  /** 검색 반경(km) — 위경도 사각형으로 변환해 조회합니다 */
  radiusKm?: number;
  /** 도로 유형: ex 고속도로 · its 국도 · all 전체 */
  roadType?: 'ex' | 'its' | 'all';
  /** CCTV 유형: 1 실시간 HLS(http) · 4 실시간 HLS(https) 등 — ITS 오픈API 명세 참고 */
  cctvType?: number;
  limit?: number;
}

interface ItsCctvRecord {
  cctvname?: string;
  cctvurl?: string;
  cctvformat?: string;
  cctvtype?: number | string;
  coordx?: number | string;
  coordy?: number | string;
  cctvresolution?: string;
  filecreatetime?: string;
  roadsectionid?: string;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (degree: number) => (degree * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

function normalizeCctv(record: ItsCctvRecord, lat: number, lng: number): CctvInfo | null {
  const url = record.cctvurl?.trim();
  const x = Number(record.coordx);
  const y = Number(record.coordy);
  if (!url || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    id: `${record.roadsectionid ?? ''}:${record.cctvname ?? url}`,
    name: record.cctvname?.trim() || '도로 CCTV',
    url,
    format: record.cctvformat ?? '',
    lat: y,
    lng: x,
    distanceKm: haversineKm(lat, lng, y, x),
    resolution: record.cctvresolution ?? null,
    updatedAt: record.filecreatetime ?? null,
    provider: '국가교통정보센터 도로 CCTV',
    providerKind: 'its',
  };
}

/**
 * 좌표 주변의 ITS CCTV 목록(가까운 순).
 * GET {ITS}/cctvInfo?type&cctvType&minX&maxX&minY&maxY&getType=json  (apiKey는 중계 서버가 붙임)
 */
export async function fetchNearbyCCTV(lat: number, lng: number, options: NearbyCctvOptions = {}): Promise<CctvInfo[]> {
  if (!(await apiStatusReady).its) throw new WeatherApiError('서버에 ITS_CCTV_API_KEY가 설정되지 않았어요', 'NO_KEY');
  const radiusKm = options.radiusKm ?? 5;
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  const query = new URLSearchParams({
    type: options.roadType ?? 'all',
    cctvType: String(options.cctvType ?? 4),
    minX: (lng - dLng).toFixed(6),
    maxX: (lng + dLng).toFixed(6),
    minY: (lat - dLat).toFixed(6),
    maxY: (lat + dLat).toFixed(6),
    getType: 'json',
  });
  const text = await fetchText(`${ITS_BASE_URL}/cctvInfo?${query.toString()}`);

  let json: { response?: { data?: unknown }; data?: unknown };
  try {
    json = JSON.parse(text) as typeof json;
  } catch {
    throw new WeatherApiError('ITS CCTV API 응답을 해석할 수 없어요 (인증키·프록시 설정을 확인하세요)', 'BAD_RESPONSE');
  }
  const raw = json.response?.data ?? json.data ?? [];
  const records = (Array.isArray(raw) ? raw : [raw]) as ItsCctvRecord[];
  return records
    .map((record) => normalizeCctv(record, lat, lng))
    .filter((cctv): cctv is CctvInfo => cctv !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, options.limit ?? 6);
}

/**
 * 제주 재난안전대책본부 실시간 CCTV 중 좌표에서 가까운 카메라(가까운 순).
 * 인증키가 필요 없어 항상 쓸 수 있습니다. 재생은 개발 서버의 `/media/api` 프록시를 거칩니다.
 */
export function findNearbyJejuCctvs(lat: number, lng: number, { radiusKm = 30, limit = 3 } = {}): CctvInfo[] {
  return JEJU_CCTVS.map(
    (cctv): CctvInfo => ({
      id: `jeju:${cctv.id}`,
      name: cctv.name,
      url: jejuCctvUrl(cctv),
      format: 'HLS',
      lat: cctv.position[0],
      lng: cctv.position[1],
      distanceKm: haversineKm(lat, lng, cctv.position[0], cctv.position[1]),
      resolution: null,
      updatedAt: null,
      provider: `제주 재난안전대책본부 · ${cctv.kind}`,
      providerKind: cctv.kind === '산간 적설감시' ? 'jeju-mountain' : 'jeju-coast',
      pageUrl: JEJU_CCTV_PAGE[cctv.kind],
    }),
  )
    .filter((cctv) => cctv.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}
