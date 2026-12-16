import type { ReactNode } from 'react';
import { ArrowUp, Car, Cctv, Info, Lightbulb } from 'lucide-react';
import type { DerivedWeather, SpotAssessment } from '../types/weather';
import type { Spot } from '../data/jeju';
import { useI18n } from '../i18n/context';
import { assessText, suitabilityText, conditionLabel, precipSummary, windDirLabel } from '../i18n/labels';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { WeatherIcon } from './WeatherIcon';
import { DirectionsMenu } from './DirectionsMenu';
import { PriceTag, SpotActions, SpotFacts } from './SpotActions';
import { spotInfo } from '../data/spotInfo';
import { dayTarget } from '../lib/booking';
import { PhotoImg } from './PhotoImg';
import { spotPhoto } from '../data/photos';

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
  const { t, place } = useI18n();
  const text = place.spot(spot.id);
  const category = CATEGORY_STYLES[spot.category];
  const CategoryIcon = category.icon;
  const tone = TONE_STYLES[weather.tone];
  const suitability = SUITABILITY_STYLES[assessment.level];
  const target = dayTarget(spot, weather);
  const info = spotInfo(spot.id);
  const seasonal = spot.seasonal && spot.seasonal.months.includes(month) ? (text.seasonal ?? spot.seasonal.text) : null;

  return (
    <article className="flex flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-soft ring-1 ring-slate-100 transition hover:shadow-md">
      <div className="relative h-40">
        <PhotoImg photo={spotPhoto(spot.id, spot.regionId)} className="absolute inset-0 size-full" />
        <span aria-hidden className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-black/35 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold ring-1 backdrop-blur-sm',
              category.chip,
            )}
          >
            <CategoryIcon aria-hidden className="size-3.5" />
            {t.category[spot.category]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-700 backdrop-blur-sm">
            <Car aria-hidden className="size-3.5" />
            {minutes === 0 ? t.spotCard.inRegion : t.common.byCar(minutes)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
      <h3 className="text-lg font-extrabold text-slate-900">{text.name}</h3>
      <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{text.description}</p>
      <SpotFacts target={target} info={info} className="mt-3" />
      <PriceTag target={target} info={info} className="mt-3" />

      <div className={cn('mt-3 flex items-center gap-3 rounded-2xl border px-3 py-2', tone.surface)}>
        <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-extrabold', tone.text)}>{conditionLabel(weather, t)}</p>
          <p className="truncate text-xs text-slate-500">
            {precipSummary(weather, t)} · {t.weather.humidity(Math.round(weather.humidity))}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-4 gap-1.5 text-center">
        <Metric label={t.spotCard.temp} value={`${round1(weather.temp)}°`} />
        <Metric label={t.spotCard.feels} value={`${round1(weather.feelsLike)}°`} />
        <Metric
          label={t.spotCard.wind}
          value={`${round1(weather.windSpeed)}`}
          unit="m/s"
          sub={
            <span className="inline-flex items-center gap-0.5">
              <ArrowUp
                aria-hidden
                className="size-3 text-slate-400"
                style={{ transform: `rotate(${(weather.windDir + 180) % 360}deg)` }}
              />
              {windDirLabel(weather.windDir, t)}
            </span>
          }
        />
        <Metric label={t.spotCard.pop} value={weather.pop != null ? `${weather.pop}` : '—'} unit={weather.pop != null ? '%' : ''} />
      </dl>

      <div className={cn('mt-3 rounded-2xl px-3 py-2 ring-1', suitability.badge)}>
        <p className="text-sm font-extrabold">
          {SUITABILITY_EMOJI[assessment.level]} {suitabilityText(assessment, t)}
        </p>
        <p className="mt-0.5 text-xs opacity-85">{assessText(assessment, t)}</p>
      </div>

      {(seasonal || text.tip || weather.approximate) && (
        <div className="mt-3 space-y-1.5 text-xs">
          {seasonal && <p className="font-bold text-rose-600">{seasonal}</p>}
          {text.tip && (
            <p className="flex items-start gap-1.5 text-slate-500">
              <Lightbulb aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
              {text.tip}
            </p>
          )}
          {weather.approximate && (
            <p className="flex items-start gap-1.5 text-slate-400">
              <Info aria-hidden className="mt-px size-3.5 shrink-0" />
              {t.spotCard.approximate}
            </p>
          )}
        </div>
      )}

      <div className="mt-auto pt-4">
        <SpotActions
          target={target}
          extra={
            <>
              <button
                type="button"
                onClick={onOpenCctv}
                aria-label={t.spotCard.cctv}
                title={t.spotCard.cctv}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Cctv aria-hidden className="size-3.5" />
                CCTV
              </button>
              <DirectionsMenu name={spot.name} position={spot.position} compact />
            </>
          }
        />
      </div>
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
    <div className="rounded-xl bg-slate-50 px-1 py-1.5">
      <dt className="truncate text-[11px] font-semibold text-slate-500" title={label}>
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-px text-[10px] font-bold text-slate-500">{unit}</span>}
      </dd>
      {sub && <dd className="mt-0.5 text-[10px] font-semibold text-slate-500">{sub}</dd>}
    </div>
  );
}
