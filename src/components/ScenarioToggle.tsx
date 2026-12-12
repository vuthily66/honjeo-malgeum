import { FlaskConical, Radio, type LucideIcon } from 'lucide-react';
import type { DataMode } from '../types/weather';
import { useApiStatus } from '../services/apiStatus';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';

const OPTIONS: ReadonlyArray<{ mode: DataMode; icon: LucideIcon }> = [
  { mode: 'live', icon: Radio },
  { mode: 'scenarioA', icon: FlaskConical },
  { mode: 'scenarioB', icon: FlaskConical },
];

interface ScenarioToggleProps {
  mode: DataMode;
  onChange: (mode: DataMode) => void;
}

/** 실제 API 연결 전에도 바로 테스트할 수 있는 데이터 모드 전환 버튼 */
export function ScenarioToggle({ mode, onChange }: ScenarioToggleProps) {
  const { t } = useI18n();
  const { kma } = useApiStatus();
  const text =(option: DataMode) =>
    option === 'live'
      ? { title: t.header.live, caption: t.header.liveCaption }
      : option === 'scenarioA'
        ? { title: t.header.scenario('A'), caption: t.scenario.A.tagline }
        : { title: t.header.scenario('B'), caption: t.scenario.B.tagline };
  return (
    <div
      role="group"
      aria-label={t.header.modeGroup}
      className="scrollbar-none flex shrink-0 gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 ring-1 ring-slate-200/70"
    >
      {OPTIONS.map(({ mode: optionMode, icon: Icon }) => {
        const { title, caption } = text(optionMode);
        const active = mode === optionMode;
        const disabled = optionMode === 'live' && !kma;
        return (
          <button
            key={optionMode}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            title={disabled ? t.header.liveDisabled : caption}
            onClick={() => onChange(optionMode)}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
              active
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-500 hover:bg-white/70 hover:text-slate-800',
              disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent hover:text-slate-500',
            )}
          >
            <Icon
              aria-hidden
              className={cn(
                'size-4 shrink-0',
                active ? (optionMode === 'live' ? 'text-emerald-600' : 'text-sky-600') : 'text-slate-400',
              )}
            />
            <span className="leading-tight">
              <span className="block text-xs font-extrabold">{title}</span>
              <span className="block whitespace-nowrap text-[11px] font-medium opacity-80">{caption}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
