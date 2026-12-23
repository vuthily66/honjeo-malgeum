import { Moon, Sun, X } from 'lucide-react';
import type { TripMode } from '../hooks/useTripMode';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';

/** 헤더의 [☀️ 낮 여행 | 🌙 밤 여행] 전환 */
export function TripModeToggle({ mode, onChange, className }: { mode: TripMode; onChange: (mode: TripMode) => void; className?: string }) {
  const { t } = useI18n();
  const options: ReadonlyArray<{ id: TripMode; label: string; icon: typeof Sun }> = [
    { id: 'day', label: t.night.day, icon: Sun },
    { id: 'night', label: t.night.night, icon: Moon },
  ];
  return (
    <div role="group" aria-label={t.night.toggleAria} className={cn('flex shrink-0 rounded-full bg-white p-0.5 shadow-xs ring-1 ring-slate-200', className)}>
      {options.map(({ id, label, icon: Icon }) => {
        const active = id === mode;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            title={label}
            onClick={() => onChange(id)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
              active
                ? id === 'day'
                  ? 'bg-[#fbbf24] text-[#451a03] shadow-sm'
                  : 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <Icon aria-hidden className={cn('size-3.5', active && id === 'night' && 'fill-white/30')} strokeWidth={2.5} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** 저녁(18~05시)에 밤 여행 모드를 권하는 띠 */
export function NightSuggestion({ onAccept, onDismiss }: { onAccept: () => void; onDismiss: () => void }) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-soft motion-safe:animate-fade-in"
      style={{ background: 'linear-gradient(90deg, #1e1b4b, #0f172a 60%, #312e81)' }}
    >
      <Moon aria-hidden className="size-5 shrink-0 fill-[#fde68a] text-[#fde68a]" />
      {/* 버튼 글자가 긴 언어는 휴대폰에서 버튼이 다음 줄로 내려감 */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
        <p className="flex-1 basis-28 font-semibold">{t.night.suggest}</p>
        <button
          type="button"
          onClick={onAccept}
          className="shrink-0 rounded-full bg-[#fcd34d] px-3 py-1.5 text-xs font-extrabold text-[#1e1b4b] transition hover:bg-[#fde68a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]"
        >
          {t.night.suggestOn}
        </button>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t.night.suggestLater}
        title={t.night.suggestLater}
        className="grid size-7 shrink-0 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
