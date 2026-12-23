import { Droplets, Umbrella, Wind } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { precipSummary } from '../i18n/labels';

const CHIP = 'inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold leading-none text-slate-700';

/** 바람 · 강수 · 강수확률을 작은 뱃지로 */
export function WeatherChips({ weather, className }: { weather: DerivedWeather; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn('flex flex-wrap gap-1', className)}>
      <span className={CHIP}>
        <Wind aria-hidden className="size-3.5 shrink-0 text-sky-600" />
        {t.weather.wind(round1(weather.windSpeed))}
      </span>
      {weather.precipType !== 'none' && (
        <span className={cn(CHIP, 'bg-blue-50 text-blue-800')}>
          <Droplets aria-hidden className="size-3.5 shrink-0" />
          {precipSummary(weather, t)}
        </span>
      )}
      {weather.pop != null && (
        <span className={CHIP}>
          <Umbrella aria-hidden className="size-3.5 shrink-0 text-sky-600" />
          {t.spotCard.pop} {weather.pop}%
        </span>
      )}
    </span>
  );
}
