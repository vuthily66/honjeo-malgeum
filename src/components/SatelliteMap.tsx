import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Car, Minus, PartyPopper, Plus, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { REGIONS, type LatLng } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import { NIGHT_SPOTS } from '../data/nightSpots';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipSummary } from '../i18n/labels';
import { cn } from '../lib/cn';
import { round1 } from '../lib/format';
import type { KakaoMap, KakaoOverlay, KakaoShape } from '../lib/kakaoMap';
import { NIGHT_CATEGORY_LIGHT } from '../lib/nightColors';
import { MAP_TONE_COLORS } from '../lib/styles';
import type { JejuMapProps } from './JejuMap';
import { WeatherIcon } from './WeatherIcon';

/** 권역 표를 놓는 자리 (작은 화면에서 서로 겹치지 않게 벌린 좌표) */
const REGION_ANCHORS: Record<RegionId, LatLng> = {
  'jeju-city': [33.495, 126.53],
  'aewol-hallim': [33.425, 126.31],
  hallasan: [33.375, 126.545],
  'seongsan-gujwa': [33.485, 126.82],
  'pyoseon-namwon': [33.325, 126.765],
  'seogwipo-jungmun': [33.265, 126.43],
};

/** 섬 전체가 보이는 범위 (남서 · 북동) */
const ISLAND: readonly [LatLng, LatLng] = [
  [33.2, 126.16],
  [33.56, 126.95],
];
/** 내 위치로 확대했을 때의 지도 단계 (작을수록 가까움) */
const NEAR_LEVEL = 6;

const maps = () => window.kakao!.maps;
const at = ([lat, lng]: LatLng) => new (maps().LatLng)(lat, lng);

/** 카카오맵 스카이뷰(위성 사진 + 도로·지명) 위에 권역 날씨, 내 위치, 행사를 얹은 지도 */
export function SatelliteMap({
  regions,
  selectedId,
  currentId,
  recommendedId,
  route,
  night,
  onSelect,
  userLocation = null,
  sunnyRoute = null,
  zoomed = false,
  nightTrip = false,
  festivals = [],
  selectedFestivalId = null,
  onFestivalSelect,
}: JejuMapProps) {
  const { t, place, lang } = useI18n();
  const boxRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<KakaoMap | null>(null);
  const me = userLocation?.position ?? null;
  const focus = zoomed ? me : null;
  const focusRef = useRef<LatLng | null>(focus);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const created = new (maps().Map)(box, { center: at([33.38, 126.55]), level: 11, scrollwheel: false });
    created.setMapTypeId(maps().MapTypeId.HYBRID);
    setMap(created);
    return () => {
      setMap(null);
      box.replaceChildren();
    };
  }, []);

  // 다른 탭에 숨겨져 있다가 보이거나 크기가 바뀌면 지도를 다시 맞춤
  useEffect(() => {
    const box = boxRef.current;
    if (!map || !box) return;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === 0) return;
      map.relayout();
      showArea(map, focusRef.current);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [map]);

  // 확대·전체 보기. 확대한 동안 위치가 움직이면 따라감
  const focusLat = focus?.[0];
  const focusLng = focus?.[1];
  useEffect(() => {
    focusRef.current = focusLat !== undefined && focusLng !== undefined ? [focusLat, focusLng] : null;
    if (map && boxRef.current?.clientWidth) showArea(map, focusRef.current);
  }, [map, focusLat, focusLng]);

  // 지도를 누르면 그 자리의 권역을 고름
  const selectRef = useRef(onSelect);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    if (!map) return;
    const pick = (event: { latLng: { getLat(): number; getLng(): number } }) => {
      const id = locateRegion([event.latLng.getLat(), event.latLng.getLng()]);
      if (id) selectRef.current(id);
    };
    maps().event.addListener(map, 'click', pick);
    return () => maps().event.removeListener(map, 'click', pick);
  }, [map]);

  // 내 위치 경로가 있으면 권역 간 추천 경로는 겹치지 않게 숨김
  const sunny = me && sunnyRoute ? sunnyRoute.spot.position : null;
  const from = sunny ? me : route ? REGION_ANCHORS[route.from] : null;
  const to = sunny ?? (route ? REGION_ANCHORS[route.to] : null);
  const minutes = !sunny && route ? t.common.aboutMinutes(route.minutes) : null;

  return (
    <div role="group" aria-label={t.map.aria} className="relative isolate aspect-[4/3] w-full overflow-hidden sm:aspect-[1635/962]">
      <div ref={boxRef} className="absolute inset-0 bg-[#16324a]" />
      {map && (
        <>
          {from && to && <RouteLine map={map} from={from} to={to} />}
          {me && userLocation && <AccuracyCircle map={map} position={me} radius={userLocation.accuracy} />}

          {nightTrip &&
            NIGHT_SPOTS.map(
              (spot) =>
                spot.position && (
                  <Pin key={spot.id} map={map} position={spot.position} zIndex={1}>
                    <span
                      title={spot.name[lang]}
                      className="block size-2.5 rounded-full border-2 bg-[#fffbeb]"
                      style={{ borderColor: NIGHT_CATEGORY_LIGHT[spot.category], boxShadow: `0 0 10px 3px ${NIGHT_CATEGORY_LIGHT[spot.category]}` }}
                    />
                  </Pin>
                ),
            )}

          {REGIONS.map((region) => {
            const weather = regions[region.id];
            const selected = region.id === selectedId;
            return (
              <Pin key={region.id} map={map} position={REGION_ANCHORS[region.id]} zIndex={selected ? 4 : 3}>
                <RegionBadge
                  name={place.regionName(region.id)}
                  weather={weather}
                  night={night}
                  selected={selected}
                  tag={
                    region.id === currentId && !me ? t.map.pinCurrent : region.id === recommendedId ? t.map.pinRecommended : null
                  }
                  label={t.map.pinLabel({
                    name: place.regionName(region.id),
                    cond: conditionLabel(weather, t),
                    temp: round1(weather.temp),
                    wind: round1(weather.windSpeed),
                    precip: precipSummary(weather, t),
                  })}
                  minutes={route?.to === region.id ? minutes : null}
                  onSelect={() => onSelect(region.id)}
                />
              </Pin>
            );
          })}

          {festivals.map(
            (festival) =>
              festival.position && (
                <Pin key={festival.id} map={map} position={festival.position} zIndex={festival.id === selectedFestivalId ? 6 : 5}>
                  <button
                    type="button"
                    data-tap="off"
                    onClick={() => onFestivalSelect?.(festival)}
                    aria-label={t.festival.pin(festival.title)}
                    aria-pressed={festival.id === selectedFestivalId}
                    title={festival.title}
                    className={cn(
                      'relative grid place-items-center rounded-full bg-[#db2777] text-[#ffffff] shadow-md before:absolute before:-inset-2 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]',
                      festival.id === selectedFestivalId ? 'size-7 ring-2 ring-[#fde68a]' : 'size-5 ring-[1.5px] ring-[#ffffff]',
                    )}
                  >
                    <PartyPopper aria-hidden className="size-3/5" strokeWidth={2.6} />
                  </button>
                </Pin>
              ),
          )}

          {sunny && sunnyRoute && (
            <Pin map={map} position={sunny} zIndex={7} passive>
              <span className="relative grid size-6 place-items-center rounded-full bg-[#fbbf24] text-[#451a03] shadow-lg ring-2 ring-[#ffffff]">
                <Sun aria-hidden className="size-4" strokeWidth={2.5} />
                <span className="absolute top-full mt-1">
                  <RoutePill>
                    {round1(sunnyRoute.km)}km · {t.common.aboutMinutes(sunnyRoute.minutes)}
                  </RoutePill>
                </span>
              </span>
            </Pin>
          )}

          {me && (
            <Pin map={map} position={me} zIndex={8} passive>
              <span className="relative flex size-4">
                <span className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#dc2626] px-2 py-0.5 text-[11px] font-extrabold text-[#ffffff] shadow-lg ring-1 ring-[#fecaca]">
                  {t.map.me}
                </span>
                <span className="absolute -inset-2 rounded-full border-2 border-[#ef4444]/70 motion-safe:animate-ping" />
                <span className="relative size-4 rounded-full border-[3px] border-[#ffffff] bg-[#ef4444] shadow-lg" />
              </span>
            </Pin>
          )}
          <div className="absolute top-2 left-2 z-10 flex gap-1.5">
            <ZoomButton label={t.map.closer} onClick={() => map.setLevel(map.getLevel() - 1)}>
              <Plus aria-hidden className="size-4" />
            </ZoomButton>
            <ZoomButton label={t.map.farther} onClick={() => map.setLevel(map.getLevel() + 1)}>
              <Minus aria-hidden className="size-4" />
            </ZoomButton>
          </div>
        </>
      )}
    </div>
  );
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      data-tap="off"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full bg-[#ffffff]/95 text-[#0f172a] shadow-lg transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
    >
      {children}
    </button>
  );
}

function showArea(map: KakaoMap, focus: LatLng | null) {
  if (focus) {
    map.setLevel(NEAR_LEVEL);
    map.setCenter(at(focus));
  } else {
    map.setBounds(new (maps().LatLngBounds)(at(ISLAND[0]), at(ISLAND[1])), 8, 8, 8, 8);
  }
}

/** 지도 좌표에 React 내용을 얹음 (내용의 가운데가 좌표에 옴). passive: 누르면 아래 지도가 눌림 */
function Pin({
  map,
  position: [lat, lng],
  zIndex,
  passive = false,
  children,
}: {
  map: KakaoMap;
  position: LatLng;
  zIndex: number;
  passive?: boolean;
  children: ReactNode;
}) {
  const [host] = useState(() => document.createElement('div'));
  const overlayRef = useRef<KakaoOverlay | null>(null);

  useEffect(() => {
    // 크기 0인 틀을 좌표에 두고 안에서 가운데로 맞춤 (나중에 그려지는 내용의 크기와 상관없도록)
    const overlay = new (maps().CustomOverlay)({ position: at([33.38, 126.55]), content: host, xAnchor: 0, yAnchor: 0, zIndex: 0, clickable: true });
    overlay.setMap(map);
    overlayRef.current = overlay;
    return () => {
      overlay.setMap(null);
      overlayRef.current = null;
    };
  }, [map, host]);
  useEffect(() => overlayRef.current?.setPosition(at([lat, lng])), [map, lat, lng]);
  useEffect(() => overlayRef.current?.setZIndex(zIndex), [map, zIndex]);

  return createPortal(
    <div className="relative size-0">
      <div className={cn('absolute w-max -translate-x-1/2 -translate-y-1/2', passive && 'pointer-events-none')}>{children}</div>
    </div>,
    host,
  );
}

/** 어두운 테두리 위에 흰 점선 */
function RouteLine({ map, from, to }: { map: KakaoMap; from: LatLng; to: LatLng }) {
  const [a, b] = from;
  const [c, d] = to;
  useEffect(() => {
    const path = [at([a, b]), at([c, d])];
    const lines: KakaoShape[] = [
      new (maps().Polyline)({ path, strokeWeight: 7, strokeColor: '#0f172a', strokeOpacity: 0.45, strokeStyle: 'solid' }),
      new (maps().Polyline)({ path, strokeWeight: 3, strokeColor: '#ffffff', strokeOpacity: 1, strokeStyle: 'shortdash', endArrow: true }),
    ];
    lines.forEach((line) => line.setMap(map));
    return () => lines.forEach((line) => line.setMap(null));
  }, [map, a, b, c, d]);
  return null;
}

/** GPS 오차 범위 */
function AccuracyCircle({ map, position: [lat, lng], radius }: { map: KakaoMap; position: LatLng; radius: number }) {
  useEffect(() => {
    const circle = new (maps().Circle)({
      center: at([lat, lng]),
      radius,
      strokeWeight: 2,
      strokeColor: '#ef4444',
      strokeOpacity: 0.9,
      fillColor: '#ef4444',
      fillOpacity: 0.15,
    });
    circle.setMap(map);
    return () => circle.setMap(null);
  }, [map, lat, lng, radius]);
  return null;
}

function RoutePill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0f172a]/85 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#ffffff] ring-1 ring-[#ffffff]/30">
      <Car aria-hidden className="size-3" />
      {children}
    </span>
  );
}

function RegionBadge({
  name,
  weather,
  night,
  selected,
  tag,
  minutes,
  label,
  onSelect,
}: {
  name: string;
  weather: DerivedWeather;
  night: boolean;
  selected: boolean;
  tag: string | null;
  /** 출발 권역에서 걸리는 시간 (추천 경로의 도착 권역만) */
  minutes: string | null;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-tap="off"
      aria-pressed={selected}
      aria-label={label}
      title={label}
      onClick={onSelect}
      className={cn(
        'relative flex flex-col items-center rounded-xl border-b-4 bg-[#ffffff]/95 px-2 pt-1 pb-0.5 text-[#0f172a] shadow-lg transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] sm:px-3 sm:py-1.5',
        selected && 'ring-[3px] ring-[#facc15]',
      )}
      style={{ borderBottomColor: MAP_TONE_COLORS[weather.tone][1] }}
    >
      {(tag || minutes) && (
        <span className="absolute bottom-full mb-0.5 whitespace-nowrap rounded-full bg-[#0f172a]/90 px-1.5 py-px text-[10px] font-extrabold text-[#ffffff]">
          {[tag, minutes].filter(Boolean).join(' · ')}
        </span>
      )}
      <span className="flex items-center gap-1">
        <WeatherIcon weather={weather} night={night} className="size-4 sm:size-6" />
        <span className="text-sm font-black leading-none tabular-nums sm:text-xl">{Math.round(weather.temp)}°</span>
      </span>
      <span className="whitespace-nowrap text-[10px] font-extrabold leading-tight sm:text-xs">{name}</span>
    </button>
  );
}
