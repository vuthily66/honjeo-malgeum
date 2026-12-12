import { useSyncExternalStore } from 'react';
import { withBase } from '../lib/basePath';

/**
 * 서버에 인증키가 설정돼 있는지 (키 값은 브라우저로 오지 않고, 있다/없다만 옵니다).
 * GET /api/status → { kma, its } — server/apiProxy.mjs
 *
 * 첫 화면이 깜박이지 않게 지난번 결과를 먼저 쓰고, 서버 답이 오면 바꿉니다.
 */
export interface ApiStatus {
  kma: boolean;
  its: boolean;
}

const STORAGE_KEY = 'jeju-weather-escape:api-status';
const OFF: ApiStatus = { kma: false, its: false };

function readCached(): ApiStatus {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<ApiStatus> | null;
    return { kma: value?.kma === true, its: value?.its === true };
  } catch {
    return OFF;
  }
}

let current: ApiStatus = typeof window === 'undefined' ? OFF : readCached();
const listeners = new Set<() => void>();

/** 서버 확인이 끝나면 풀리는 약속 (실패하면 둘 다 false) */
export const apiStatusReady: Promise<ApiStatus> =
  typeof window === 'undefined'
    ? Promise.resolve(OFF)
    : fetch(withBase('api/status'), { headers: { Accept: 'application/json' }, cache: 'no-store' })
        .then(async (response) => (response.ok ? ((await response.json()) as Partial<ApiStatus>) : OFF))
        .catch(() => OFF)
        .then((value) => {
          const next = { kma: value.kma === true, its: value.its === true };
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            // 무시
          }
          if (next.kma !== current.kma || next.its !== current.its) {
            current = next;
            listeners.forEach((listener) => listener());
          }
          return next;
        });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useApiStatus(): ApiStatus {
  return useSyncExternalStore(subscribe, () => current);
}
