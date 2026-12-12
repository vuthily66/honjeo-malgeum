import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUp, Car, Cctv, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { REGIONS, REGION_BY_ID, type LatLng, type Region } from '../data/jeju';
import type { UserLocation } from '../hooks/useUserLocation';
import { toMapPercent, type SunnyRoute } from '../lib/userLocation';
import {
  HALLA_CENTER,
  HALLA_ELLIPSE,
  ISLAND_PATH,
  MAP_HEIGHT,
  MAP_WIDTH,
  OUTER_ZONE_IDS,
  UDO_PATH,
  ZONE_PATHS,
  project,
  type Point,
} from '../data/jejuGeo';
import { STRONG_WIND_MS } from '../lib/weatherLogic';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipSummary } from '../i18n/labels';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { WeatherIcon } from './WeatherIcon';

export interface MapRoute {
  from: RegionId;
  to: RegionId;
  minutes: number;
}

interface JejuMapProps {
  regions: Record<RegionId, DerivedWeather>;
  selectedId: RegionId;
  currentId: RegionId;
  recommendedId: RegionId | null;
  route: MapRoute | null;
  night: boolean;
  onSelect: (id: RegionId) => void;
  /** 사용자 위치 (파란 점) */
  userLocation?: UserLocation | null;
  /** 내 위치 → 가장 가까운 맑은 관광지 */
  sunnyRoute?: SunnyRoute | null;
  /** 내 위치를 가운데로 확대 */
  zoomed?: boolean;
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

/** 확대 배율. 핀·라벨은 같은 비율로 줄여 글자 크기는 그대로 둡니다 */
const ZOOM = 2;

interface CurveOptions {
  /** 곡선의 시작·끝을 얼마나 잘라 낼지 (0~1) */
  t0: number;
  t1: number;
  /** 휘는 정도 (직선 길이 대비) · 최대값(SVG 단위) */
  bulge: number;
  maxBulge: number;
}

/**
 * 출발지 → 목적지 2차 베지어 곡선. 한라산(섬 중앙)을 가로지르지 않도록 바깥쪽으로 휘게 하고,
 * 양 끝은 핀과 겹치지 않게 조금씩 잘라 냅니다.
 */
function routeGeometry(a: Point, b: Point, options: CurveOptions = { t0: 0.14, t1: 0.84, bulge: 0.28, maxBulge: 110 }) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  let nx = -dy / length;
  let ny = dx / length;
  if (nx * (mid.x - HALLA_CENTER.x) + ny * (mid.y - HALLA_CENTER.y) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bulge = Math.min(length * options.bulge, options.maxBulge);
  const c = { x: mid.x + nx * bulge, y: mid.y + ny * bulge };
  // 블로섬(blossom) 공식으로 [t0, t1] 구간의 제어점을 구합니다
  const blossom = (u: number, v: number) => ({
    x: (1 - u) * (1 - v) * a.x + ((1 - u) * v + u * (1 - v)) * c.x + u * v * b.x,
    y: (1 - u) * (1 - v) * a.y + ((1 - u) * v + u * (1 - v)) * c.y + u * v * b.y,
  });
  const { t0, t1 } = options;
  const q0 = blossom(t0, t0);
  const q1 = blossom(t0, t1);
  const q2 = blossom(t1, t1);
  const f = (value: number) => value.toFixed(1);
  return {
    d: `M${f(q0.x)},${f(q0.y)} Q${f(q1.x)},${f(q1.y)} ${f(q2.x)},${f(q2.y)}`,
    mid: blossom(0.5, 0.5),
  };
}

/** 위치가 바뀌면 파란 점이 순간이동하지 않고 미끄러지듯 옮겨 가게 (움직임 줄이기 설정이면 바로) */
function useGlidingPosition(target: LatLng | null): LatLng | null {
  const [shown, setShown] = useState<LatLng | null>(target);
  const shownRef = useRef<LatLng | null>(target);
  const lat = target?.[0];
  const lng = target?.[1];

  useEffect(() => {
    if (lat === undefined || lng === undefined) {
      shownRef.current = null;
      setShown(null);
      return;
    }
    const from = shownRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!from || reduceMotion) {
      shownRef.current = [lat, lng];
      setShown([lat, lng]);
      return;
    }
    if (from[0] === lat && from[1] === lng) return;
    const start = performance.now();
    let frame = 0;
    const step = (time: number) => {
      const k = Math.min(1, (time - start) / 900);
      const ease = 1 - (1 - k) ** 3;
      const next: LatLng = [from[0] + (lat - from[0]) * ease, from[1] + (lng - from[1]) * ease];
      shownRef.current = next;
      setShown(next);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lat, lng]);

  return shown;
}

export function JejuMap({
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
}: JejuMapProps) {
  const { t, place } = useI18n();
  const uid = `jm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const ref = (name: string) => `url(#${uid}-${name})`;
  const [hoveredId, setHoveredId] = useState<RegionId | null>(null);

  const me = useGlidingPosition(userLocation?.position ?? null);
  const mePoint = me ? project(me) : null;
  const sunPoint = sunnyRoute ? project(sunnyRoute.spot.position) : null;
  // 내 위치 → 맑은 곳: 점에서 바로 출발해 해 표시 직전에서 화살표로 끝남 (아주 가까우면 선 없이 해 표시만)
  const meLength = mePoint && sunPoint ? Math.hypot(sunPoint.x - mePoint.x, sunPoint.y - mePoint.y) : 0;
  const meGeometry =
    mePoint && sunPoint && meLength > 30
      ? routeGeometry(mePoint, sunPoint, { t0: 0, t1: 1 - Math.min(0.4, 26 / meLength), bulge: 0.12, maxBulge: 60 })
      : null;

  // 내 위치 경로가 있으면 권역 간 추천 경로는 겹치지 않게 숨김
  const geometry =
    route && !(mePoint && sunPoint)
      ? routeGeometry(project(REGION_BY_ID[route.from].anchor), project(REGION_BY_ID[route.to].anchor))
      : null;

  // 확대: 내 위치가 가운데 오도록 옮기되 지도 바깥(빈 곳)이 보이지 않게 가장자리에서 멈춤
  const focus = zoomed && me ? toMapPercent(me) : null;
  const clampShift = (value: number) => Math.min(0, Math.max(1 - ZOOM, value));
  const zoomStyle = {
    transform: focus
      ? `translate(${clampShift(0.5 - (ZOOM * focus.x) / 100) * 100}%, ${clampShift(0.5 - (ZOOM * focus.y) / 100) * 100}%) scale(${ZOOM})`
      : 'none',
    '--pin-scale': focus ? 1 / ZOOM : 1,
  } as CSSProperties;

  const meLabel = !userLocation
    ? ''
    : userLocation.fallback
      ? t.map.meDefault
      : userLocation.source === 'gps'
        ? t.map.me
        : t.map.meTest;

  const halla = regions.hallasan;
  const hallaActive = selectedId === 'hallasan' || hoveredId === 'hallasan';
  const { cx, cy, rx, ry, rotate } = HALLA_ELLIPSE;
  const hallaTransform = `rotate(${rotate} ${cx.toFixed(1)} ${cy.toFixed(1)})`;
  const udoLabel = project([33.512, 126.956]);

  return (
    <div className="relative w-full select-none overflow-hidden" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
      <div
        className="absolute inset-0 origin-top-left transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={zoomStyle}
      >
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="absolute inset-0 size-full"
        role="img"
        aria-label={t.map.aria}
      >
        <defs>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0f2fe" />
            <stop offset="1" stopColor="#bae6fd" />
          </linearGradient>
          <pattern id={`${uid}-waves`} width="48" height="20" patternUnits="userSpaceOnUse">
            <path d="M0 10 q6 -5 12 0 t12 0 t12 0 t12 0" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.2" />
          </pattern>
          <pattern id={`${uid}-rain`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M11 2 L8 10" stroke="#1e40af" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
          </pattern>
          <pattern id={`${uid}-rain-heavy`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M11 1 L7 11" stroke="#1e3a8a" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M4 7 L2 12" stroke="#1e3a8a" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          </pattern>
          <pattern id={`${uid}-snow`} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="6" r="1.9" fill="#ffffff" />
            <circle cx="16" cy="15" r="1.4" fill="#ffffff" fillOpacity="0.9" />
          </pattern>
          <pattern id={`${uid}-wind`} width="60" height="24" patternUnits="userSpaceOnUse">
            <path d="M4 8 q10 -5 20 0 t20 0" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M30 19 q8 -4 16 0" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" />
          </pattern>
          <radialGradient id={`${uid}-sun`}>
            <stop offset="0" stopColor="#fef3c7" stopOpacity="0.95" />
            <stop offset="0.55" stopColor="#fcd34d" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fcd34d" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-shadow`} x="-10%" y="-10%" width="120%" height="130%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <clipPath id={`${uid}-island`}>
            <path d={ISLAND_PATH} />
            <path d={UDO_PATH} />
          </clipPath>
          {OUTER_ZONE_IDS.map((id) => (
            <clipPath key={id} id={`${uid}-zone-${id}`}>
              <path d={ZONE_PATHS[id]} />
            </clipPath>
          ))}
          <clipPath id={`${uid}-zone-hallasan`}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={hallaTransform} />
          </clipPath>
          <marker
            id={`${uid}-arrow`}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="3.6"
            markerHeight="3.6"
            orient="auto"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="#0284c7" />
          </marker>
          <marker
            id={`${uid}-arrow-me`}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="3.4"
            markerHeight="3.4"
            orient="auto"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="#2563EB" />
          </marker>
        </defs>

        {/* 바다 */}
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill={ref('sea')} />
        <rect
          x={-48}
          width={MAP_WIDTH + 96}
          height={MAP_HEIGHT}
          fill={ref('waves')}
          className="motion-safe:animate-wave-drift"
        />
        <path d={ISLAND_PATH} fill="#0c4a6e" fillOpacity="0.16" transform="translate(0 9)" filter={ref('shadow')} />

        {/* 섬 + 권역 */}
        <g clipPath={ref('island')}>
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#f8fafc" />

          {OUTER_ZONE_IDS.map((id) => {
            const tone = TONE_STYLES[regions[id].tone];
            const active = id === selectedId || id === hoveredId;
            return (
              <path
                key={id}
                d={ZONE_PATHS[id]}
                className={cn('cursor-pointer transition-colors duration-300', active ? tone.zoneActive : tone.zone)}
                onClick={() => onSelect(id)}
                onMouseEnter={() => setHoveredId(id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}

          {OUTER_ZONE_IDS.map((id) => (
            <ZoneFx
              key={id}
              weather={regions[id]}
              clip={ref(`zone-${id}`)}
              anchor={project(REGION_BY_ID[id].anchor)}
              patternRef={ref}
              night={night}
            />
          ))}

          {OUTER_ZONE_IDS.map((id) => (
            <path
              key={id}
              d={ZONE_PATHS[id]}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.9"
              strokeWidth="2.5"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}

          {selectedId !== 'hallasan' && (
            <path
              d={ZONE_PATHS[selectedId]}
              fill="none"
              stroke="#0f172a"
              strokeOpacity="0.85"
              strokeWidth="4.5"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}

          {/* 한라산·산간 */}
          <g transform={hallaTransform}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              className={cn(
                'cursor-pointer transition-colors duration-300',
                hallaActive ? TONE_STYLES[halla.tone].zoneActive : TONE_STYLES[halla.tone].zone,
              )}
              onClick={() => onSelect('hallasan')}
              onMouseEnter={() => setHoveredId('hallasan')}
              onMouseLeave={() => setHoveredId(null)}
            />
            {[0.74, 0.48, 0.24].map((k) => (
              <ellipse
                key={k}
                cx={cx}
                cy={cy}
                rx={rx * k}
                ry={ry * k}
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.55"
                strokeWidth="1.2"
                pointerEvents="none"
              />
            ))}
          </g>
          <ZoneFx
            weather={halla}
            clip={ref('zone-hallasan')}
            anchor={project(REGION_BY_ID.hallasan.anchor)}
            patternRef={ref}
            night={night}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            transform={hallaTransform}
            fill="none"
            stroke={selectedId === 'hallasan' ? '#0f172a' : '#ffffff'}
            strokeOpacity={selectedId === 'hallasan' ? 0.85 : 0.95}
            strokeWidth={selectedId === 'hallasan' ? 4 : 2.5}
            pointerEvents="none"
          />
        </g>

        {/* 해안선 */}
        <path d={ISLAND_PATH} fill="none" stroke="#475569" strokeOpacity="0.45" strokeWidth="1.5" />
        <path d={UDO_PATH} fill="none" stroke="#475569" strokeOpacity="0.45" strokeWidth="1.2" />
        {selectedId !== 'hallasan' && (
          <g clipPath={ref(`zone-${selectedId}`)} pointerEvents="none">
            <path d={ISLAND_PATH} fill="none" stroke="#0f172a" strokeOpacity="0.85" strokeWidth="3.5" />
            <path d={UDO_PATH} fill="none" stroke="#0f172a" strokeOpacity="0.85" strokeWidth="2.5" />
          </g>
        )}
        <text
          x={udoLabel.x}
          y={udoLabel.y - 26}
          textAnchor="middle"
          className="fill-slate-500 text-[16px] font-bold"
        >
          {t.places.udo}
        </text>

        {/* 추천 이동 경로 */}
        {geometry && (
          <g pointerEvents="none">
            <path d={geometry.d} fill="none" stroke="#ffffff" strokeOpacity="0.95" strokeWidth="9" strokeLinecap="round" />
            <path
              d={geometry.d}
              fill="none"
              stroke="#0284c7"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="8 4"
              markerEnd={ref('arrow')}
              className="motion-safe:animate-dash-flow"
            />
          </g>
        )}

        {/* 내 위치 → 가장 가까운 맑은 관광지 (움직이는 점선) */}
        {meGeometry && (
          <g pointerEvents="none">
            <path d={meGeometry.d} fill="none" stroke="#ffffff" strokeOpacity="0.95" strokeWidth="8" strokeLinecap="round" />
            <path
              d={meGeometry.d}
              fill="none"
              stroke="#2563EB"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="7 5"
              markerEnd={ref('arrow-me')}
              className="motion-safe:animate-dash-flow"
            />
          </g>
        )}
      </svg>

      {geometry && route && (
        <span
          className="pointer-events-none absolute z-10 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md transition-[scale] duration-700 [scale:var(--pin-scale)] sm:text-[11px]"
          style={{ left: pct(geometry.mid.x, MAP_WIDTH), top: pct(geometry.mid.y, MAP_HEIGHT) }}
        >
          <Car aria-hidden className="size-3" />
          {t.common.aboutMinutes(route.minutes)}
        </span>
      )}

      {/* 맑은 목적지 표시 */}
      {sunPoint && sunnyRoute && (
        <span
          aria-hidden
          className="pointer-events-none absolute z-20 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-amber-400 text-amber-950 shadow-md ring-2 ring-white transition-[scale] duration-700 [scale:var(--pin-scale)]"
          style={{ left: pct(sunPoint.x, MAP_WIDTH), top: pct(sunPoint.y, MAP_HEIGHT) }}
        >
          <Sun className="size-4" strokeWidth={2.5} />
        </span>
      )}

      {/* 거리·시간 카드: 목적지(해 표시) 바로 아래 — 선 가운데에 두면 작은 화면에서 점선을 가립니다 */}
      {sunPoint && sunnyRoute && mePoint && (
        <span
          className="pointer-events-none absolute z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center whitespace-nowrap rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] sm:rounded-xl sm:px-2 sm:py-1 font-bold leading-tight text-slate-800 shadow-md ring-2 ring-[#2563EB] transition-[scale] duration-700 [scale:var(--pin-scale)] sm:text-[11px]"
          style={{
            left: pct(sunPoint.x, MAP_WIDTH),
            // 지도 아래쪽 끝이면 해 표시 위로
            top: `calc(${pct(sunPoint.y, MAP_HEIGHT)} ${sunPoint.y > MAP_HEIGHT * 0.78 ? '- 1.9rem * var(--pin-scale)' : '+ 1.9rem * var(--pin-scale)'})`,
          }}
        >
          <span className="hidden max-w-[9rem] items-center gap-1 font-extrabold text-amber-700 sm:flex">
            <Sun aria-hidden className="size-3 shrink-0" />
            <span className="truncate">{place.spotName(sunnyRoute.spot.id)}</span>
          </span>
          <span className="flex items-center gap-1 tabular-nums text-[#2563EB]">
            {round1(sunnyRoute.km)}km · <Car aria-hidden className="size-3" />
            {t.common.aboutMinutes(sunnyRoute.minutes)}
          </span>
        </span>
      )}

      {/* 내 위치: 파란 점 + 퍼지는 물결 */}
      {mePoint && (
        <div
          className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 transition-[scale] duration-700 [scale:var(--pin-scale)]"
          style={{ left: pct(mePoint.x, MAP_WIDTH), top: pct(mePoint.y, MAP_HEIGHT) }}
        >
          <span className={cn('absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2563EB]', mePoint.y < MAP_HEIGHT * 0.32 ? 'top-full mt-1.5' : 'bottom-full mb-1.5', ' px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-md sm:text-[11px]')}>
            {meLabel}
          </span>
          <span className="relative flex size-4">
            <span className="absolute -inset-1.5 rounded-full bg-[#2563EB]/50 motion-safe:animate-ping" />
            <span className="relative size-4 rounded-full border-[3px] border-white bg-[#2563EB] shadow-[0_0_0_1px_rgba(37,99,235,0.4),0_2px_6px_rgba(15,23,42,0.35)]" />
          </span>
        </div>
      )}

      {REGIONS.map((region) => (
        <RegionPin
          key={region.id}
          region={region}
          weather={regions[region.id]}
          selected={region.id === selectedId}
          isCurrent={region.id === currentId && !mePoint}
          isRecommended={region.id === recommendedId}
          night={night}
          onSelect={onSelect}
          onHover={setHoveredId}
        />
      ))}
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute right-2 top-2 flex flex-col items-center rounded-full bg-white/85 px-1.5 py-1 text-[10px] font-black leading-none text-slate-600 shadow-sm ring-1 ring-slate-200 sm:right-3 sm:top-3"
      >
        <ArrowUp className="size-3" strokeWidth={3} />N
      </div>
    </div>
  );
}

/* ───────── 권역별 날씨 효과 (장식) ───────── */

interface ZoneFxProps {
  weather: DerivedWeather;
  clip: string;
  anchor: Point;
  patternRef: (name: string) => string;
  night: boolean;
}

function ZoneFx({ weather, clip, anchor, patternRef, night }: ZoneFxProps) {
  const layers: ReactNode[] = [];

  if (weather.condition === 'clear' && !night) {
    layers.push(
      <circle
        key="sun"
        cx={anchor.x}
        cy={anchor.y}
        r={82}
        fill={patternRef('sun')}
        className="motion-safe:animate-sun-pulse"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />,
    );
  }

  if (weather.condition === 'partlyCloudy' || weather.condition === 'overcast') {
    const opacity = weather.condition === 'overcast' ? 0.7 : 0.55;
    layers.push(
      <g key="clouds" fill="#ffffff" fillOpacity={opacity} className="motion-safe:animate-float">
        <Cloudlet x={anchor.x - 62} y={anchor.y - 34} scale={1} />
        <Cloudlet x={anchor.x + 58} y={anchor.y + 30} scale={0.8} />
      </g>,
    );
  }

  if (weather.condition === 'rain') {
    layers.push(
      <rect
        key="rain"
        x={-40}
        y={-60}
        width={MAP_WIDTH + 80}
        height={MAP_HEIGHT + 120}
        fill={patternRef(weather.rain1h >= 3 ? 'rain-heavy' : 'rain')}
        className="motion-safe:animate-rain-pan"
      />,
    );
  }

  if (weather.condition === 'snow') {
    layers.push(
      <rect
        key="snow"
        x={-40}
        y={-60}
        width={MAP_WIDTH + 80}
        height={MAP_HEIGHT + 120}
        fill={patternRef('snow')}
        className="motion-safe:animate-snow-pan"
      />,
    );
  }

  if (weather.windSpeed >= STRONG_WIND_MS) {
    // 바람이 불어 가는 방향으로 흐르도록 회전 (VEC는 불어오는 방향)
    const angle = weather.windDir + 90;
    layers.push(
      <g key="wind" transform={`rotate(${angle} ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)})`}>
        <rect
          x={anchor.x - 700}
          y={anchor.y - 700}
          width={1400}
          height={1400}
          fill={patternRef('wind')}
          className="motion-safe:animate-wind-pan"
        />
      </g>,
    );
  }

  if (layers.length === 0) return null;
  return (
    <g clipPath={clip} pointerEvents="none" aria-hidden>
      {layers}
    </g>
  );
}

function Cloudlet({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})`}>
      <ellipse cx={0} cy={6} rx={30} ry={11} />
      <ellipse cx={-12} cy={0} rx={14} ry={12} />
      <ellipse cx={9} cy={-4} rx={17} ry={15} />
    </g>
  );
}

/* ───────── 권역 핀 ───────── */

interface RegionPinProps {
  region: Region;
  weather: DerivedWeather;
  selected: boolean;
  isCurrent: boolean;
  isRecommended: boolean;
  night: boolean;
  onSelect: (id: RegionId) => void;
  onHover: (id: RegionId | null) => void;
}

function RegionPin({ region, weather, selected, isCurrent, isRecommended, night, onSelect, onHover }: RegionPinProps) {
  const point = project(region.anchor);
  const tone = TONE_STYLES[weather.tone];
  const { t, place } = useI18n();
  const name = place.regionName(region.id);
  const label = t.map.pinLabel({
    name,
    cond: conditionLabel(weather, t),
    temp: round1(weather.temp),
    wind: round1(weather.windSpeed),
    precip: precipSummary(weather, t),
  });

  return (
    <button
      type="button"
      data-tap="off"
      aria-pressed={selected}
      aria-label={label}
      title={label}
      onClick={() => onSelect(region.id)}
      onMouseEnter={() => onHover(region.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(region.id)}
      onBlur={() => onHover(null)}
      style={{ left: pct(point.x, MAP_WIDTH), top: pct(point.y, MAP_HEIGHT) }}
      className={cn(
        'group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-[scale] duration-700 [scale:var(--pin-scale)] focus-visible:outline-none',
        selected ? 'z-20' : 'z-10 hover:z-20',
      )}
    >
      {(isCurrent || isRecommended) && (
        <span
          className={cn(
            'mb-0.5 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-extrabold shadow-sm sm:text-[10px]',
            isCurrent ? 'bg-blue-600 text-white' : 'bg-amber-400 text-amber-950',
          )}
        >
          {isCurrent ? t.map.pinCurrent : t.map.pinRecommended}
        </span>
      )}
      <span
        className={cn(
          'flex items-center gap-1 rounded-full bg-white/95 py-0.5 pl-1 pr-1.5 shadow-md transition sm:py-1 sm:pl-1.5 sm:pr-2',
          selected ? 'scale-110 ring-3 ring-slate-900' : cn('ring-2 group-hover:scale-105', tone.ring),
          'group-focus-visible:ring-sky-500',
        )}
      >
        <WeatherIcon weather={weather} night={night} className="size-4 sm:size-5" />
        <span className="text-xs font-extrabold tabular-nums text-slate-900 sm:text-sm">
          {Math.round(weather.temp)}°
        </span>
        <span className="hidden text-[11px] font-semibold tabular-nums text-slate-500 md:inline">
          {round1(weather.windSpeed)}m/s
        </span>
        <Cctv aria-hidden className="hidden size-3.5 text-rose-500 md:block" />
      </span>
      <span className="mt-0.5 whitespace-nowrap rounded-md bg-white/80 px-1 text-[10px] font-bold text-slate-800 backdrop-blur-sm sm:text-xs">
        {name}
      </span>
    </button>
  );
}
