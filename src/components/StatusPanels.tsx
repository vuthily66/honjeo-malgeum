import { useEffect } from 'react';
import { LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import { useI18n } from '../i18n/context';

/** 실시간 → 시뮬레이션 폴백 안내 */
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
    <div className="grid place-items-center rounded-3xl border border-slate-200 bg-white px-6 py-24 text-center shadow-soft">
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
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 m-0! bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom)+0.75rem)] z-60 flex justify-center px-4 md:bottom-6">
      {message && (
        <div className="max-w-full rounded-2xl bg-slate-900/95 px-4 py-2.5 text-sm font-semibold text-white shadow-xl motion-safe:animate-modal-in">
          {message}
        </div>
      )}
    </div>
  );
}
