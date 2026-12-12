import { useCallback, useSyncExternalStore } from 'react';

/** CSS 미디어 쿼리가 지금 맞는지 (창 크기를 바꾸면 따라 바뀜) */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
