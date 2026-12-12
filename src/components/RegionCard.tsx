import { Car, Cctv, Droplets, Wind } from 'lucide-react';
import type { DerivedWeather } from '../types/weather';
import type { Region } from '../data/jeju';
import { conditionLabel, precipSummary } from '../lib/weatherLogic';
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
  const tone = TONE_STYLES[weather.tone];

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
        aria-label={`${region.name} 선택 — ${conditionLabel(weather)} ${round1(weather.temp)}도`}
        onClick={onSelect}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{region.name}</h3>
          <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">{region.direction}</p>
        </div>
        <button
          type="button"
          onClick={onOpenCctv}
          aria-label={`${region.name} 실시간 CCTV 확인`}
          title="실시간 CCTV로 하늘 확인"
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
          <p className={cn('mt-1 truncate text-xs font-bold', tone.text)}>{conditionLabel(weather)}</p>
        </div>
      </div>

      <dl className="mt-3 space-y-1 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <dt>
            <Wind aria-hidden className="size-3.5 text-slate-400" />
            <span className="sr-only">풍속</span>
          </dt>
          <dd className="font-semibold tabular-nums">{round1(weather.windSpeed)}m/s</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Droplets aria-hidden className="size-3.5 text-slate-400" />
            <span className="sr-only">강수</span>
          </dt>
          <dd className="truncate font-semibold">{precipSummary(weather)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-1">
        {isCurrent && (
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold text-white">📍 현재 위치</span>
        )}
        {isRecommended && (
          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
            ☀️ 추천 대피소
          </span>
        )}
        {!isCurrent && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
            <Car aria-hidden className="size-3" />약 {minutes}분
          </span>
        )}
      </div>
    </article>
  );
}
