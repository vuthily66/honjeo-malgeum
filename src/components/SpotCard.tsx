import type { ReactNode } from 'react';
import { ArrowUp, Car, Info, Lightbulb } from 'lucide-react';
import type { DerivedWeather, SpotAssessment } from '../types/weather';
import type { Spot } from '../data/jeju';
import { conditionLabel, precipSummary } from '../lib/weatherLogic';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { round1, windDirLabel } from '../lib/format';
import { cn } from '../lib/cn';
import { WeatherIcon } from './WeatherIcon';
import { DirectionsMenu } from './DirectionsMenu';

interface SpotCardProps {
  spot: Spot;
  weather: DerivedWeather;
  assessment: SpotAssessment;
  /** 현재 위치 권역에서 자동차 이동 시간(분), 같은 권역이면 0 */
  minutes: number;
  month: number;
  night: boolean;
  onOpenCctv: () => void;
}

export function SpotCard({ spot, weather, assessment, minutes, month, night, onOpenCctv }: SpotCardProps) {
  const category = CATEGORY_STYLES[spot.category];
  const CategoryIcon = category.icon;
  const tone = TONE_STYLES[weather.tone];
  const suitability = SUITABILITY_STYLES[assessment.level];
  const seasonal = spot.seasonal && spot.seasonal.months.includes(month) ? spot.seasonal.text : null;

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ring-1',
            category.chip,
          )}
        >
          <CategoryIcon aria-hidden className="size-3.5" />
          {spot.category}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Car aria-hidden className="size-3.5" />
          {minutes === 0 ? '지금 계신 권역' : `차로 약 ${minutes}분`}
        </span>
      </div>

      <h3 className="mt-2 text-lg font-extrabold text-slate-900">{spot.name}</h3>
      <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{spot.description}</p>

      <div className={cn('mt-3 flex items-center gap-3 rounded-xl border px-3 py-2', tone.surface)}>
        <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-extrabold', tone.text)}>{conditionLabel(weather)}</p>
          <p className="truncate text-xs text-slate-500">
            {precipSummary(weather)} · 습도 {Math.round(weather.humidity)}%
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-4 gap-1.5 text-center">
        <Metric label="기온" value={`${round1(weather.temp)}°`} />
        <Metric label="체감" value={`${round1(weather.feelsLike)}°`} />
        <Metric
          label="풍속"
          value={`${round1(weather.windSpeed)}`}
          unit="m/s"
          sub={
            <span className="inline-flex items-center gap-0.5">
              <ArrowUp
                aria-hidden
                className="size-3 text-slate-400"
                style={{ transform: `rotate(${(weather.windDir + 180) % 360}deg)` }}
              />
              {windDirLabel(weather.windDir)}
            </span>
          }
        />
        <Metric label="강수확률" value={weather.pop != null ? `${weather.pop}` : '—'} unit={weather.pop != null ? '%' : ''} />
      </dl>

      <div className={cn('mt-3 rounded-xl px-3 py-2 ring-1', suitability.badge)}>
        <p className="text-sm font-extrabold">
          {SUITABILITY_EMOJI[assessment.level]} {suitability.label}
        </p>
        <p className="mt-0.5 text-xs opacity-85">{assessment.reason}</p>
      </div>

      {(seasonal || spot.tip || weather.approximate) && (
        <div className="mt-3 space-y-1.5 text-xs">
          {seasonal && <p className="font-bold text-rose-600">{seasonal}</p>}
          {spot.tip && (
            <p className="flex items-start gap-1.5 text-slate-500">
              <Lightbulb aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
              {spot.tip}
            </p>
          )}
          {weather.approximate && (
            <p className="flex items-start gap-1.5 text-slate-400">
              <Info aria-hidden className="mt-px size-3.5 shrink-0" />
              관광지 격자 조회에 실패해 권역 대표 관측값을 보여드려요
            </p>
          )}
        </div>
      )}

      <div className="mt-auto flex gap-2 pt-4">
        <button
          type="button"
          onClick={onOpenCctv}
          className="inline-flex flex-[1.4] items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          📹 실시간 CCTV 확인
        </button>
        <DirectionsMenu name={spot.name} position={spot.position} className="flex-1" />
      </div>
    </article>
  );
}

interface MetricProps {
  label: string;
  value: string;
  unit?: string;
  sub?: ReactNode;
}

function Metric({ label, value, unit, sub }: MetricProps) {
  return (
    <div className="rounded-lg bg-slate-50 px-1 py-1.5">
      <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-px text-[10px] font-bold text-slate-500">{unit}</span>}
      </dd>
      {sub && <dd className="mt-0.5 text-[10px] font-semibold text-slate-500">{sub}</dd>}
    </div>
  );
}
