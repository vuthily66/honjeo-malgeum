import { useEffect, useSyncExternalStore } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import type { RegionId } from '../types/weather';
import { withBase } from './basePath';
import { DEMO } from './demo';
import { isReportKind, type Report, type ReportKind } from './community';

/**
 * 커뮤니티 제보 공유 — 카카오 로그인 + Supabase (supabase/schema.sql)
 * VITE_SUPABASE_URL · VITE_SUPABASE_KEY 가 없으면 꺼져 있고, 제보는 예전처럼 이 기기에만 저장됩니다.
 * 이 키는 브라우저에 공개되는 키(publishable/anon)입니다. 권한은 DB 함수가 로그인한 본인만 허용하도록 막습니다.
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const KEY = import.meta.env.VITE_SUPABASE_KEY?.trim() ?? '';
/** 데모 모드의 예시 제보와 진짜 제보가 섞이지 않도록 데모에서는 끕니다 */
export const SHARING = URL_ !== '' && KEY !== '' && !DEMO;
export const NICKNAME_MAX = 20;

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

/** 커뮤니티를 열거나 로그인에서 돌아왔을 때만 라이브러리를 받습니다 */
function client(): Promise<SupabaseClient> {
  starting ??= import('@supabase/supabase-js')
    .then(({ createClient }) => {
      const created = createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: 'jeju-weather-escape:auth' } });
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
  await refreshFeed();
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
async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (await client()).rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export async function startKakaoLogin() {
  const supabase = await client();
  const back = new URL(withBase(''), window.location.origin);
  back.searchParams.set('tab', 'community');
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
  if (!SHARING || !new URLSearchParams(window.location.search).has(RETURN_PARAM)) return;
  try {
    const { error } = await (await client()).auth.getSession();
    if (error) console.warn('로그인을 마치지 못했어요', error.message);
  } catch (error) {
    console.warn('로그인을 마치지 못했어요', error);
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
  await call('delete_my_account');
  await logout();
}

export async function saveNickname(name: string) {
  set({ nickname: await call<string>('set_nickname', { p_nickname: name }) });
  await refreshFeed();
}

/** 올린 제보의 id */
export async function shareReport(input: { regionId: RegionId; kind: ReportKind; note: string }): Promise<string> {
  const id = await call<string>('post_report', { p_region: input.regionId, p_kind: input.kind, p_note: input.note });
  await refreshFeed();
  return id;
}

export async function unshareReport(id: string) {
  await call('delete_report', { p_id: id });
  set({ feed: state.feed.filter((report) => report.id !== id) });
}

export async function flagReport(id: string) {
  await call('flag_report', { p_id: id });
  set({ feed: state.feed.filter((report) => report.id !== id) });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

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
