import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { RegionId } from '../types/weather';
import { ASK_AFTER_SECONDS, mayAsk, readAsk, recordAnswer } from '../lib/alertAsk';
import { saveAlertSettings, toggleFavorite, useAlertSettings, useFavorites, type FavoriteKey } from '../lib/favorites';
import { askNotifyPermission, notifyPermission } from '../lib/notify';
import { installPlatform } from '../lib/pwa';
import { PUSH_ENABLED, pushAvailable, pushPlaces, turnOnPush } from '../lib/push';
import { useI18n } from '../i18n/context';
import { favoriteName } from './PlaceSearch';

const DONE_MS = 6_000;

/**
 * 앱을 쓰는 중에 날씨 변동 알림을 받을지 물어보는 작은 카드.
 * 브라우저의 허용 창은 [알림 받기]를 누른 다음에만 뜹니다. (바로 띄우면 거절하기 쉽고, 한 번 막으면 앱에서 되돌릴 수 없음)
 */
export function AlertAsk({ regionId, blocked }: { regionId: RegionId; blocked: boolean }) {
  const { t, lang, place } = useI18n();
  const favorites = useFavorites();
  const settings = useAlertSettings();
  const [closed, setClosed] = useState(() => !mayAsk(readAsk(), Date.now()));
  const [due, setDue] = useState(false);
  const [phase, setPhase] = useState<'ask' | 'saving' | 'done' | 'partial'>('ask');
  const [reason, setReason] = useState('');

  // 이미 켰거나, 앱 안 알림은 켰는데 이 기기에서 더 켤 수 있는 것이 없으면 묻지 않음
  const nothingToAsk = settings.on && (settings.push || !pushAvailable() || notifyPermission() === 'denied');
  const waiting = !closed && !due && !nothingToAsk;

  useEffect(() => {
    if (!waiting) return;
    let seconds = 0;
    const timer = window.setInterval(() => {
      if (!document.hidden && ++seconds >= ASK_AFTER_SECONDS) setDue(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  // 방금 찜했으면 기다리지 않고 물어봄
  const before = useRef(favorites.length);
  useEffect(() => {
    if (favorites.length > before.current) setDue(true);
    before.current = favorites.length;
  }, [favorites]);

  useEffect(() => {
    if (phase !== 'done') return;
    const timer = window.setTimeout(() => setClosed(true), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (closed || !due || blocked || (phase === 'ask' && nothingToAsk)) return null;

  const close = () => {
    if (phase === 'ask') recordAnswer();
    setClosed(true);
  };

  const accept = async () => {
    setPhase('saving');
    recordAnswer();
    const permission = await askNotifyPermission(); // 누른 직후에 불러야 함
    const regionKey: FavoriteKey = `region:${regionId}`;
    const places = favorites.length > 0 ? favorites : [regionKey];
    // 서버에 먼저 저장: 찜과 설정을 먼저 바꾸면 usePushSync가 ‘아직 꺼짐’으로 보고 방금 만든 알림 주소를 지움
    const error =
      permission === 'granted' && pushAvailable()
        ? await turnOnPush({ settings: { ...settings, on: true }, lang, places: pushPlaces(places, (key) => favoriteName(key, place)) })
        : null;
    if (favorites.length === 0) toggleFavorite(regionKey);
    saveAlertSettings({ on: true, ...(permission === 'granted' && { system: true }) });

    const partial = (why: string) => {
      setReason(why);
      setPhase('partial');
    };
    if (permission === 'unsupported' || (PUSH_ENABLED && !pushAvailable()))
      return partial(installPlatform() === 'android' ? t.alert.unsupportedAndroid : t.alert.unsupported);
    if (permission === 'denied') return partial(t.alert.denied);
    if (permission !== 'granted') return partial(t.alert.askAgain);
    if (error !== null) return partial(`${t.alert.askAgain}${error && ` (${error})`}`);
    setPhase('done');
  };

  const asking = phase === 'ask' || phase === 'saving';
  const title = asking
    ? favorites.length > 0
      ? t.alert.askSaved
      : t.alert.askRegion(place.regionName(regionId))
    : phase === 'done'
      ? t.alert.askDone
      : t.alert.askPartial;
  const body = asking
    ? [favorites.length === 0 && t.alert.askAdds, pushAvailable() && t.alert.pushHint].filter(Boolean).join('. ')
    : phase === 'partial'
      ? reason
      : '';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--nav-h)+var(--safe-bottom)+0.75rem)] z-40 m-0! flex justify-center px-3 md:bottom-24 md:justify-start md:px-6">
      <aside
        aria-label={t.alert.title}
        className="pointer-events-auto w-full max-w-md rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 motion-safe:animate-modal-in"
      >
        <div className="flex items-start gap-3">
          <span aria-hidden className="text-2xl leading-none">
            {phase === 'done' ? '✅' : '🔔'}
          </span>
          <div aria-live="polite" className="min-w-0 flex-1">
            <p className="text-base font-extrabold leading-snug text-slate-900">{title}</p>
            {body && <p className="mt-1 text-xs leading-relaxed text-slate-600">{body}</p>}
          </div>
          {!asking && (
            <button
              type="button"
              onClick={close}
              aria-label={t.common.close}
              className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
        {asking && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={phase === 'saving'}
              onClick={close}
              className="min-h-11 flex-1 rounded-full bg-slate-100 px-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-50"
            >
              {t.alert.askLater}
            </button>
            <button
              type="button"
              disabled={phase === 'saving'}
              onClick={() => void accept()}
              className="min-h-11 flex-1 rounded-full bg-sky-600 px-3 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-50"
            >
              {t.alert.askYes}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
