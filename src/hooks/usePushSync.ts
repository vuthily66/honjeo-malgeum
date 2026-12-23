import { useEffect } from 'react';
import type { Lang } from '../i18n/types';
import { useAlertSettings, useFavorites, type FavoriteKey } from '../lib/favorites';
import { pushAvailable, pushPlaces, syncPush } from '../lib/push';

const SAVE_DELAY_MS = 800;

/** 찜·설정·언어가 바뀌거나 앱을 열 때 서버의 알림 설정을 맞춥니다 (켠 적이 없으면 아무것도 보내지 않음) */
export function usePushSync(lang: Lang, nameOf: (key: FavoriteKey) => string) {
  const favorites = useFavorites();
  const { on, better, worse, push } = useAlertSettings();

  useEffect(() => {
    if (!pushAvailable()) return;
    const sync = () => {
      syncPush({ settings: { on, better, worse, push }, lang, places: pushPlaces(favorites, nameOf) }).catch((error: unknown) =>
        // 인터넷이 돌아오거나 앱을 다시 열 때 또 시도
        console.warn('알림 설정을 서버에 맞추지 못했어요', error),
      );
    };
    // 하트를 연달아 누르면 한 번만 저장. 끌 때는 기다리지 않고 바로 지움
    const timer = window.setTimeout(sync, on && push && favorites.length > 0 ? SAVE_DELAY_MS : 0);
    window.addEventListener('online', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', sync);
    };
    // nameOf는 언어가 바뀔 때만 달라짐
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, on, better, worse, push, lang]);
}
