import { Car, Cctv, Droplets, Wind } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import type { Region } from '../data/jeju';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipSummary } from '../i18n/labels';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { WeatherIcon } from './WeatherIcon';

interface RegionCardProps {
  region: Region;
  weather: DerivedWeather;
  selected: boolean;
  isCurrent: boolean;
  isRecommended: boolean;
  /** 현재 위치 권역에서 자동차 이동 시간(분) */
  minutes: number;
  night: boolean;
  onSelect: () => void;
  onOpenCctv: () => void;
}

export function RegionCard({
  region,
  weather,
  selected,
  isCurrent,
  isRecommended,
  minutes,
  night,
  onSelect,
  onOpenCctv,
}: RegionCardProps) {
  const { t, place } = useI18n();
  const tone = TONE_STYLES[weather.tone];
  const text = place.region(region.id);
  const name = text.name;

  return (
    <article
      className={cn(
        'relative flex flex-col rounded-2xl border p-3 transition duration-200 sm:p-4',
        tone.surface,
        selected ? 'shadow-lg ring-2 ring-slate-900 ring-offset-2' : 'shadow-xs hover:-translate-y-0.5 hover:shadow-md',
      )}
    >
      {/* 카드 전체를 덮는 선택 버튼 (CCTV 버튼은 위에 겹쳐 따로 누를 수 있음) */}
      <button
        type="button"
        aria-pressed={selected}
        aria-label={t.regionCard.select({ name, cond: conditionLabel(weather, t), temp: round1(weather.temp) })}
        onClick={onSelect}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{name}</h3>
          <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">{text.direction}</p>
        </div>
        <button
          type="button"
          onClick={onOpenCctv}
          aria-label={t.regionCard.cctvAria(name)}
          title={t.regionCard.cctvTitle}
          className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full bg-white/90 text-rose-500 shadow-xs ring-1 ring-slate-200 transition hover:bg-white hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <Cctv aria-hidden className="size-4" />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <WeatherIcon weather={weather} night={night} className="size-9 shrink-0 sm:size-10" />
        <div className="min-w-0">
          <p className="text-2xl font-extrabold leading-none tabular-nums text-slate-900 sm:text-3xl">
            {round1(weather.temp)}°
          </p>
          <p className={cn('mt-1 text-xs font-bold leading-tight', tone.text)}>{conditionLabel(weather, t)}</p>
        </div>
      </div>

      <dl className="mt-3 space-y-1 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <dt>
            <Wind aria-hidden className="size-3.5 text-slate-400" />
            <span className="sr-only">{t.regionCard.windSr}</span>
          </dt>
          <dd className="font-semibold tabular-nums">{round1(weather.windSpeed)}m/s</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Droplets aria-hidden className="size-3.5 text-slate-400" />
            <span className="sr-only">{t.regionCard.precipSr}</span>
          </dt>
          <dd className="truncate font-semibold">{precipSummary(weather, t)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-1">
        {isCurrent && (
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold text-white">{t.regionCard.currentBadge}</span>
        )}
        {isRecommended && (
          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
            {t.regionCard.recommendedBadge}
          </span>
        )}
        {!isCurrent && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
            <Car aria-hidden className="size-3" />
            {t.common.aboutMinutes(minutes)}
          </span>
        )}
      </div>
    </article>
  );
}
