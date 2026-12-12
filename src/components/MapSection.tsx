import { ArrowDown, Cctv } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { TONE_ORDER, TONE_STYLES } from '../lib/styles';
import { formatObservedAt, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { JejuMap, type MapRoute } from './JejuMap';
import { WeatherIcon } from './WeatherIcon';

interface MapSectionProps {
  snapshot: WeatherSnapshot;
  selectedId: RegionId;
  currentId: RegionId;
  recommendedId: RegionId | null;
  route: MapRoute | null;
  night: boolean;
  onSelect: (id: RegionId) => void;
  onShowDetail: () => void;
}

export function MapSection({
  snapshot,
  selectedId,
  currentId,
  recommendedId,
  route,
  night,
  onSelect,
  onShowDetail,
}: MapSectionProps) {
  const { t, place } = useI18n();
  const selectedWeather = snapshot.regions[selectedId];

  return (
    <section
      aria-labelledby="map-title"
      className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-4 shadow-soft sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="map-title" className="text-lg font-extrabold text-slate-900">
            {t.map.title}
          </h2>
          <p className="text-sm text-slate-500">{t.map.hint}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          {t.common.observedAt(formatObservedAt(snapshot.observedAt))}
        </span>
      </header>

      <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-sky-100">
        <JejuMap
          regions={snapshot.regions}
          selectedId={selectedId}
          currentId={currentId}
          recommendedId={recommendedId}
          route={route}
          night={night}
          onSelect={onSelect}
        />
      </div>

      <MapLegend />

      <div
        className={cn(
          'mt-4 flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center',
          TONE_STYLES[selectedWeather.tone].surface,
        )}
      >
        <SelectedSummary name={place.regionName(selectedId)} weather={selectedWeather} night={night} />
        <button
          type="button"
          onClick={onShowDetail}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.map.showDetail}
          <ArrowDown aria-hidden className="size-4" />
        </button>
      </div>
    </section>
  );
}

function SelectedSummary({ name, weather, night }: { name: string; weather: DerivedWeather; night: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-500">{t.map.selected}</p>
        <p className="font-extrabold text-slate-900">
          {name}{' '}
          <span className={cn('font-bold', TONE_STYLES[weather.tone].text)}>
            {conditionLabel(weather, t)} {round1(weather.temp)}°C · {t.weather.wind(round1(weather.windSpeed))}
          </span>
        </p>
      </div>
    </div>
  );
}

export function MapLegend() {
  const { t } = useI18n();
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {TONE_ORDER.map((tone) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-3 rounded-sm ring-1', TONE_STYLES[tone].swatch)} />
          {t.weather.tone[tone]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg aria-hidden width="28" height="8" viewBox="0 0 28 8">
          <line x1="2" y1="4" x2="26" y2="4" stroke="#0284c7" strokeWidth="3" strokeDasharray="6 3" strokeLinecap="round" />
        </svg>
        {t.map.legendRoute}
      </li>
      <li className="flex items-center gap-1.5">
        <Cctv aria-hidden className="size-3.5 text-rose-500" />
        {t.map.legendCctv}
      </li>
    </ul>
  );
}
