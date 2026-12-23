/**
 * 닫힌 앱에 보내는 날씨 변동 알림의 판단 규칙 (네트워크 없이 계산만).
 * 앱의 src/lib/weatherAlerts.ts · weatherLogic.ts · i18n 문구와 같아야 하며 tests/push.test.mjs 가 어긋나면 알려 줍니다.
 */

export type ChangeKind = 'rainStopped' | 'cleared' | 'windCalmed' | 'rainStarted' | 'windRose';
export type Lang = 'ko' | 'en' | 'vi' | 'zh' | 'ja' | 'ru';

export interface PlaceState {
  wet: boolean;
  windy: boolean;
  clear: boolean;
  /** 관측 시각 (ISO) */
  observedAt: string;
}
/** 하늘 상태를 못 받았으면 sky가 null */
export interface Observation {
  wet: boolean;
  wind: number;
  sky: string | null;
  observedAt: string;
}
export interface Place {
  key: string;
  name: string;
  nx: number;
  ny: number;
}
export interface Subscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  lang: Lang;
  better: boolean;
  worse: boolean;
  places: Place[];
  states: Record<string, PlaceState>;
}
export interface KmaItem {
  category: string;
  obsrValue?: string;
  fcstDate?: string;
  fcstTime?: string;
  fcstValue?: string;
}

const STRONG_WIND_MS = 9;
const COMPARE_LIMIT_MS = 6 * 3_600_000;
const HOUR_MS = 3_600_000;
const KST_MS = 9 * HOUR_MS;
const BETTER: ReadonlySet<ChangeKind> = new Set<ChangeKind>(['rainStopped', 'cleared', 'windCalmed']);

/** 서버가 아무 주소로나 요청을 보내지 않도록, 브라우저 회사의 알림 서버만 (supabase/push.sql 과 같은 목록) */
export const isPushEndpoint = (endpoint: string): boolean =>
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//.test(endpoint);

/** 밤 10시~아침 7시(한국 시각)에는 보내지 않음 */
export function isQuiet(now: Date): boolean {
  const hour = new Date(now.getTime() + KST_MS).getUTCHours();
  return hour >= 22 || hour < 7;
}

function baseAt(kstMillis: number, minutes: string) {
  const iso = new Date(kstMillis).toISOString();
  return { base_date: iso.slice(0, 10).replaceAll('-', ''), base_time: `${iso.slice(11, 13)}${minutes}` };
}
/** 초단기실황: 매시 정시 관측, 10분 이후 제공 */
export const observationBase = (now: Date, hoursBack = 0) => baseAt(now.getTime() + KST_MS - 10 * 60_000 - hoursBack * HOUR_MS, '00');
/** 초단기예보: 매시 30분 발표, 45분 이후 제공 */
export const forecastBase = (now: Date) => baseAt(now.getTime() + KST_MS - 45 * 60_000, '30');

const numberOf = (value: string | undefined): number | null => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) && Math.abs(parsed) < 900 ? parsed : null;
};

/** 강수나 바람 값이 비어 있으면 null (모르는 것을 '그쳤다'고 알리지 않게) */
export function toObservation(observed: KmaItem[], forecast: KmaItem[], base: { base_date: string; base_time: string }): Observation | null {
  const value = (category: string) => numberOf(observed.find((item) => item.category === category)?.obsrValue);
  const precipitation = value('PTY');
  const wind = value('WSD');
  if (precipitation === null || wind === null) return null;
  const nearest = forecast
    .filter((item) => item.category === 'SKY' && item.fcstValue != null)
    .sort((a, b) => `${a.fcstDate}${a.fcstTime}`.localeCompare(`${b.fcstDate}${b.fcstTime}`))[0];
  const d = base.base_date;
  return {
    wet: Math.round(precipitation) !== 0,
    wind,
    sky: nearest?.fcstValue ?? null,
    observedAt: new Date(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${base.base_time.slice(0, 2)}:00:00+09:00`).toISOString(),
  };
}

export function changeOf(before: PlaceState, after: PlaceState): ChangeKind | null {
  if (before.wet !== after.wet) return after.wet ? 'rainStarted' : 'rainStopped';
  if (before.windy !== after.windy) return after.windy ? 'windRose' : 'windCalmed';
  if (!after.wet && !before.clear && after.clear) return 'cleared';
  return null;
}

export function compare(previous: PlaceState | undefined, seen: Observation): { state: PlaceState; change: ChangeKind | null } {
  const windy = seen.wind >= STRONG_WIND_MS;
  const state: PlaceState = {
    wet: seen.wet,
    windy,
    // 하늘을 모르면 지난 값을 이어 씀 (나중에 '맑아졌다'고 잘못 알리지 않게)
    clear: seen.sky === null ? (previous?.clear ?? true) : !seen.wet && !windy && Math.round(Number(seen.sky)) === 1,
    observedAt: seen.observedAt,
  };
  if (!previous) return { state, change: null };
  const gap = Date.parse(seen.observedAt) - Date.parse(previous.observedAt);
  if (gap < 0) return { state: previous, change: null };
  if (!(gap <= COMPARE_LIMIT_MS)) return { state, change: null };
  return { state, change: changeOf(previous, state) };
}

const EMOJI: Record<ChangeKind, string> = { rainStopped: '🌤️', cleared: '☀️', windCalmed: '🍃', rainStarted: '🌧️', windRose: '💨' };

export const TEXTS: Record<Lang, { title: string; changes: Record<ChangeKind, string> }> = {
  ko: {
    title: '찜한 곳 날씨가 바뀌었어요',
    changes: { rainStopped: '비·눈이 그쳤어요', cleared: '하늘이 맑아졌어요', windCalmed: '바람이 약해졌어요', rainStarted: '비·눈이 오기 시작했어요', windRose: '바람이 강해졌어요' },
  },
  en: {
    title: 'Weather changed at your saved places',
    changes: { rainStopped: 'The rain or snow has stopped', cleared: 'The sky has cleared', windCalmed: 'The wind has dropped', rainStarted: 'Rain or snow has started', windRose: 'The wind has picked up' },
  },
  vi: {
    title: 'Thời tiết ở nơi đã lưu đã thay đổi',
    changes: { rainStopped: 'Mưa/tuyết đã tạnh', cleared: 'Trời đã quang', windCalmed: 'Gió đã yếu đi', rainStarted: 'Bắt đầu có mưa/tuyết', windRose: 'Gió đã mạnh lên' },
  },
  zh: {
    title: '收藏地点的天气有变化',
    changes: { rainStopped: '雨雪停了', cleared: '天空放晴了', windCalmed: '风变小了', rainStarted: '开始下雨或下雪了', windRose: '风变大了' },
  },
  ja: {
    title: 'お気に入りの天気が変わりました',
    changes: { rainStopped: '雨・雪が止みました', cleared: '晴れてきました', windCalmed: '風が弱まりました', rainStarted: '雨・雪が降り始めました', windRose: '風が強まりました' },
  },
  ru: {
    title: 'Погода в избранных местах изменилась',
    changes: { rainStopped: 'Дождь или снег прекратился', cleared: 'Небо прояснилось', windCalmed: 'Ветер стих', rainStarted: 'Начался дождь или снег', windRose: 'Ветер усилился' },
  },
};

/** 알림에 적는 줄 수 (휴대폰 알림은 길면 잘리고, 보낼 수 있는 크기에도 한도가 있음) */
const MAX_LINES = 5;

/** 한 기기의 찜한 곳을 새 관측과 비교. 날씨를 못 받은 곳은 지난 기록을 그대로 둡니다 */
export function review(row: Subscription, weather: ReadonlyMap<string, Observation | null>) {
  const states: Record<string, PlaceState> = {};
  const lines: string[] = [];
  let changed = Object.keys(row.states).length !== row.places.length;
  for (const place of row.places) {
    const previous = row.states[place.key];
    const seen = weather.get(`${place.nx},${place.ny}`);
    if (!seen) {
      if (previous) states[place.key] = previous;
      continue;
    }
    const { state, change } = compare(previous, seen);
    states[place.key] = state;
    if (!previous || previous.observedAt !== state.observedAt || changeOf(previous, state) || previous.clear !== state.clear) changed = true;
    if (change && (BETTER.has(change) ? row.better : row.worse)) lines.push(`${EMOJI[change]} ${place.name}: ${TEXTS[row.lang].changes[change]}`);
  }
  const more = lines.length > MAX_LINES ? [`+${lines.length - MAX_LINES}`] : [];
  return {
    states,
    changed,
    message: lines.length > 0 ? { title: TEXTS[row.lang].title, body: [...lines.slice(0, MAX_LINES), ...more].join('\n') } : null,
  };
}
