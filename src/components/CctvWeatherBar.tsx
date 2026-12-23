import type { ReactNode } from 'react';
import { ArrowUp, LoaderCircle, Umbrella, Wind } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import { STRONG_WIND_MS, isNightAt } from '../lib/weatherLogic';
import { CALM_WIND_MS } from '../lib/recommend';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { precipSummary, skyLabel, windDirLabel } from '../i18n/labels';
import { WeatherIcon } from './WeatherIcon';

interface CctvWeatherBarProps {
  weather: DerivedWeather | null;
  loading: boolean;
  /** 수치를 잰 곳 이름 */
  basis: string;
  now: Date;
  /** 전체 화면에서는 글자를 키웁니다 */
  large?: boolean;
  className?: string;
}

/** CCTV 영상 위에 겹치는 날씨 띠: 날씨 아이콘·기온(체감) | 바람 | 강수. 영상 위라서 낮·밤 화면 모두 같은 색을 씁니다 */
export function CctvWeatherBar({ weather, loading, basis, now, large = false, className }: CctvWeatherBarProps) {
  const { t } = useI18n();
  const box = cn('rounded-xl text-[#ffffff]', className);

  if (!weather) {
    return (
      <p role="status" className={cn(box, 'flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold')}>
        {loading && <LoaderCircle aria-hidden className="size-4 shrink-0 motion-safe:animate-spin" />}
        {loading ? t.status.loadingTitle : t.data.none}
      </p>
    );
  }

  const night = isNightAt(now);
  const wet = weather.precipType !== 'none';
  const strong = weather.windSpeed >= STRONG_WIND_MS;
  const windWord = strong ? t.weather.strongWind : t.rec.tags[weather.windSpeed < CALM_WIND_MS ? 'calm' : 'breezy'];
  const iconColor = wet ? 'text-[#93c5fd]' : weather.condition === 'clear' && !night ? 'text-[#fcd34d]' : 'text-[#e2e8f0]';
  const smallIcon = large ? 'size-6' : 'size-4';

  return (
    <div role="group" aria-label={t.cctv.weatherFor(basis)} className={cn(box, 'grid grid-cols-[auto_auto_auto] divide-x divide-[#ffffff]/20 py-1.5')}>
      <Cell
        large={large}
        icon={<WeatherIcon weather={weather} night={night} colored={false} className={cn('shrink-0', large ? 'size-9' : 'size-5 sm:size-6', iconColor)} />}
        value={`${round1(weather.temp)}°C`}
        sub={
          <>
            <span className="whitespace-nowrap">{t.spotCard.feels}</span> {round1(weather.feelsLike)}°
          </>
        }
      />
      <Cell
        large={large}
        icon={<Wind aria-hidden className={cn('shrink-0', smallIcon, strong ? 'text-[#fdba74]' : 'text-[#e2e8f0]')} />}
        value={
          <span className="whitespace-nowrap">
            {round1(weather.windSpeed)}m/s
            {/* 바람이 불어 가는 쪽을 가리킴 (풍향은 불어오는 쪽) */}
            <ArrowUp aria-hidden className={cn('ml-0.5 inline align-[-0.125em]', smallIcon)} style={{ rotate: `${weather.windDir + 180}deg` }} />
            <span className="sr-only"> {windDirLabel(weather.windDir, t)}</span>
          </span>
        }
        sub={windWord}
        accent={strong ? 'text-[#fdba74]' : undefined}
      />
      <Cell
        large={large}
        icon={<Umbrella aria-hidden className={cn('hidden shrink-0 sm:block', smallIcon, wet ? 'text-[#93c5fd]' : 'text-[#e2e8f0]')} />}
        value={precipSummary(weather, t)}
        sub={skyLabel(weather.sky, t)}
        accent={wet ? 'text-[#93c5fd]' : undefined}
      />
    </div>
  );
}

function Cell({ icon, value, sub, accent, large }: { icon: ReactNode; value: ReactNode; sub: ReactNode; accent?: string; large: boolean }) {
  return (
    <div className="flex min-w-0 items-center justify-center gap-1 px-1.5 sm:gap-1.5">
      {icon}
      <p className="min-w-0 leading-tight">
        <span className={cn('block font-extrabold tabular-nums', large ? 'text-xl' : 'text-sm', accent)}>{value}</span>
        <span className={cn('block font-semibold text-[#e2e8f0]', large ? 'text-base' : 'text-2xs')}>{sub}</span>
      </p>
    </div>
  );
}
