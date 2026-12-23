import { useEffect } from 'react';
import { CloudOff, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import { useI18n } from '../i18n/context';

/**
 * 기상청 날씨를 한 번도 받지 못했을 때 날씨 자리에 보여 주는 안내 (예시 날씨는 보여 주지 않습니다)
 */
export function WeatherUnavailablePanel({ reason, onRetry, retrying }: { reason: string; onRetry: () => void; retrying: boolean }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="grid place-items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-soft">
      <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
        <CloudOff aria-hidden className="size-7" />
      </span>
      <p className="mt-4 text-lg font-extrabold text-slate-900">{t.status.unavailableTitle}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">{t.status.unavailableHint}</p>
      <p className="mt-3 max-w-sm text-xs text-slate-500">{t.status.reason(reason)}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-60"
      >
        <RefreshCw aria-hidden className={retrying ? 'size-4 animate-spin' : 'size-4'} />
        {t.common.retry}
      </button>
    </div>
  );
}

/** 이전에 받은 날씨는 있지만 최신 날씨를 다시 불러오지 못했을 때의 안내 */
export function NoticeBanner({ reason, onRetry }: { reason: string; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900 sm:flex-row sm:items-center"
    >
      <TriangleAlert aria-hidden className="size-5 shrink-0 text-orange-500" />
      <p className="flex-1">
        <b className="font-bold">{t.status.fallbackTitle}</b>{' '}
        <span className="text-orange-800/90">{t.status.reason(reason)}</span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-3 py-1.5 text-xs font-bold text-orange-700 ring-1 ring-orange-200 transition hover:bg-orange-100 sm:self-auto"
      >
        <RefreshCw aria-hidden className="size-3.5" />
        {t.common.retry}
      </button>
    </div>
  );
}

/** 첫 실시간 로딩 */
export function LoadingPanel() {
  const { t } = useI18n();
  return (
    <div className="grid place-items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-soft">
      <LoaderCircle aria-hidden className="size-9 animate-spin text-sky-500" />
      <p className="mt-4 text-base font-bold text-slate-800">{t.status.loadingTitle}</p>
      <p className="mt-1 text-sm text-slate-500">{t.status.loadingHint}</p>
    </div>
  );
}

/** 잠깐 떠올랐다 사라지는 알림 */
export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDone, 4500);
    return () => window.clearTimeout(timer);
  }, [message, onDone]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 m-0! bottom-[calc(var(--nav-h)+var(--safe-bottom)+0.75rem)] z-60 flex justify-center px-4 md:bottom-6">
      {message && (
        <div className="max-w-full rounded-2xl bg-slate-900/95 px-4 py-2.5 text-sm font-semibold text-white shadow-xl motion-safe:animate-modal-in">
          {message}
        </div>
      )}
    </div>
  );
}
