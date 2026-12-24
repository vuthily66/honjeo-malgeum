import { Moon, Sun } from 'lucide-react';
import type { TripMode } from '../hooks/useTripMode';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';

/** 헤더의 [☀️ 낮 여행 | 🌙 밤 여행] 전환 */
export function TripModeToggle({ mode, onChange, className, compact = false }: { mode: TripMode; onChange: (mode: TripMode) => void; className?: string; /** 좁은 화면에서는 그림만 */ compact?: boolean }) {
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
            aria-label={label}
            onClick={() => onChange(id)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1 min-h-8 text-xs font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
              active
                ? id === 'day'
                  ? 'bg-[#fbbf24] text-[#451a03] shadow-sm'
                  : 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <Icon aria-hidden className={cn('size-3.5', active && id === 'night' && 'fill-white/30')} strokeWidth={2.5} />
            <span className={cn(compact && 'max-sm:hidden')}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
