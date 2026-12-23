import type { Lang } from '../i18n/types';
import { JEJU_REGION_GRID, latLngToKmaGrid } from '../services/weatherApi';
import { DEMO } from './demo';
import { parseFavorite, saveAlertSettings, type AlertSettings, type FavoriteKey } from './favorites';
import { VAPID_PUBLIC_KEY } from './pushKey';
import { daySpot, nightSpot } from './search';

/**
 * 앱을 닫아도 오는 알림 (서버 푸시) — supabase/PUSH-SETUP.md
 * 켠 사람만 알림 주소·찜한 곳·설정·언어를 Supabase에 저장하고, 끄면 바로 지웁니다. 로그인과 이어지지 않습니다.
 * 공개 키(pushKey.ts)와 Supabase 설정이 모두 있을 때만 켜집니다.
 */
const VAPID_KEY: string = VAPID_PUBLIC_KEY;
const URL_ = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') ?? '';
const KEY = import.meta.env.VITE_SUPABASE_KEY?.trim() ?? '';
/** 서버 알림 설정이 되어 있음. 브라우저가 지원하지 않아도 스위치는 보여 주고 이유를 알려 줌 */
export const PUSH_ENABLED = VAPID_KEY !== '' && URL_ !== '' && KEY !== '' && !DEMO;

/** 이 브라우저에서 쓸 수 있음 (아이폰은 홈 화면에 추가한 앱에서만) */
export const pushAvailable = (): boolean =>
  PUSH_ENABLED && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** 서버에 저장돼 있는 이 기기의 주소. 끌 때 인터넷이 없었으면 다음에 열 때 마저 지우려고 기억 */
const ENDPOINT_KEY = 'jeju-weather-escape:push-endpoint';

export interface PushPlace {
  key: FavoriteKey;
  name: string;
  nx: number;
  ny: number;
}
export interface PushRequest {
  settings: Pick<AlertSettings, 'on' | 'better' | 'worse' | 'push'>;
  lang: Lang;
  places: PushPlace[];
}

/** 찜한 곳마다 앱이 날씨를 확인하는 것과 같은 기상청 격자 */
export function pushPlaces(favorites: readonly FavoriteKey[], nameOf: (key: FavoriteKey) => string): PushPlace[] {
  return favorites.flatMap((key) => {
    const hit = parseFavorite(key);
    if (!hit) return [];
    const position = hit.kind === 'region' ? null : (hit.kind === 'day' ? daySpot(hit.id) : nightSpot(hit.id))?.position;
    const grid = hit.kind === 'region' ? JEJU_REGION_GRID[hit.id] : position && latLngToKmaGrid(position[0], position[1]);
    return grid ? [{ key, name: nameOf(key).slice(0, 80), nx: grid.nx, ny: grid.ny }] : [];
  });
}

const TIMEOUT_MS = 10_000;

async function rpc(name: 'save_push' | 'remove_push', args: Record<string, unknown>): Promise<void> {
  // 로그인 정보를 붙이지 않으려고 Supabase 라이브러리 대신 직접 부릅니다
  const response = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, 'content-type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    keepalive: true, // 끄자마자 앱을 닫아도 삭제가 전달되게
  });
  if (!response.ok) throw new Error(`${name} ${response.status}`);
}

const toBase64Url = (buffer: ArrayBuffer | null) =>
  buffer ? btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '';

async function subscribe(): Promise<PushSubscription> {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('서비스 워커가 없음');
  // 서비스 워커가 끝내 켜지지 않으면 스위치가 잠긴 채 남지 않게
  await Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) => window.setTimeout(() => reject(new Error('서비스 워커가 켜지지 않음')), TIMEOUT_MS)),
  ]);
  const current = await registration.pushManager.getSubscription();
  if (current && toBase64Url(current.options.applicationServerKey) === VAPID_KEY.replace(/=+$/, '')) return current;
  await current?.unsubscribe(); // 서버 키가 바뀌었으면 새로 받음
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_KEY });
}

async function save({ settings, lang, places }: PushRequest) {
  const subscription = await subscribe();
  const { endpoint } = subscription;
  const old = localStorage.getItem(ENDPOINT_KEY);
  // 저장은 됐는데 응답만 끊긴 경우에도 나중에 지울 수 있게 먼저 기억
  localStorage.setItem(ENDPOINT_KEY, endpoint);
  await rpc('save_push', {
    p_endpoint: endpoint,
    p_p256dh: toBase64Url(subscription.getKey('p256dh')),
    p_auth: toBase64Url(subscription.getKey('auth')),
    p_lang: lang,
    p_better: settings.better,
    p_worse: settings.worse,
    p_places: places,
  });
  if (old && old !== endpoint) await rpc('remove_push', { p_endpoint: old });
}

async function remove(unsubscribe: boolean) {
  const endpoint = localStorage.getItem(ENDPOINT_KEY);
  if (unsubscribe) {
    const registration = await navigator.serviceWorker.getRegistration();
    await (await registration?.pushManager.getSubscription())?.unsubscribe();
  }
  if (!endpoint) return;
  await rpc('remove_push', { p_endpoint: endpoint });
  localStorage.removeItem(ENDPOINT_KEY);
}

let queue: Promise<unknown> = Promise.resolve();

/** 지금 설정대로 서버를 맞춥니다: 저장하거나 지움. 빠르게 켜고 꺼도 누른 순서대로 처리 */
export function syncPush(request: PushRequest): Promise<void> {
  const { settings, places } = request;
  const wanted = settings.on && settings.push && places.length > 0 && Notification.permission === 'granted';
  const next = queue.then(() => (wanted ? save(request) : remove(!settings.push)));
  queue = next.catch(() => undefined);
  return next;
}

/** 서버 알림 켜기 (권한을 허용받은 뒤). 잘 켜지면 null, 아니면 문의할 때 쓸 짧은 오류 이름 */
export async function turnOnPush({ settings, ...rest }: Omit<PushRequest, 'settings'> & { settings: AlertSettings }): Promise<string | null> {
  try {
    await syncPush({ settings: { ...settings, push: true }, ...rest });
    saveAlertSettings({ push: true });
    return null;
  } catch (error) {
    console.warn('서버 알림을 켜지 못했어요', error);
    return error instanceof Error ? (error.name === 'Error' ? error.message : error.name) : '';
  }
}
