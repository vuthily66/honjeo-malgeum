import { useEffect, useSyncExternalStore } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import type { RegionId } from '../types/weather';
import { withBase } from './basePath';
import { DEMO } from './demo';
import { isReportKind, type Report, type ReportKind } from './community';

/**
 * 카카오 로그인(선택 — 제보를 나눌 때 필요) · 커뮤니티 제보 공유 — Supabase (supabase/schema.sql)
 * VITE_SUPABASE_URL · VITE_SUPABASE_KEY 가 없으면 둘 다 꺼져 있어 로그인 없이 열리고, 제보는 이 기기에만 저장됩니다.
 * 이 키는 브라우저에 공개되는 키(publishable/anon)입니다. 권한은 DB 함수가 로그인한 본인만 허용하도록 막습니다.
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const KEY = import.meta.env.VITE_SUPABASE_KEY?.trim() ?? '';
/** 로그인을 쓸 수 있음. 첫 화면에서 로그인하거나 로그인 없이 둘러볼 수 있음 (components/LoginGate.tsx) */
export const LOGIN_ENABLED = URL_ !== '' && KEY !== '';
/** 데모 모드의 예시 제보와 진짜 제보가 섞이지 않도록 데모에서는 끕니다 */
export const SHARING = LOGIN_ENABLED && !DEMO;
export const NICKNAME_MAX = 20;

const SESSION_KEY = 'jeju-weather-escape:auth';
/** 카카오에서 돌아왔다는 표시 (?login=1) */
const RETURN_PARAM = 'login';
const REFRESH_MS = 60_000;

export interface ShareState {
  /** undefined: 확인 중, null: 로그인 안 함 */
  user: { id: string; suggestedName: string } | null | undefined;
  /** undefined: 확인 중, null: 아직 정하지 않음 */
  nickname: string | null | undefined;
  feed: Report[];
  feedStatus: 'loading' | 'ready' | 'error';
}

let state: ShareState = { user: undefined, nickname: undefined, feed: [], feedStatus: 'loading' };
const listeners = new Set<() => void>();
const set = (patch: Partial<ShareState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

let starting: Promise<SupabaseClient> | null = null;

/** 로그인 설정이 있을 때만 라이브러리를 받습니다 */
function client(): Promise<SupabaseClient> {
  starting ??= import('@supabase/supabase-js')
    .then(({ createClient }) => {
      const created = createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: SESSION_KEY } });
      // 콜백 안에서 바로 Supabase를 다시 부르면 멈출 수 있어 다음 차례로 미룹니다
      created.auth.onAuthStateChange((_event, session) => void setTimeout(() => void applySession(created, session), 0));
      return created;
    })
    .catch((error: unknown) => {
      starting = null;
      throw error;
    });
  return starting;
}

async function applySession(supabase: SupabaseClient, session: Session | null) {
  const id = session?.user.id ?? null;
  if (state.user !== undefined && (state.user?.id ?? null) === id) return;
  const meta = session?.user.user_metadata ?? {};
  const name = [meta.preferred_username, meta.user_name, meta.name].find((value) => typeof value === 'string' && value.trim());
  set({
    user: id ? { id, suggestedName: String(name ?? '').trim().slice(0, NICKNAME_MAX) } : null,
    nickname: id ? undefined : null,
  });
  if (id) {
    const { data, error } = await supabase.rpc('my_nickname');
    if (state.user?.id !== id) return;
    set({ nickname: !error && typeof data === 'string' ? data : null });
  }
  if (SHARING && (id || hasStoredSession() || guest)) await refreshFeed();
}

interface FeedRow {
  id: string;
  region_id: RegionId;
  kind: string;
  note: string;
  nickname: string;
  created_at: string;
  mine: boolean;
}

export async function refreshFeed() {
  try {
    const { data, error } = await (await client()).rpc('community_feed');
    if (error) throw error;
    const feed = (data as FeedRow[])
      .filter((row) => isReportKind(row.kind))
      .map((row): Report => ({
        id: row.id,
        regionId: row.region_id,
        kind: row.kind as ReportKind,
        note: row.note,
        createdAt: row.created_at,
        helpful: 0,
        mine: row.mine,
        sample: false,
        shared: true,
        author: row.nickname,
      }));
    set({ feed, feedStatus: 'ready' });
  } catch {
    // 이미 받은 목록이 있으면 그대로 두고, 처음부터 못 받았을 때만 알립니다
    if (state.feedStatus !== 'ready') set({ feedStatus: 'error' });
  }
}

/** DB 함수 호출. 실패하면 오류 코드(COOLDOWN 등)를 message로 던집니다 */
export async function callDb<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (await client()).rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/**
 * 로그인 처리 상태. PC에서는 바깥 창이 로그인을 마치고 폰 목업 안의 앱이 화면을 보여 주므로,
 * 같은 탭의 두 창이 함께 읽는 sessionStorage로 전합니다.
 */
type LoginProgress = 'pending' | 'failed' | 'left' | null;
const PROGRESS_KEY = 'jeju-weather-escape:login';
/** 로그인 처리가 끝나지 않을 때 기다리는 시간 */
const PENDING_MS = 12_000;

function readProgress(): LoginProgress {
  try {
    const value = window.sessionStorage.getItem(PROGRESS_KEY);
    return value === 'pending' || value === 'failed' || value === 'left' ? value : null;
  } catch {
    return null;
  }
}
let progress = readProgress();
function setProgress(next: LoginProgress) {
  progress = next;
  try {
    if (next) window.sessionStorage.setItem(PROGRESS_KEY, next);
    else window.sessionStorage.removeItem(PROGRESS_KEY);
  } catch {
    // 무시
  }
  listeners.forEach((listener) => listener());
}
// 테스트(Node)에는 window가 없음
if (typeof window !== 'undefined') window.addEventListener('storage', (event) => {
  if (event.storageArea !== window.localStorage && event.key === PROGRESS_KEY) {
    progress = readProgress();
    listeners.forEach((listener) => listener());
  }
});

const GUEST_KEY = 'jeju-weather-escape:guest';
let guest = (() => {
  try {
    return window.localStorage.getItem(GUEST_KEY) === '1';
  } catch {
    return false;
  }
})();

/** 로그인 없이 둘러보기. 다음에 열 때는 로그인 화면을 건너뜁니다 */
export function continueAsGuest() {
  guest = true;
  try {
    window.localStorage.setItem(GUEST_KEY, '1');
  } catch {
    // 저장하지 못하면 이번에만 건너뜀
  }
  setProgress(null);
  if (SHARING && state.user === null) void refreshFeed();
}

export async function startKakaoLogin() {
  setProgress(null);
  const supabase = await client();
  const back = new URL(withBase(''), window.location.origin);
  // 공유받은 화면 주소(?tab=map 등)로 들어왔으면 로그인 뒤에도 그 화면으로
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (tab) back.searchParams.set('tab', tab);
  back.searchParams.set(RETURN_PARAM, '1');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao',
    options: { redirectTo: back.href, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw error ?? new Error('NO_URL');
  // 카카오 로그인 화면은 iframe(PC 폰 목업) 안에서 열리지 않으므로 바깥 창을 옮깁니다
  (window.top ?? window).location.assign(data.url);
}

/** 카카오에서 돌아온 주소의 로그인 코드를 처리하고 주소를 정리합니다 (폰 목업 안의 앱에는 자동으로 전해짐) */
export async function finishLogin() {
  // 폰 목업 안의 앱은 바깥 창이 전해 주는 상태만 읽습니다
  if (!LOGIN_ENABLED || window.parent !== window) return;
  if (!new URLSearchParams(window.location.search).has(RETURN_PARAM)) {
    setProgress(null);
    return;
  }
  setProgress('pending');
  try {
    const { data, error } = await (await client()).auth.getSession();
    if (error) console.warn('로그인을 마치지 못했어요', error.message);
    setProgress(data.session ? null : 'failed');
  } catch (error) {
    console.warn('로그인을 마치지 못했어요', error);
    setProgress('failed');
  }
  const url = new URL(window.location.href);
  for (const name of [RETURN_PARAM, 'code', 'error', 'error_code', 'error_description']) url.searchParams.delete(name);
  url.hash = '';
  window.history.replaceState(null, '', url);
}

export async function logout() {
  // 이 기기에서만 로그아웃
  await (await client()).auth.signOut({ scope: 'local' });
}

export async function deleteAccount() {
  await callDb('delete_my_account');
  setProgress('left');
  await logout();
}

export async function saveNickname(name: string) {
  set({ nickname: await callDb<string>('set_nickname', { p_nickname: name }) });
  await refreshFeed();
}

/** 올린 제보의 id */
export async function shareReport(input: { regionId: RegionId; kind: ReportKind; note: string }): Promise<string> {
  const id = await callDb<string>('post_report', { p_region: input.regionId, p_kind: input.kind, p_note: input.note });
  await refreshFeed();
  return id;
}

export async function unshareReport(id: string) {
  await callDb('delete_report', { p_id: id });
  set({ feed: state.feed.filter((report) => report.id !== id) });
}

export async function flagReport(id: string) {
  await callDb('flag_report', { p_id: id });
  set({ feed: state.feed.filter((report) => report.id !== id) });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function hasStoredSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) !== null;
  } catch {
    return false;
  }
}

type LoginStatus = 'checking' | 'in' | 'guest' | 'out';

/**
 * 저장된 로그인 정보가 있으면 서버 확인을 기다리지 않고 엽니다. 인터넷이 끊겼거나 로그인 서버가 잠시 멈춰도
 * 이미 로그인한 사람은 계속 쓸 수 있습니다. 로그아웃·만료로 정보가 지워지면 첫 화면으로 돌아가고,
 * '로그인 없이 둘러보기'를 고른 적이 있으면 앱에 그대로 남습니다.
 */
function loginStatus(): LoginStatus {
  if (state.user || hasStoredSession()) return 'in';
  if (progress === 'pending') return 'checking';
  // 로그인 실패·탈퇴 안내가 있으면 둘러보던 사람에게도 첫 화면에서 알림
  return guest && progress === null ? 'guest' : 'out';
}

/** 로그인 화면용 */
export function useLogin(): { status: LoginStatus; notice: 'failed' | 'left' | null } {
  const status = useSyncExternalStore(subscribe, loginStatus);
  const current = useSyncExternalStore(subscribe, () => progress);
  useEffect(() => {
    void client().catch(() => undefined);
  }, []);
  useEffect(() => {
    if (status !== 'checking') return;
    const timer = window.setTimeout(() => setProgress('failed'), PENDING_MS);
    return () => window.clearTimeout(timer);
  }, [status]);
  return { status, notice: current === 'pending' ? null : current };
}

/** 로그인·닉네임만 필요한 화면용 (제보를 1분마다 받지 않음) */
export function useAccount(): Pick<ShareState, 'user' | 'nickname'> {
  useEffect(() => {
    // 로그인 서버에 닿지 못하면 로그인하지 않은 것으로 보고 읽기는 되게 함
    if (SHARING) client().catch(() => state.user === undefined && set({ user: null, nickname: null }));
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}

/** 커뮤니티 화면용. 화면이 보이는 동안 1분마다 새 제보를 받습니다 */
export function useShare(): ShareState {
  useEffect(() => {
    if (!SHARING) return;
    // 이미 열어 본 적이 있으면 바로 새로고침, 처음이면 로그인 상태를 확인한 뒤(applySession) 받습니다
    if (state.user !== undefined) void refreshFeed();
    else client().catch(() => set({ feedStatus: 'error' }));
    const refresh = () => {
      if (document.visibilityState === 'visible') void refreshFeed();
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return useSyncExternalStore(subscribe, () => state);
}
