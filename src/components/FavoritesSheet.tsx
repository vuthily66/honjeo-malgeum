import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { BellRing, X } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import type { SearchHit } from '../lib/search';
import { parseFavorite, saveAlertSettings, useAlertRecords, useAlertSettings, useFavorites } from '../lib/favorites';
import type { ChangeKind } from '../lib/weatherAlerts';
import type { PlaceChange } from '../hooks/useWeatherAlerts';
import { installPlatform } from '../lib/pwa';
import { PUSH_ENABLED, pushAvailable, pushPlaces, syncPush } from '../lib/push';
import { askNotifyPermission, notifyPermission } from '../lib/notify';
import { formatObservedAt } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useModalDialog } from '../hooks/useModalDialog';
import { HitRow, favoriteName } from './PlaceSearch';

export const CHANGE_EMOJI: Record<ChangeKind, string> = { rainStopped: '🌤️', cleared: '☀️', windCalmed: '🍃', rainStarted: '🌧️', windRose: '💨' };

/** 휴대폰은 아래에서 올라오는 시트, 넓은 화면은 가운데 창 */
function Sheet({ title, badge, onClose, children }: { title: string; badge?: ReactNode; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalDialog(dialogRef, onClose);
  return (
    <div className="fixed inset-0 z-50 m-0! flex items-end justify-center pt-(--safe-top) sm:items-center sm:p-4">
      <div aria-hidden onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-fade-in" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl motion-safe:animate-modal-in sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center gap-2 px-5 pb-1 pt-4">
          <h2 id={titleId} className="min-w-0 flex-1 text-lg font-extrabold leading-snug text-slate-900">
            {title} {badge}
          </h2>
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-3 pb-[calc(1.25rem+var(--safe-bottom))] pt-1">{children}</div>
      </div>
    </div>
  );
}

const ExampleTag = () => {
  const { t } = useI18n();
  return <span className="rounded-full bg-violet-100 px-2 py-0.5 align-middle text-xs font-bold text-violet-800">{t.alert.exampleTag}</span>;
};

interface ListProps {
  night: boolean;
  weatherOf: (hit: SearchHit) => DerivedWeather | null;
  onOpen: (hit: SearchHit) => void;
  onClose: () => void;
}

/** 찜한 곳 목록 + 날씨 변동 알림 설정 */
export function FavoritesSheet({ night, weatherOf, onOpen, onClose, onExample }: ListProps & { onExample: () => void }) {
  const { t, lang, place } = useI18n();
  const favorites = useFavorites();
  const records = useAlertRecords();
  const settings = useAlertSettings();
  // 하트를 풀어도 닫기 전까지는 줄을 남겨 두어 잘못 누른 것을 되돌릴 수 있게
  const [listed] = useState(favorites);
  const [permission, setPermission] = useState(notifyPermission);

  const toggleSystem = async (next: boolean) => {
    if (!next) return saveAlertSettings({ system: false });
    const result = await askNotifyPermission();
    setPermission(result);
    saveAlertSettings({ system: result === 'granted' });
  };

  const [push, setPush] = useState<'idle' | 'saving' | 'dismissed' | 'failed'>('idle');
  /** 문의할 때 원인을 알 수 있게 오류 이름만 짧게 붙임 */
  const [pushError, setPushError] = useState('');
  const togglePush = async (next: boolean) => {
    setPush('idle');
    if (!next) return saveAlertSettings({ push: false }); // 서버에서 지우는 일은 usePushSync가
    const result = await askNotifyPermission();
    setPermission(result);
    if (result !== 'granted') return setPush('dismissed');
    setPush('saving');
    try {
      await syncPush({ settings: { ...settings, push: true }, lang, places: pushPlaces(favorites, (key) => favoriteName(key, place)) });
      saveAlertSettings({ push: true });
      setPush('idle');
    } catch (error) {
      console.warn('서버 알림을 켜지 못했어요', error);
      setPushError(error instanceof Error ? (error.name === 'Error' ? error.message : error.name) : '');
      setPush('failed');
    }
  };
  const pushOn = settings.push && permission === 'granted' && pushAvailable();
  // 카카오톡 등 앱 안의 브라우저는 알림을 지원하지 않음
  const unsupported = installPlatform() === 'android' ? t.alert.unsupportedAndroid : t.alert.unsupported;
  const pushHint = !pushAvailable()
    ? unsupported
    : permission === 'denied'
      ? t.alert.denied
      : push === 'dismissed'
        ? t.alert.dismissed
        : push === 'failed'
          ? `${t.alert.pushFailed}${pushError && ` (${pushError})`}`
          : t.alert.pushHint;

  return (
    <Sheet title={t.fav.title} onClose={onClose}>
      {listed.length === 0 ? (
        <p className="px-2 py-3 text-sm text-slate-600">🤍 {t.fav.empty}</p>
      ) : (
        <ul>
          {listed.map((key) => {
            const hit = parseFavorite(key);
            const change = records[key]?.change;
            return (
              hit && (
                <HitRow
                  key={key}
                  hit={hit}
                  weather={weatherOf(hit)}
                  night={night}
                  note={change && `${CHANGE_EMOJI[change.kind]} ${t.alert.changes[change.kind]} · ${formatObservedAt(change.at)}`}
                  onOpen={() => onOpen(hit)}
                />
              )
            );
          })}
        </ul>
      )}

      <section aria-label={t.alert.title} className="mx-2 mt-3 rounded-2xl bg-sky-50 p-3 ring-1 ring-sky-100">
        <Switch label={t.alert.title} hint={t.alert.hint} checked={settings.on} onChange={(on) => saveAlertSettings({ on })} strong />
        {settings.on && (
          <div className="mt-1 border-t border-sky-100 pt-1">
            <Switch label={t.alert.better} hint={t.alert.betterHint} checked={settings.better} onChange={(better) => saveAlertSettings({ better })} />
            <Switch label={t.alert.worse} hint={t.alert.worseHint} checked={settings.worse} onChange={(worse) => saveAlertSettings({ worse })} />
            <Switch
              label={t.alert.system}
              hint={permission === 'unsupported' ? unsupported : permission === 'denied' ? t.alert.denied : t.alert.systemHint}
              checked={settings.system && permission === 'granted'}
              disabled={permission === 'unsupported'}
              onChange={(next) => void toggleSystem(next)}
            />
            {PUSH_ENABLED && (
              <Switch
                label={t.alert.push}
                hint={pushHint}
                checked={pushOn}
                disabled={push === 'saving' || !pushAvailable()}
                onChange={(next) => void togglePush(next)}
              />
            )}
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{settings.on && pushOn ? t.alert.notePush : t.alert.note}</p>
        <button
          type="button"
          onClick={onExample}
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-sky-700 ring-1 ring-sky-300 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <BellRing aria-hidden className="size-4 shrink-0" />
          {t.alert.example}
        </button>
      </section>
    </Sheet>
  );
}

interface SwitchProps {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  strong?: boolean;
  onChange: (next: boolean) => void;
}

function Switch({ label, hint, checked, disabled = false, strong = false, onChange }: SwitchProps) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center gap-3 rounded-xl py-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed"
    >
      <span className="min-w-0 flex-1">
        <span id={`${id}-label`} className={cn('block font-extrabold text-slate-900', strong ? 'text-base' : 'text-sm')}>
          {strong && <span aria-hidden>🔔 </span>}
          {label}
        </span>
        <span id={`${id}-hint`} className="block text-xs leading-snug text-slate-600">
          {hint}
        </span>
      </span>
      <span aria-hidden className={cn('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-sky-600' : 'bg-slate-300', disabled && 'opacity-40')}>
        <span className={cn('absolute left-0.5 top-0.5 size-6 rounded-full bg-[#ffffff] shadow transition-transform', checked && 'translate-x-5')} />
      </span>
    </button>
  );
}

/** 바뀐 곳을 한꺼번에 보여 주는 창 */
export function ChangesModal({ changes, example, night, weatherOf, onOpen, onClose }: ListProps & { changes: PlaceChange[]; example: boolean }) {
  const { t } = useI18n();
  return (
    <Sheet title={t.alert.changedTitle} badge={example && <ExampleTag />} onClose={onClose}>
      <ul>
        {changes.map(({ key, kind, at }) => {
          const hit = parseFavorite(key);
          return (
            hit && (
              <HitRow
                key={key}
                hit={hit}
                // 예시 알림에는 실제 날씨를 붙이지 않음 (예시와 실제가 섞여 보이지 않게)
                weather={example ? null : weatherOf(hit)}
                night={night}
                note={`${CHANGE_EMOJI[kind]} ${t.alert.changes[kind]} · ${formatObservedAt(at)}`}
                onOpen={() => onOpen(hit)}
              />
            )
          );
        })}
      </ul>
    </Sheet>
  );
}

const TOAST_MS = 12_000;

/** 위쪽에 떠오르는 날씨 변동 알림 */
export function AlertToast({ changes, example, onView, onDone }: { changes: PlaceChange[] | null; example: boolean; onView: () => void; onDone: () => void }) {
  const { t, place } = useI18n();
  useEffect(() => {
    if (!changes) return;
    const timer = window.setTimeout(onDone, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [changes, onDone]);
  const first = changes?.[0];
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(var(--safe-top)+0.75rem)] z-60 m-0! flex justify-center px-3">
      {changes && first && (
        <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-3xl bg-white p-2 pl-4 shadow-2xl ring-1 ring-slate-200 motion-safe:animate-modal-in">
          <span aria-hidden className="text-2xl">
            {CHANGE_EMOJI[first.kind]}
          </span>
          <p className="min-w-0 flex-1 text-sm leading-snug text-slate-700">
            <b className="font-extrabold text-slate-900">
              {favoriteName(first.key, place)}
              {changes.length > 1 && t.alert.more(changes.length - 1)}
            </b>{' '}
            {example && <ExampleTag />}
            <span className="block">{t.alert.changes[first.kind]}</span>
          </p>
          <button
            type="button"
            onClick={onView}
            className="min-h-11 shrink-0 rounded-full bg-sky-600 px-4 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            {t.alert.view}
          </button>
          <button
            type="button"
            onClick={onDone}
            aria-label={t.common.close}
            className="grid size-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
