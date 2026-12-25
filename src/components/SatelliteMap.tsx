import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Car, Cctv, CloudOff, Layers, MapPin, Minus, PartyPopper, Plus, Star, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { REGIONS, type LatLng } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import { NIGHT_SPOTS } from '../data/nightSpots';
import { JEJU_CCTVS, isLinkOnlyCctv, isLiveCctv, jejuCctvPage } from '../data/jejuCctv';
import { useI18n } from '../i18n/context';
import { pinLabel } from '../i18n/labels';
import { cn } from '../lib/cn';
import { round1 } from '../lib/format';
import type { KakaoMap, KakaoOverlay, KakaoShape } from '../lib/kakaoMap';
import { NIGHT_CATEGORY_LIGHT } from '../lib/nightColors';
import { MAP_TONE_COLORS } from '../lib/styles';
import type { Festival } from '../services/festivals';
import type { JejuMapProps } from './JejuMap';
import { WeatherIcon } from './WeatherIcon';

/** 권역 표를 놓는 자리 (작은 화면에서 서로 겹치지 않게 벌린 좌표) */
const REGION_ANCHORS: Record<RegionId, LatLng> = {
  'jeju-city': [33.495, 126.53],
  'aewol-hallim': [33.42, 126.3],
  hallasan: [33.375, 126.545],
  'seongsan-gujwa': [33.48, 126.805],
  'pyoseon-namwon': [33.325, 126.765],
  'seogwipo-jungmun': [33.265, 126.43],
};

/** 섬 가운데와 동서 길이(m). 전체 보기 단계를 정하는 데 씁니다 */
const ISLAND_CENTER: LatLng = [33.38, 126.555];
const ISLAND_WIDTH_M = 73_000;
/** 1단계에서 1픽셀이 나타내는 거리(m). 한 단계마다 두 배 */
const LEVEL1_M_PER_PX = 0.25;
const VIEW_KEY = 'jeju-weather-escape:map-view';

/** 지도 종류: 위성지도가 기본, 고른 값은 이 기기에 기억 */
function savedSatellite(): boolean {
  try {
    return localStorage.getItem(VIEW_KEY) !== 'normal';
  } catch {
    return true;
  }
}

/** 내 위치로 확대했을 때의 지도 단계 (작을수록 가까움) */
const NEAR_LEVEL = 6;

const maps = () => window.kakao!.maps;
const at = ([lat, lng]: LatLng) => new (maps().LatLng)(lat, lng);

/** 카카오맵(위성지도 · 일반지도) 위에 권역 날씨, 내 위치, 행사를 얹은 지도 */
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
  onOpenCamera,
  cameraGroup = null,
  onToggleCameras,
}: JejuMapProps) {
  const { t, place, lang } = useI18n();
  const boxRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<KakaoMap | null>(null);
  const [satellite, setSatellite] = useState(savedSatellite);
  const me = userLocation?.position ?? null;
  const focus = zoomed ? me : null;
  const focusRef = useRef<LatLng | null>(focus);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const created = new (maps().Map)(box, { center: at(ISLAND_CENTER), level: 11, scrollwheel: false });
    setMap(created);
    return () => {
      setMap(null);
      box.replaceChildren();
    };
  }, []);

  useEffect(() => {
    map?.setMapTypeId(satellite ? maps().MapTypeId.HYBRID : maps().MapTypeId.ROADMAP);
  }, [map, satellite]);

  const toggleView = () => {
    const next = !satellite;
    setSatellite(next);
    try {
      localStorage.setItem(VIEW_KEY, next ? 'satellite' : 'normal');
    } catch {
      /* 저장 공간을 못 쓰면 이번 방문에서만 */
    }
  };

  // 다른 탭에 숨겨져 있다가 보이거나 크기가 바뀌면 지도를 다시 맞춤
  useEffect(() => {
    const box = boxRef.current;
    if (!map || !box) return;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === 0) return;
      map.relayout();
      showArea(map, focusRef.current, box.clientWidth);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [map]);

  // 확대·전체 보기. 확대한 동안 위치가 움직이면 따라감
  const focusLat = focus?.[0];
  const focusLng = focus?.[1];
  useEffect(() => {
    focusRef.current = focusLat !== undefined && focusLng !== undefined ? [focusLat, focusLng] : null;
    const width = boxRef.current?.clientWidth;
    if (map && width) showArea(map, focusRef.current, width);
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

  // 행사 핀이 권역 표를 가리면 표 바깥 가장 가까운 자리로 비켜 놓음 (움직이거나 확대할 때마다 다시 계산)
  const [nudges, setNudges] = useState<Record<string, [number, number]>>({});
  useEffect(() => {
    const box = boxRef.current;
    if (!map || !box || festivals.length === 0) return;
    const place = () => setNudges(nudgePins(map, box, festivals));
    // 표가 그려진 다음에 잼
    const frame = requestAnimationFrame(place);
    maps().event.addListener(map, 'idle', place);
    return () => {
      cancelAnimationFrame(frame);
      maps().event.removeListener(map, 'idle', place);
    };
  }, [map, festivals, regions, lang, selectedFestivalId]);

  // 내 위치 경로가 있으면 권역 간 추천 경로는 겹치지 않게 숨김
  const sunny = me && sunnyRoute ? sunnyRoute.spot.position : null;
  const from = sunny ? me : route ? REGION_ANCHORS[route.from] : null;
  const to = sunny ?? (route ? REGION_ANCHORS[route.to] : null);
  const minutes = !sunny && route ? t.common.aboutMinutes(route.minutes) : null;

  return (
    <div role="group" aria-label={t.map.aria} className="relative isolate aspect-[6/5] min-h-68 w-full overflow-hidden sm:aspect-[1635/962]">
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

          {/* 영상이 있는 카메라만. 누르기 쉽게 점보다 넓은 영역을 받고, 권역 표에 가리지 않게 위에 둠 */}
          {cameraGroup &&
            JEJU_CCTVS.filter(isLiveCctv)
              .filter((cam) => cameraGroup === 'all' || cam.group === cameraGroup)
              .map((cam) => {
                const name = place.cctvName(cam.id, cam.name);
                return (
                  <Pin key={cam.id} map={map} position={cam.position} zIndex={5}>
                    <button
                      type="button"
                      data-tap="off"
                      title={name}
                      aria-label={t.cctvTab.open(name)}
                      onClick={() => onOpenCamera?.(cam)}
                      className="relative block size-3 rounded-full before:absolute before:-inset-2 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffffff]"
                    >
                      <span aria-hidden className="absolute inset-0 rounded-full bg-[#f43f5e] opacity-60 motion-safe:animate-ping" />
                      <span aria-hidden className="relative block size-3 rounded-full border-2 border-[#ffffff] bg-[#e11d48] shadow-md" />
                    </button>
                  </Pin>
                );
              })}

          {/* 공식 페이지에서만 볼 수 있는 카메라: 반짝이지 않는 점, 누르면 공식 페이지 */}
          {cameraGroup &&
            JEJU_CCTVS.filter(isLinkOnlyCctv)
              .filter((cam) => cameraGroup === 'all' || cam.group === cameraGroup)
              .map((cam) => {
                const label = `${place.cctvName(cam.id, cam.name)} · ${t.cctvTab.openPage}`;
                return (
                  <Pin key={cam.id} map={map} position={cam.position} zIndex={5}>
                    <a
                      href={jejuCctvPage(cam)}
                      target="_blank"
                      rel="noreferrer"
                      data-tap="off"
                      title={label}
                      aria-label={label}
                      className="relative block size-3 rounded-full border-2 border-[#ffffff] bg-[#64748b] shadow-md before:absolute before:-inset-2.5 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffffff]"
                    />
                  </Pin>
                );
              })}

          {REGIONS.map((region) => {
            const weather = regions?.[region.id] ?? null;
            const selected = region.id === selectedId;
            return (
              <Pin key={region.id} map={map} position={REGION_ANCHORS[region.id]} zIndex={selected ? 4 : 3}>
                <RegionBadge
                  name={place.region(region.id).name}
                  korean={place.korean.region(region.id)}
                  weather={weather}
                  night={night}
                  selected={selected}
                  mark={region.id === currentId && !me ? 'here' : region.id === recommendedId ? 'recommended' : null}
                  label={pinLabel(place.regionName(region.id), weather, t)}
                  minutes={route?.to === region.id ? minutes : null}
                  onSelect={() => onSelect(region.id)}
                />
              </Pin>
            );
          })}

          {festivals.map(
            (festival) =>
              festival.position && (
                <Pin key={festival.id} map={map} position={festival.position} zIndex={festival.id === selectedFestivalId ? 6 : 5} nudge={nudges[festival.id]}>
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
                <span className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#dc2626] px-2 py-0.5 text-2xs font-extrabold text-[#ffffff] shadow-lg ring-1 ring-[#fecaca]">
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
          <button
            type="button"
            data-tap="off"
            onClick={toggleView}
            className="absolute top-2 right-2 z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#ffffff]/95 px-3 text-xs font-bold text-[#0f172a] shadow-lg transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            <Layers aria-hidden className="size-4" />
            {satellite ? t.map.normalView : t.map.satelliteView}
          </button>
          {onToggleCameras && (
            <button
              type="button"
              data-tap="off"
              aria-pressed={cameraGroup !== null}
              onClick={onToggleCameras}
              className={cn(
                'absolute bottom-7 left-2 z-10 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]',
                cameraGroup ? 'bg-[#e11d48] text-[#ffffff]' : 'bg-[#ffffff]/95 text-[#0f172a]',
              )}
            >
              <Cctv aria-hidden className="size-4" />
              {t.cctvTab.onMap}
            </button>
          )}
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

/** 섬 전체(거의 꽉 차게) 또는 내 위치 둘레를 보여 줌 */
function showArea(map: KakaoMap, focus: LatLng | null, width: number) {
  if (focus) {
    map.setLevel(NEAR_LEVEL);
    map.setCenter(at(focus));
    return;
  }
  // 섬 양 끝이 조금 잘리더라도(좌우 합쳐 15%까지) 한 단계 크게: 권역 표가 겹치지 않을 만큼 벌어집니다
  let level = 1;
  while (ISLAND_WIDTH_M / (LEVEL1_M_PER_PX * 2 ** (level - 1)) > width * 1.15) level += 1;
  map.setLevel(level);
  map.setCenter(at(ISLAND_CENTER));
}

/** 행사 핀 반지름 + 여백(px) */
const PIN_GAP = 13;

/** 권역 표와 겹치는 행사 핀을 상·하·좌·우 중 가장 가까운 빈자리로 옮길 거리 */
function nudgePins(map: KakaoMap, box: HTMLElement, festivals: readonly Festival[]): Record<string, [number, number]> {
  const frame = box.getBoundingClientRect();
  const badges = [...box.querySelectorAll('[data-region-badge]')].map((badge) => {
    const rect = badge.getBoundingClientRect();
    return {
      left: rect.left - frame.left - PIN_GAP,
      right: rect.right - frame.left + PIN_GAP,
      top: rect.top - frame.top - PIN_GAP,
      bottom: rect.bottom - frame.top + PIN_GAP,
    };
  });
  const covers = (x: number, y: number) => badges.find((b) => x > b.left && x < b.right && y > b.top && y < b.bottom);
  const inside = (x: number, y: number) => x >= PIN_GAP && y >= PIN_GAP && x <= frame.width - PIN_GAP && y <= frame.height - PIN_GAP;
  const result: Record<string, [number, number]> = {};
  for (const { id, position } of festivals) {
    if (!position) continue;
    const { x, y } = map.getProjection().containerPointFromCoords(at(position));
    const badge = covers(x, y);
    if (!badge) continue;
    const spots: Array<[number, number]> = [
      [badge.left, y],
      [badge.right, y],
      [x, badge.top],
      [x, badge.bottom],
    ];
    const free = spots
      .filter(([nx, ny]) => inside(nx, ny) && !covers(nx, ny))
      .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
    if (free) result[id] = [free[0] - x, free[1] - y];
  }
  return result;
}

/** 지도 좌표에 React 내용을 얹음 (내용의 가운데가 좌표에 옴). passive: 누르면 아래 지도가 눌림 */
function Pin({
  map,
  position: [lat, lng],
  zIndex,
  passive = false,
  nudge,
  children,
}: {
  map: KakaoMap;
  position: LatLng;
  zIndex: number;
  passive?: boolean;
  /** 좌표에서 비켜 놓을 거리(px) */
  nudge?: [number, number];
  children: ReactNode;
}) {
  const [host] = useState(() => document.createElement('div'));
  const overlayRef = useRef<KakaoOverlay | null>(null);

  useEffect(() => {
    // 크기 0인 틀을 좌표에 두고 안에서 가운데로 맞춤 (나중에 그려지는 내용의 크기와 상관없도록)
    const overlay = new (maps().CustomOverlay)({ position: at(ISLAND_CENTER), content: host, xAnchor: 0, yAnchor: 0, zIndex: 0, clickable: true });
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
    <div className="relative size-0" style={nudge && { transform: `translate(${nudge[0]}px, ${nudge[1]}px)` }}>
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
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0f172a]/85 px-2 py-0.5 text-2xs font-bold tabular-nums text-[#ffffff] ring-1 ring-[#ffffff]/30">
      <Car aria-hidden className="size-3" />
      {children}
    </span>
  );
}

/** 지도 위 권역 표. 좁은 지도에서는 ‘·’ 앞의 짧은 이름만 보여 줍니다 (읽기용 이름에는 전체 이름) */
function RegionBadge({
  name,
  korean,
  weather,
  night,
  selected,
  mark,
  minutes,
  label,
  onSelect,
}: {
  name: string;
  /** 한국어 원래 이름 (외국어 화면) */
  korean: string;
  weather: DerivedWeather | null;
  night: boolean;
  selected: boolean;
  /** 지금 계신 곳 · 추천 표시 */
  mark: 'here' | 'recommended' | null;
  /** 출발 권역에서 걸리는 시간 (추천 경로의 도착 권역만) */
  minutes: string | null;
  label: string;
  onSelect: () => void;
}) {
  const { t } = useI18n();
  const markText = mark === 'here' ? t.map.pinCurrent : mark === 'recommended' ? t.map.pinRecommended : null;
  return (
    <button
      type="button"
      data-tap="off"
      data-region-badge=""
      aria-pressed={selected}
      aria-label={[label, markText, minutes].filter(Boolean).join(' · ')}
      title={label}
      onClick={onSelect}
      className={cn(
        'relative flex flex-col items-center rounded-xl border-b-4 bg-[#ffffff]/95 px-2 pt-1 pb-0.5 text-[#0f172a] shadow-lg transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] @xl:px-3 @xl:py-1.5',
        selected && 'ring-[3px] ring-[#facc15]',
      )}
      style={{ borderBottomColor: weather ? MAP_TONE_COLORS[weather.tone][1] : '#94a3b8' }}
    >
      {mark && (
        <span
          aria-hidden
          className={cn(
            'absolute -top-2 -left-2 grid size-5 place-items-center rounded-full text-[#ffffff] shadow ring-2 ring-[#ffffff] @xl:hidden',
            mark === 'here' ? 'bg-[#2563eb]' : 'bg-[#d97706]',
          )}
        >
          {mark === 'here' ? <MapPin className="size-3" strokeWidth={3} /> : <Star className="size-3 fill-current" />}
        </span>
      )}
      {(markText || minutes) && (
        <span className="absolute bottom-full mb-0.5 hidden whitespace-nowrap rounded-full bg-[#0f172a]/90 px-1.5 py-px text-2xs font-extrabold text-[#ffffff] @xl:block">
          {[markText, minutes].filter(Boolean).join(' · ')}
        </span>
      )}
      <span className="flex items-center gap-1">
        {weather ? (
          <>
            <WeatherIcon weather={weather} night={night} className="size-4 @xl:size-6" />
            <span className="text-sm font-black leading-none tabular-nums @xl:text-xl">{Math.round(weather.temp)}°</span>
          </>
        ) : (
          <CloudOff aria-hidden className="size-4 opacity-60 @xl:size-6" />
        )}
      </span>
      <span className="whitespace-nowrap text-2xs font-extrabold leading-tight @xl:text-xs">
        <span className="@xl:hidden">{name.split(/[·・]/)[0]}</span>
        <span className="hidden @xl:inline">{name}</span>
      </span>
      {korean && (
        <span lang="ko" className="whitespace-nowrap text-[9px] font-semibold leading-tight text-[#475569] @xl:text-2xs">
          <span className="@xl:hidden">{korean.split(/[·・]/)[0]}</span>
          <span className="hidden @xl:inline">{korean}</span>
        </span>
      )}
    </button>
  );
}
