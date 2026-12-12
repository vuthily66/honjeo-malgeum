import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, Cctv, Check, ChevronDown, FlaskConical, LoaderCircle, LocateFixed, Minimize2 } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { locateRegion } from '../data/jejuGeo';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { TONE_ORDER, TONE_STYLES } from '../lib/styles';
import { formatObservedAt, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import type { SunnyRoute } from '../lib/userLocation';
import { LOCATION_SOURCES, type LocationSource, type UserLocation } from '../hooks/useUserLocation';
import { JejuMap, type MapRoute } from './JejuMap';
import { DirectionsMenu } from './DirectionsMenu';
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
  userLocation: UserLocation | null;
  locationSource: LocationSource | null;
  locating: boolean;
  sunnyRoute: SunnyRoute | null;
  /** 위치를 새로 확인 (지도 ⌖ 버튼·GPS 테스트 메뉴) */
  onLocate: (source?: LocationSource) => Promise<UserLocation>;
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
  userLocation,
  locationSource,
  locating,
  sunnyRoute,
  onLocate,
}: MapSectionProps) {
  const { t, place } = useI18n();
  const selectedWeather = snapshot.regions[selectedId];
  const [zoomed, setZoomed] = useState(false);

  /** ⌖ 최신 GPS로 다시 찾고, 그 권역을 골라 내 위치를 가운데로 확대 */
  const recenter = async () => {
    await onLocate('gps');
    setZoomed(true);
  };

  /** 테스트 위치는 점이 옮겨 가는 모습과 경로가 다 보이도록 전체 지도로 */
  const pickSource = async (source: LocationSource) => {
    setZoomed(false);
    await onLocate(source);
  };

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

      {/* 지도 위 조작 버튼은 잘리지 않게 지도(overflow-hidden) 바깥 틀에 얹습니다 */}
      <div className="relative mt-4">
        <div className="overflow-hidden rounded-2xl ring-1 ring-sky-100">
          <JejuMap
            regions={snapshot.regions}
            selectedId={selectedId}
            currentId={currentId}
            recommendedId={recommendedId}
            route={route}
            night={night}
            onSelect={onSelect}
            userLocation={userLocation}
            sunnyRoute={sunnyRoute}
            zoomed={zoomed && userLocation !== null}
          />
        </div>

        <GpsTestMenu source={locationSource} onPick={pickSource} className="absolute left-2 top-2 z-50 sm:left-3 sm:top-3" />

        <div className="absolute bottom-2 right-2 z-50 flex flex-col gap-2 sm:bottom-3 sm:right-3">
          {zoomed && userLocation && (
            <MapButton label={t.map.zoomOut} onClick={() => setZoomed(false)}>
              <Minimize2 aria-hidden className="size-5" />
            </MapButton>
          )}
          <MapButton
            label={t.map.recenter}
            onClick={recenter}
            busy={locating}
            active={userLocation?.source === 'gps' && !userLocation.fallback}
          >
            {locating ? (
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
            ) : (
              <LocateFixed aria-hidden className="size-5" />
            )}
          </MapButton>
        </div>
      </div>

      <MyLocationPanel location={userLocation} sunnyRoute={sunnyRoute} locating={locating} onLocate={recenter} />

      <MapLegend showMe={userLocation !== null} />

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

/* ───────── 지도 모서리 둥근 버튼 ───────── */

function MapButton({
  label,
  onClick,
  busy = false,
  active = false,
  children,
}: {
  label: string;
  onClick: () => void;
  busy?: boolean;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={label}
      title={label}
      aria-busy={busy}
      className={cn(
        'grid size-10 place-items-center rounded-full bg-white shadow-md ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-80',
        active ? 'text-[#2563EB]' : 'text-slate-700',
      )}
    >
      {children}
    </button>
  );
}

/* ───────── GPS 테스트 위치 메뉴 ───────── */

function GpsTestMenu({
  source,
  onPick,
  className,
}: {
  source: LocationSource | null;
  onPick: (source: LocationSource) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  // 바깥을 누르거나 ESC를 누르면 닫기
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={className}>
      {/* 겉모양은 작게, 누르는 영역(before)은 44px 이상으로 */}
      <button
        type="button"
        data-tap="off"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex items-center gap-1 rounded-full bg-white/95 py-1 pl-2 pr-1.5 text-[11px] font-bold text-slate-700 shadow-md ring-1 ring-slate-200 transition before:absolute before:-inset-2 before:content-[''] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        <FlaskConical aria-hidden className="size-3.5 text-violet-600" />
        {t.map.gpsTest}
        <ChevronDown aria-hidden className={cn('size-3.5 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={t.map.gpsTest}
          className="mt-1.5 w-max min-w-44 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200 motion-safe:animate-fade-in"
        >
          {LOCATION_SOURCES.map((item) => (
            <li key={item} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={source === item}
                onClick={() => {
                  setOpen(false);
                  onPick(item);
                }}
                className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-semibold text-slate-700 hover:bg-sky-50 focus-visible:bg-sky-50 focus-visible:outline-none"
              >
                <Check aria-hidden className={cn('size-4 shrink-0 text-[#2563EB]', source !== item && 'invisible')} />
                {item === 'gps' ? '📍 ' : '🧪 '}
                {t.map.gpsSources[item]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ───────── 지도 아래: 내 위치 → 가장 가까운 맑은 곳 ───────── */

function MyLocationPanel({
  location,
  sunnyRoute,
  locating,
  onLocate,
}: {
  location: UserLocation | null;
  sunnyRoute: SunnyRoute | null;
  locating: boolean;
  onLocate: () => void;
}) {
  const { t, place } = useI18n();

  if (!location) {
    return (
      <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-blue-50 px-4 py-3 ring-1 ring-blue-100 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-slate-600">{t.map.idle}</p>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-busy={locating}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-70"
        >
          {locating && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {locating ? t.dashboard.locating : t.map.showMe}
        </button>
      </div>
    );
  }

  const region = locateRegion(location.position);
  const label = location.fallback ? t.map.meDefault : location.source === 'gps' ? t.map.me : t.map.meTest;

  return (
    <div className="mt-3 rounded-2xl bg-blue-50 px-4 py-3 ring-1 ring-blue-100" aria-live="polite">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[#2563EB] ring-2 ring-blue-200" />
        <span className="font-extrabold text-[#2563EB]">{label}</span>
        {region && <span className="font-semibold text-slate-700">{place.regionName(region)}</span>}
        {location.accuracy !== null && (
          <span className="text-xs text-slate-500">{t.map.accuracy(Math.round(location.accuracy))}</span>
        )}
      </p>
      {location.fallback && <p className="mt-1 text-xs text-amber-700">{t.dashboard.gpsFallback[location.fallback]}</p>}

      <div className="mt-2 flex flex-col gap-2 border-t border-blue-100 pt-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-500">{t.map.nearestTitle}</p>
          <p className="font-extrabold text-slate-900">
            {sunnyRoute
              ? t.map.nearestLine({
                  spot: place.spotName(sunnyRoute.spot.id),
                  km: round1(sunnyRoute.km),
                  minutes: sunnyRoute.minutes,
                })
              : t.map.noSunny}
          </p>
        </div>
        {sunnyRoute && (
          <DirectionsMenu name={place.spotName(sunnyRoute.spot.id)} position={sunnyRoute.spot.position} />
        )}
      </div>
    </div>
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

export function MapLegend({ showMe = false }: { showMe?: boolean }) {
  const { t } = useI18n();
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {TONE_ORDER.map((tone) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-3 rounded-sm ring-1', TONE_STYLES[tone].swatch)} />
          {t.weather.tone[tone]}
        </li>
      ))}
      {showMe ? (
        <>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-full border-2 border-white bg-[#2563EB] ring-1 ring-blue-300" />
            {t.map.legendMe}
          </li>
          <li className="flex items-center gap-1.5">
            <svg aria-hidden width="28" height="8" viewBox="0 0 28 8">
              <line x1="2" y1="4" x2="26" y2="4" stroke="#2563EB" strokeWidth="3" strokeDasharray="5 4" strokeLinecap="round" />
            </svg>
            {t.map.legendMyRoute}
          </li>
        </>
      ) : (
        <li className="flex items-center gap-1.5">
          <svg aria-hidden width="28" height="8" viewBox="0 0 28 8">
            <line x1="2" y1="4" x2="26" y2="4" stroke="#0284c7" strokeWidth="3" strokeDasharray="6 3" strokeLinecap="round" />
          </svg>
          {t.map.legendRoute}
        </li>
      )}
      <li className="flex items-center gap-1.5">
        <Cctv aria-hidden className="size-3.5 text-rose-500" />
        {t.map.legendCctv}
      </li>
    </ul>
  );
}
