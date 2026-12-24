import { PlaceName } from './PlaceName';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Car, CloudOff, Flame, Navigation2, PartyPopper, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { REGIONS, type LatLng, type Region } from '../data/jeju';
import type { UserLocation } from '../hooks/useUserLocation';
import { ROUGH_M, type SunnyRoute } from '../lib/userLocation';
import type { Point } from '../data/jejuGeo';
import { geoToImage } from '../data/jejuMapFit';
import { STRONG_WIND_MS } from '../lib/weatherLogic';
import { useI18n } from '../i18n/context';
import { conditionLabel, pinLabel } from '../i18n/labels';
import { MAP_TONE_COLORS } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { withBase } from '../lib/basePath';
import { WeatherIcon } from './WeatherIcon';
import { NIGHT_SPOTS } from '../data/nightSpots';
import { NIGHT_CATEGORY_LIGHT } from '../lib/nightColors';
import type { Festival } from '../services/festivals';
import type { CctvGroup, JejuCctv } from '../data/jejuCctv';

export interface MapRoute {
  from: RegionId;
  to: RegionId;
  minutes: number;
}

export interface JejuMapProps {
  /** 날씨를 받지 못했으면 null (권역 이름만 표시) */
  regions: Record<RegionId, DerivedWeather> | null;
  selectedId: RegionId;
  currentId: RegionId;
  recommendedId: RegionId | null;
  route: MapRoute | null;
  night: boolean;
  onSelect: (id: RegionId) => void;
  /** 사용자 위치 (빨간 점) */
  userLocation?: UserLocation | null;
  /** 내 위치 → 가장 가까운 맑은 관광지 */
  sunnyRoute?: SunnyRoute | null;
  /** 내 위치를 가운데로 확대 */
  zoomed?: boolean;
  /** 🌙 밤 여행 모드: 그림을 어둡게 + 야간 관광지 불빛 */
  nightTrip?: boolean;
  /** 🎉 행사·축제 핀 (위치가 있는 것만) */
  festivals?: readonly Festival[];
  selectedFestivalId?: string | null;
  onFestivalSelect?: (festival: Festival) => void;
  /** 위성지도의 CCTV 표시에서 영상 카메라를 눌렀을 때 */
  onOpenCamera?: (cam: JejuCctv) => void;
  /** CCTV 점을 보일 지역. null이면 끔 */
  cameraGroup?: CctvGroup | 'all' | null;
  onToggleCameras?: () => void;
}

/* ───────── 지도 그림과 좌표 ─────────
 * 지도 바탕은 3D 일러스트 한 장(public/map/jeju-weather-map-v2.webp, 1635×962 — 그림 속 ‘GPS 테스트 위치’ 단추는 지움)입니다.
 * 그림 속에 글자·숫자가 그려져 있어서, 그 자리마다 실시간 날씨 표를 정확히 덮어 씌웁니다.
 * 아래 좌표는 모두 그림의 픽셀 좌표입니다.
 */
const IMG_W = 1635;
const IMG_H = 962;
const MAP_IMAGE = withBase('map/jeju-weather-map-v2.webp');

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 그림 속 권역 표(날씨 알약 · 이름표)가 그려진 자리 — 실시간 표가 이 자리를 덮습니다 */
const REGION_SLOTS: Record<RegionId, { badge: Box; label: Box; tag?: Box; dot: Point }> = {
  'jeju-city': { badge: { x0: 724, y0: 122, x1: 956, y1: 234 }, label: { x0: 736, y0: 230, x1: 946, y1: 292 }, dot: { x: 790, y: 312 } },
  'aewol-hallim': { badge: { x0: 254, y0: 262, x1: 501, y1: 376 }, label: { x0: 279, y0: 374, x1: 491, y1: 438 }, dot: { x: 342, y: 460 } },
  hallasan: { badge: { x0: 702, y0: 332, x1: 964, y1: 444 }, label: { x0: 724, y0: 438, x1: 954, y1: 501 }, dot: { x: 843, y: 520 } },
  'seongsan-gujwa': { badge: { x0: 1234, y0: 162, x1: 1468, y1: 272 }, label: { x0: 1259, y0: 266, x1: 1461, y1: 328 }, dot: { x: 1370, y: 342 } },
  'pyoseon-namwon': { badge: { x0: 1129, y0: 476, x1: 1358, y1: 582 }, label: { x0: 1149, y0: 574, x1: 1346, y1: 638 }, dot: { x: 1252, y: 650 } },
  'seogwipo-jungmun': {
    tag: { x0: 469, y0: 544, x1: 676, y1: 619 },
    badge: { x0: 419, y0: 611, x1: 696, y1: 729 },
    label: { x0: 426, y0: 724, x1: 689, y1: 798 },
    dot: { x: 508, y: 820 },
  },
};

/** 그림 속 권역 경계(섬 윗면). 한라산 타원과 겹치는 안쪽은 가림판(mask)으로 뺍니다 */
const ZONE_POLYGONS: Record<Exclude<RegionId, 'hallasan'>, string> = {
  'aewol-hallim':
    'M765,465 L665,335 L610,290 L553,236 L430,251 L330,271 L256,321 L201,391 L141,471 L78,569 L102,582 L300,545 L470,505 Z',
  'jeju-city':
    'M765,465 L665,335 L610,290 L553,236 L640,206 L740,176 L850,161 L960,151 L1050,141 L1150,137 L1120,210 L1080,280 L1030,340 Z',
  'seongsan-gujwa':
    'M765,465 L1030,340 L1080,280 L1120,210 L1150,137 L1260,130 L1360,147 L1438,187 L1497,236 L1541,286 L1556,322 L1551,380 L1517,429 L1468,464 L1430,484 L1340,455 L1250,440 L1120,400 L1040,348 Z',
  'pyoseon-namwon':
    'M765,465 L1040,348 L1120,400 L1250,440 L1340,455 L1430,484 L1438,502 L1441,560 L1417,618 L1358,657 L1250,677 L1150,687 L1000,703 L965,640 L935,595 Z',
  'seogwipo-jungmun':
    'M765,465 L935,595 L965,640 L1000,703 L900,767 L800,792 L700,806 L600,807 L520,802 L430,787 L332,757 L233,717 L153,667 L94,617 L102,582 L300,545 L470,505 Z',
};
const OUTER_IDS = Object.keys(ZONE_POLYGONS) as Exclude<RegionId, 'hallasan'>[];
/** 한라산 숲 (그림 속 타원) */
const HALLA = { cx: 765, cy: 465, rx: 302, ry: 142, rotate: -7 };
const HALLA_TRANSFORM = `rotate(${HALLA.rotate} ${HALLA.cx} ${HALLA.cy})`;

/** 그림 속 ‘현재 위치’ 표시와 ‘약 45분’ 표는 실제 값이 아니라서 구름으로 가립니다 */
const COVER_CLOUDS: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [
    [1213, 446, 176, 60],
    [1090, 452, 62, 44],
    [1094, 392, 54, 46],
    [1140, 404, 74, 58],
    [1212, 378, 84, 66],
    [1292, 392, 80, 60],
    [1350, 430, 58, 48],
    [1250, 470, 110, 40],
  ],
  [
    [934, 698, 176, 42],
    [800, 694, 52, 36],
    [866, 664, 66, 46],
    [946, 648, 78, 54],
    [1028, 668, 64, 44],
    [1080, 696, 50, 34],
  ],
];

/** 확대 배율. 위치 표는 같은 비율로 줄여 글자 크기는 그대로 둡니다 */
const ZOOM = 2;

interface CurveOptions {
  /** 곡선의 시작·끝을 얼마나 잘라 낼지 (0~1) */
  t0: number;
  t1: number;
  /** 휘는 정도 (직선 길이 대비) · 최대값(그림 단위) */
  bulge: number;
  maxBulge: number;
}

/**
 * 출발지 → 목적지 2차 베지어 곡선. 한라산(섬 중앙)을 가로지르지 않도록 바깥쪽으로 휘게 하고,
 * 양 끝은 표와 겹치지 않게 조금씩 잘라 냅니다.
 */
function routeGeometry(a: Point, b: Point, options: CurveOptions = { t0: 0.12, t1: 0.86, bulge: 0.28, maxBulge: 180 }) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  let nx = -dy / length;
  let ny = dx / length;
  if (nx * (mid.x - HALLA.cx) + ny * (mid.y - HALLA.cy) < 0) {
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

/** 위치가 바뀌면 점이 순간이동하지 않고 미끄러지듯 옮겨 가게 (움직임 줄이기 설정이면 바로) */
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
  nightTrip = false,
  festivals = [],
  selectedFestivalId = null,
  onFestivalSelect,
}: JejuMapProps) {
  const { t, place, lang } = useI18n();
  const uid = `jm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const ref = (name: string) => `url(#${uid}-${name})`;
  const [hoveredId, setHoveredId] = useState<RegionId | null>(null);

  const me = useGlidingPosition(userLocation?.position ?? null);
  const mePoint = me ? geoToImage(me) : null;
  const sunPoint = sunnyRoute ? geoToImage(sunnyRoute.spot.position) : null;
  // 내 위치 → 맑은 곳: 점에서 바로 출발해 해 표시 직전에서 화살표로 끝남 (아주 가까우면 선 없이 해 표시만)
  const meLength = mePoint && sunPoint ? Math.hypot(sunPoint.x - mePoint.x, sunPoint.y - mePoint.y) : 0;
  const meGeometry =
    mePoint && sunPoint && meLength > 50
      ? routeGeometry(mePoint, sunPoint, { t0: 0, t1: 1 - Math.min(0.4, 42 / meLength), bulge: 0.12, maxBulge: 100 })
      : null;

  // 내 위치 경로가 있으면 권역 간 추천 경로는 겹치지 않게 숨김
  const geometry =
    route && !(mePoint && sunPoint) ? routeGeometry(REGION_SLOTS[route.from].dot, REGION_SLOTS[route.to].dot) : null;

  // 확대: 내 위치가 가운데 오도록 옮기되 지도 바깥(빈 곳)이 보이지 않게 가장자리에서 멈춤
  const focus = zoomed && mePoint ? { x: (mePoint.x / IMG_W) * 100, y: (mePoint.y / IMG_H) * 100 } : null;
  const clampShift = (value: number) => Math.min(0, Math.max(1 - ZOOM, value));
  const zoomStyle = {
    transform: focus
      ? `translate(${clampShift(0.5 - (ZOOM * focus.x) / 100) * 100}%, ${clampShift(0.5 - (ZOOM * focus.y) / 100) * 100}%) scale(${ZOOM})`
      : 'none',
    '--pin-scale': focus ? 1 / ZOOM : 1,
  } as CSSProperties;

  // 오차가 크면 실제로 있을 수 있는 범위를 원으로 (그림의 가로·세로 축척이 달라 타원이 됨)
  const roughKm = userLocation && userLocation.accuracy > ROUGH_M ? userLocation.accuracy / 1000 : 0;
  const kmEdge = me && roughKm ? geoToImage([me[0] + roughKm / 111.2, me[1] + roughKm / (111.2 * Math.cos((me[0] * Math.PI) / 180))]) : null;

  const halla = regions?.hallasan;
  const isActive = (id: RegionId) => id === selectedId || id === hoveredId;
  const zoneHandlers = (id: RegionId) => ({
    onClick: () => onSelect(id),
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () => setHoveredId(null),
  });
  const outline = selectedId === 'hallasan' ? null : ZONE_POLYGONS[selectedId];
  const selectColor = nightTrip ? '#fde68a' : '#ffffff';
  const noHalla = `url(#${uid}-no-halla)`;

  return (
    <div className="@container relative w-full select-none overflow-hidden" style={{ aspectRatio: `${IMG_W} / ${IMG_H}` }}>
      <div
        className="absolute inset-0 origin-top-left transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={zoomStyle}
      >
        <svg viewBox={`0 0 ${IMG_W} ${IMG_H}`} className="absolute inset-0 size-full" role="img" aria-label={t.map.aria}>
          <defs>
            <pattern id={`${uid}-rain`} width="26" height="26" patternUnits="userSpaceOnUse">
              <path d="M18 3 L13 16" stroke="#e0f2fe" strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" />
            </pattern>
            <pattern id={`${uid}-rain-heavy`} width="26" height="26" patternUnits="userSpaceOnUse">
              <path d="M18 2 L11 18" stroke="#e0f2fe" strokeOpacity="0.85" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M6 11 L3 19" stroke="#e0f2fe" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
            </pattern>
            <pattern id={`${uid}-snow`} width="36" height="36" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="10" r="3" fill="#ffffff" />
              <circle cx="26" cy="24" r="2.3" fill="#ffffff" fillOpacity="0.9" />
            </pattern>
            <pattern id={`${uid}-wind`} width="98" height="40" patternUnits="userSpaceOnUse">
              <path d="M6 13 q16 -8 32 0 t32 0" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M48 31 q13 -6 26 0" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
            </pattern>
            <radialGradient id={`${uid}-sun`}>
              <stop offset="0" stopColor="#fef3c7" stopOpacity="0.8" />
              <stop offset="0.55" stopColor="#fcd34d" stopOpacity="0.35" />
              <stop offset="1" stopColor="#fcd34d" stopOpacity="0" />
            </radialGradient>
            <filter id={`${uid}-soft`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
            <filter id={`${uid}-glow`} x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            {/* 구름: 위는 하얗고 아래는 살짝 그늘 */}
            <linearGradient id={`${uid}-cloud-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#f4f8fc" />
              <stop offset="1" stopColor="#c9d9ea" />
            </linearGradient>
            <linearGradient id={`${uid}-cloud-night`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#94a3b8" />
              <stop offset="1" stopColor="#475569" />
            </linearGradient>
            <filter id={`${uid}-cloud`} x="-20%" y="-30%" width="140%" height="160%">
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
            <filter id={`${uid}-cloud-shadow`} x="-20%" y="-30%" width="140%" height="160%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
            {/* 권역 색을 칠할 때 한라산 숲은 빼기 */}
            <mask id={`${uid}-no-halla`} maskUnits="userSpaceOnUse" x="0" y="0" width={IMG_W} height={IMG_H}>
              <rect width={IMG_W} height={IMG_H} fill="#ffffff" />
              <ellipse cx={HALLA.cx} cy={HALLA.cy} rx={HALLA.rx} ry={HALLA.ry} transform={HALLA_TRANSFORM} fill="#000000" />
            </mask>
            {OUTER_IDS.map((id) => (
              <clipPath key={id} id={`${uid}-zone-${id}`}>
                <path d={ZONE_POLYGONS[id]} />
              </clipPath>
            ))}
            <clipPath id={`${uid}-zone-hallasan`}>
              <ellipse cx={HALLA.cx} cy={HALLA.cy} rx={HALLA.rx} ry={HALLA.ry} transform={HALLA_TRANSFORM} />
            </clipPath>
            <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#ffffff" />
            </marker>
          </defs>

          {/* 바탕 그림 (밤 여행이면 어둡게) */}
          <image
            href={MAP_IMAGE}
            width={IMG_W}
            height={IMG_H}
            preserveAspectRatio="none"
            style={nightTrip ? { filter: 'brightness(0.42) saturate(0.75) hue-rotate(8deg)' } : undefined}
          />
          {nightTrip && <rect width={IMG_W} height={IMG_H} fill="#0b1a46" fillOpacity="0.35" style={{ mixBlendMode: 'multiply' }} />}
          {nightTrip && <Stars />}

          {/* 실시간 날씨로 권역 색 바꾸기: 그림의 산·들 명암은 그대로 두고 색만 (color 혼합) */}
          <g mask={noHalla} pointerEvents="none">
            <g filter={ref('soft')} style={{ mixBlendMode: 'color' }} opacity={nightTrip ? 0.7 : 0.92}>
              {regions && OUTER_IDS.map((id) => (
                <path key={id} d={ZONE_POLYGONS[id]} fill={MAP_TONE_COLORS[regions[id].tone][1]} />
              ))}
            </g>
          </g>
          {halla && halla.tone !== 'cloudy' && (
            <ellipse
              cx={HALLA.cx}
              cy={HALLA.cy}
              rx={HALLA.rx}
              ry={HALLA.ry}
              transform={HALLA_TRANSFORM}
              fill={MAP_TONE_COLORS[halla.tone][1]}
              opacity="0.3"
              filter={ref('soft')}
              style={{ mixBlendMode: 'color' }}
              pointerEvents="none"
            />
          )}

          {/* 고르거나 가리킨 권역은 살짝 밝게 */}
          <g fill="#ffffff" fillOpacity={nightTrip ? 0.08 : 0.14} pointerEvents="none">
            {OUTER_IDS.filter(isActive).map((id) => (
              <path key={id} d={ZONE_POLYGONS[id]} mask={noHalla} />
            ))}
            {isActive('hallasan') && (
              <ellipse cx={HALLA.cx} cy={HALLA.cy} rx={HALLA.rx} ry={HALLA.ry} transform={HALLA_TRANSFORM} />
            )}
          </g>

          {/* 비·눈·바람 효과 */}
          {regions && OUTER_IDS.map((id) => (
            <ZoneFx key={id} weather={regions[id]} clip={ref(`zone-${id}`)} anchor={REGION_SLOTS[id].dot} patternRef={ref} night={night} />
          ))}
          {halla && <ZoneFx weather={halla} clip={ref('zone-hallasan')} anchor={REGION_SLOTS.hallasan.dot} patternRef={ref} night={night} />}

          {/* 고른 권역: 빛나는 테두리 */}
          <g fill="none" stroke={selectColor} strokeLinejoin="round" pointerEvents="none">
            {outline ? (
              <g mask={noHalla}>
                <path d={outline} strokeWidth="18" strokeOpacity="0.5" filter={ref('soft')} />
                <path d={outline} strokeWidth="5" strokeOpacity="0.95" />
              </g>
            ) : (
              <g transform={HALLA_TRANSFORM}>
                <ellipse cx={HALLA.cx} cy={HALLA.cy} rx={HALLA.rx} ry={HALLA.ry} strokeWidth="18" strokeOpacity="0.5" filter={ref('soft')} />
                <ellipse cx={HALLA.cx} cy={HALLA.cy} rx={HALLA.rx} ry={HALLA.ry} strokeWidth="5" strokeOpacity="0.95" />
              </g>
            )}
          </g>

          {/* 누르는 영역 (보이지 않음) */}
          <g fill="#000000" fillOpacity="0">
            {OUTER_IDS.map((id) => (
              <path key={id} d={ZONE_POLYGONS[id]} className="cursor-pointer" {...zoneHandlers(id)} />
            ))}
            <ellipse
              cx={HALLA.cx}
              cy={HALLA.cy}
              rx={HALLA.rx}
              ry={HALLA.ry}
              transform={HALLA_TRANSFORM}
              className="cursor-pointer"
              {...zoneHandlers('hallasan')}
            />
          </g>

          {/* 그림 속 ‘현재 위치’·‘약 45분’ 표시 가리기 */}
          {COVER_CLOUDS.map((puffs, index) => (
            <g key={index} pointerEvents="none" aria-hidden>
              <g fill="#0f3a66" fillOpacity={nightTrip ? 0.5 : 0.28} filter={ref('cloud-shadow')} transform="translate(8 16)">
                {puffs.map(([cx, cy, rx, ry]) => (
                  <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
                ))}
              </g>
              <g fill={ref(nightTrip ? 'cloud-night' : 'cloud-fill')} filter={ref('cloud')}>
                {puffs.map(([cx, cy, rx, ry]) => (
                  <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
                ))}
              </g>
            </g>
          ))}

          {/* 🌙 야간 관광지 불빛 (번짐 + 밝은 점) */}
          {nightTrip && (
            <g pointerEvents="none">
              {NIGHT_SPOTS.filter((spot) => spot.position).map((spot, index) => {
                const p = geoToImage(spot.position!);
                const color = NIGHT_CATEGORY_LIGHT[spot.category];
                return (
                  <g key={spot.id}>
                    <title>{spot.name[lang]}</title>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="34"
                      fill={color}
                      fillOpacity="0.8"
                      filter={ref('glow')}
                      className="motion-safe:animate-pulse"
                      style={{ animationDelay: `${(index % 5) * 0.4}s` }}
                    />
                    <circle cx={p.x} cy={p.y} r="9" fill="#fffbeb" stroke={color} strokeWidth="4" />
                  </g>
                );
              })}
            </g>
          )}

          {/* 추천 이동 경로 · 내 위치 → 가장 가까운 맑은 관광지 (움직이는 점선) */}
          {geometry && <RoutePath d={geometry.d} marker={ref('arrow')} />}
          {mePoint && kmEdge && (
            <ellipse
              cx={mePoint.x}
              cy={mePoint.y}
              rx={kmEdge.x - mePoint.x}
              ry={mePoint.y - kmEdge.y}
              fill="#ef4444"
              fillOpacity="0.16"
              stroke="#ef4444"
              strokeOpacity="0.8"
              strokeWidth="4"
              strokeDasharray="14 10"
              pointerEvents="none"
            />
          )}
          {meGeometry && <RoutePath d={meGeometry.d} marker={ref('arrow')} />}
        </svg>

        {REGIONS.map((region) => (
          <RegionPin
            key={region.id}
            region={region}
            weather={regions?.[region.id] ?? null}
            selected={region.id === selectedId}
            isCurrent={region.id === currentId && !mePoint}
            isRecommended={region.id === recommendedId}
            night={night}
            nightTrip={nightTrip}
            onSelect={onSelect}
            onHover={setHoveredId}
          />
        ))}

        {/* 🎉 행사·축제: 누르면 아래 목록에서 그 행사를 펼침 */}
        {festivals.map((festival) => {
          if (!festival.position) return null;
          const p = geoToImage(festival.position);
          const active = festival.id === selectedFestivalId;
          return (
            <button
              key={festival.id}
              type="button"
              data-tap="off"
              onClick={() => onFestivalSelect?.(festival)}
              aria-label={t.festival.pin(festival.title)}
              aria-pressed={active}
              title={festival.title}
              className={cn(
                'absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full before:absolute before:-inset-[7px] before:rounded-full bg-linear-to-b from-[#f472b6] to-[#db2777] text-[#ffffff] shadow-[0_3px_10px_-1px_rgba(131,24,67,0.7)] transition-[scale,width,height] duration-300 [scale:var(--pin-scale)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]',
                active
                  ? 'z-40 size-[max(22px,4.4cqw)] ring-[2.5px] ring-[#fde68a]'
                  : 'z-30 size-[max(15px,3cqw)] ring-[1.5px] ring-[#ffffff]',
              )}
              style={{ left: pct(p.x, IMG_W), top: pct(p.y, IMG_H) }}
            >
              <PartyPopper aria-hidden className="size-[62%]" strokeWidth={2.6} />
              {active && (
                <span
                  className={cn(
                    'pointer-events-none absolute max-w-[42cqw] truncate whitespace-nowrap rounded-full px-[1.4cqw] py-[0.4cqw] text-[max(10px,2.1cqw)] font-extrabold',
                    p.y > IMG_H * 0.8 ? 'bottom-full mb-1' : 'top-full mt-1',
                    // 지도 가장자리 가까우면 이름표가 잘리지 않게 안쪽으로
                    p.x > IMG_W * 0.72 ? 'right-0' : p.x < IMG_W * 0.28 ? 'left-0' : 'left-1/2 -translate-x-1/2',
                    DARK_GLASS,
                  )}
                >
                  {festival.title}
                </span>
              )}
            </button>
          );
        })}

        {geometry && route && (
          <span
            className={cn(
              'pointer-events-none absolute z-30 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-[0.6cqw] whitespace-nowrap rounded-full px-[1.6cqw] py-[0.5cqw] text-[max(10px,2.3cqw)] font-extrabold transition-[scale] duration-700 [scale:var(--pin-scale)]',
              DARK_GLASS,
            )}
            style={{ left: pct(geometry.mid.x, IMG_W), top: pct(geometry.mid.y, IMG_H) }}
          >
            <Car aria-hidden className="size-[max(12px,2.6cqw)]" />
            {t.common.aboutMinutes(route.minutes)}
          </span>
        )}

        {/* 맑은 목적지 표시 */}
        {sunPoint && sunnyRoute && (
          <span
            aria-hidden
            className="pointer-events-none absolute z-30 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#fbbf24] text-[#451a03] shadow-[0_0_14px_rgba(251,191,36,0.9)] ring-2 ring-[#ffffff] transition-[scale] duration-700 [scale:var(--pin-scale)]"
            style={{ left: pct(sunPoint.x, IMG_W), top: pct(sunPoint.y, IMG_H) }}
          >
            <Sun className="size-4" strokeWidth={2.5} />
          </span>
        )}

        {/* 거리·시간 카드: 목적지(해 표시) 바로 아래 — 선 가운데에 두면 작은 화면에서 점선을 가립니다 */}
        {sunPoint && sunnyRoute && mePoint && (
          <span
            className={cn(
              'pointer-events-none absolute z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center whitespace-nowrap rounded-full px-1.5 py-0.5 text-2xs font-bold leading-tight transition-[scale] duration-700 [scale:var(--pin-scale)] sm:rounded-xl sm:px-2.5 sm:py-1 sm:text-2xs',
              DARK_GLASS,
            )}
            style={{
              left: pct(sunPoint.x, IMG_W),
              // 지도 아래쪽 끝이면 해 표시 위로
              top: `calc(${pct(sunPoint.y, IMG_H)} ${sunPoint.y > IMG_H * 0.78 ? '- 1.9rem * var(--pin-scale)' : '+ 1.9rem * var(--pin-scale)'})`,
            }}
          >
            <span className="hidden max-w-[9rem] items-center gap-1 font-extrabold text-[#fcd34d] sm:flex">
              <Sun aria-hidden className="size-3 shrink-0" />
              <span className="min-w-0">
                <PlaceName name={place.spot(sunnyRoute.spot.id).name} korean={place.korean.spot(sunnyRoute.spot.id)} className="text-2xs text-inherit! opacity-80" />
              </span>
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              {round1(sunnyRoute.km)}km · <Car aria-hidden className="size-3" />
              {t.common.aboutMinutes(sunnyRoute.minutes)}
            </span>
          </span>
        )}

        {/* 내 위치: 빨간 알림 표 + 퍼지는 고리 */}
        {mePoint && (
          <div
            className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 transition-[scale] duration-700 [scale:var(--pin-scale)]"
            style={{ left: pct(mePoint.x, IMG_W), top: pct(mePoint.y, IMG_H) }}
          >
            <AlertPill
              label={stripEmoji(t.map.me)}
              className={cn('absolute left-1/2 -translate-x-1/2', mePoint.y < IMG_H * 0.32 ? 'top-full mt-2' : 'bottom-full mb-2')}
            />
            <span className="relative flex size-4">
              <span className="absolute -inset-3 rounded-full border-2 border-[#ef4444]/60 motion-safe:animate-ping" />
              <span className="absolute -inset-1.5 rounded-full bg-[#ef4444]/30" />
              <span className="relative size-4 rounded-full border-[3px] border-[#ffffff] bg-[#ef4444] shadow-[0_0_10px_rgba(239,68,68,0.9),0_2px_6px_rgba(15,23,42,0.4)]" />
            </span>
          </div>
        )}
      </div>

      {/* 나침반: 그림 속 나침반 자리를 덮는 유리 구슬 */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute grid aspect-square w-[max(28px,7.8cqw)] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full leading-none',
          nightTrip ? GLASS_NIGHT : GLASS_DAY,
        )}
        style={{ left: pct(1540, IMG_W), top: pct(96, IMG_H) }}
      >
        <span className="flex flex-col items-center">
          <Navigation2 className="size-[max(12px,2.8cqw)] fill-current" strokeWidth={1.5} />
          <span className="text-[max(9px,1.9cqw)] font-black">N</span>
        </span>
      </div>
    </div>
  );
}

/* ───────── 꾸밈 요소 ───────── */

const GLASS_DAY =
  'bg-linear-to-b from-[#ffffff]/95 to-[#e8f2ff]/90 text-[#0f172a] ring-1 ring-[#ffffff] shadow-[0_6px_14px_-4px_rgba(6,47,79,0.55),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md';
const GLASS_NIGHT =
  'bg-linear-to-b from-[#1e293b]/95 to-[#0f172a]/90 text-[#f1f5f9] ring-1 ring-[#ffffff]/25 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md';
const DARK_GLASS =
  'bg-linear-to-b from-[#334155]/90 to-[#0f172a]/85 text-[#ffffff] ring-1 ring-[#ffffff]/30 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-md';

/** 문구 앞 이모지(📍 ☀️)는 아이콘으로 대신 그리므로 뗍니다 */
const stripEmoji = (text: string) => text.replace(/^[\p{Extended_Pictographic}️\s]+/u, '');

/** 빨간 알림 표 (! 현재 위치) */
function AlertPill({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-linear-to-b from-[#f87171] to-[#b91c1c] py-0.5 pl-0.5 pr-2 text-[max(10px,1.9cqw)] font-extrabold text-[#ffffff] shadow-[0_4px_12px_-2px_rgba(185,28,28,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] ring-1 ring-[#fecaca]/70',
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-[max(14px,2.3cqw)] place-items-center rounded-full bg-[#ffffff] text-[max(9px,1.6cqw)] font-black text-[#dc2626]"
      >
        !
      </span>
      {label}
    </span>
  );
}

/** 경로: 어두운 그림자 위에 흰 점선 */
function RoutePath({ d, marker }: { d: string; marker: string }) {
  return (
    <g pointerEvents="none" fill="none" strokeLinecap="round">
      <path d={d} stroke="#0f172a" strokeOpacity="0.32" strokeWidth="12" />
      <path d={d} stroke="#ffffff" strokeWidth="6" strokeDasharray="1.5 14" markerEnd={marker} className="motion-safe:animate-dash-flow" />
    </g>
  );
}

const STAR_POINTS: ReadonlyArray<readonly [number, number, number]> = [
  [700, 40, 2.6], [820, 90, 1.8], [940, 30, 2.2], [1060, 60, 1.6], [1180, 26, 2.4], [1300, 70, 1.8], [1420, 30, 2],
  [60, 210, 2], [180, 250, 1.6], [1600, 420, 2.2], [1580, 620, 1.6], [1300, 900, 2], [1060, 930, 1.6], [760, 900, 2.2],
];

function Stars() {
  return (
    <g fill="#e0e7ff" pointerEvents="none" aria-hidden>
      {STAR_POINTS.map(([x, y, r], index) => (
        <circle key={index} cx={x} cy={y} r={r * 1.5} className="motion-safe:animate-pulse" style={{ animationDelay: `${(index % 4) * 0.5}s` }} />
      ))}
    </g>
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
        r={130}
        fill={patternRef('sun')}
        className="motion-safe:animate-sun-pulse"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />,
    );
  }

  if (weather.condition === 'partlyCloudy' || weather.condition === 'overcast') {
    const opacity = weather.condition === 'overcast' ? 0.55 : 0.4;
    layers.push(
      <g key="clouds" fill="#ffffff" fillOpacity={opacity} className="motion-safe:animate-float">
        <Cloudlet x={anchor.x - 110} y={anchor.y + 40} scale={1.5} />
        <Cloudlet x={anchor.x + 100} y={anchor.y + 70} scale={1.2} />
      </g>,
    );
  }

  if (weather.condition === 'rain') {
    layers.push(
      <rect
        key="rain"
        x={-60}
        y={-90}
        width={IMG_W + 120}
        height={IMG_H + 180}
        fill={patternRef(weather.rain1h >= 3 ? 'rain-heavy' : 'rain')}
        className="motion-safe:animate-rain-pan"
      />,
    );
  }

  if (weather.condition === 'snow') {
    layers.push(
      <rect
        key="snow"
        x={-60}
        y={-90}
        width={IMG_W + 120}
        height={IMG_H + 180}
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
          x={anchor.x - 1100}
          y={anchor.y - 1100}
          width={2200}
          height={2200}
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

/* ───────── 권역 표 (그림 속 표 자리를 그대로 덮음) ───────── */

interface RegionPinProps {
  region: Region;
  weather: DerivedWeather | null;
  selected: boolean;
  isCurrent: boolean;
  isRecommended: boolean;
  night: boolean;
  nightTrip: boolean;
  onSelect: (id: RegionId) => void;
  onHover: (id: RegionId | null) => void;
}

/** 상자 자리에 놓되, 글자가 더 크면 가운데를 기준으로 넓어짐 */
const boxStyle = (box: Box): CSSProperties => ({
  left: pct((box.x0 + box.x1) / 2, IMG_W),
  top: pct((box.y0 + box.y1) / 2, IMG_H),
  minWidth: pct(box.x1 - box.x0, IMG_W),
  minHeight: pct(box.y1 - box.y0, IMG_H),
});

function RegionPin({ region, weather, selected, isCurrent, isRecommended, night, nightTrip, onSelect, onHover }: RegionPinProps) {
  const slot = REGION_SLOTS[region.id];
  const { t, place } = useI18n();
  const name = place.region(region.id).name;
  const korean = place.korean.region(region.id);
  const label = pinLabel(place.regionName(region.id), weather, t);

  const tag = isCurrent ? (
    <AlertPill label={stripEmoji(t.map.pinCurrent)} />
  ) : isRecommended ? (
    <span className="inline-flex items-center gap-[0.4cqw] whitespace-nowrap rounded-full bg-linear-to-b from-[#fff6cf] to-[#fcd34d] px-[1.2cqw] py-[0.3cqw] text-[max(10px,2.2cqw)] font-extrabold text-[#9a3412] shadow-[0_3px_10px_-2px_rgba(217,119,6,0.7),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-[#fde68a]">
      <Flame aria-hidden className="size-[max(11px,2.4cqw)] fill-[#f97316] text-[#ea580c]" />
      {stripEmoji(t.map.pinRecommended)}
    </span>
  ) : null;

  const glass = isRecommended
    ? 'bg-linear-to-b from-[#fffbeb] to-[#fde68a]/95 text-[#0f172a] shadow-[0_0_22px_rgba(251,191,36,0.85),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md'
    : nightTrip
      ? GLASS_NIGHT
      : GLASS_DAY;

  return (
    <>
      {/* 태그(추천·현재 위치): 서귀포는 그림 속 ‘추천’ 자리를 늘 덮고, 다른 권역은 표 위에 띄움 */}
      {slot.tag ? (
        <span
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 [&>*]:absolute [&>*]:inset-0 [&>*]:justify-center"
          style={boxStyle(slot.tag)}
        >
          {tag ?? (
            <span
              className={cn(
                'absolute inset-0 grid place-items-center rounded-full px-[1.2cqw] text-[max(10px,2.1cqw)] font-extrabold',
                nightTrip ? GLASS_NIGHT : GLASS_DAY,
              )}
            >
              {weather ? conditionLabel(weather, t) : name}
            </span>
          )}
        </span>
      ) : (
        tag && (
          <span
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[70%]"
            style={{ left: pct((slot.badge.x0 + slot.badge.x1) / 2, IMG_W), top: pct(slot.badge.y0, IMG_H) }}
          >
            {tag}
          </span>
        )
      )}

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
        className={cn(
          'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-[0.8cqw] rounded-[2.6cqw] px-[1cqw] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0ea5e9]',
          glass,
          selected ? cn('z-20 ring-[3px]', nightTrip ? 'ring-[#fde68a]' : 'ring-[#0f172a]') : 'z-10',
          isRecommended && !selected && 'ring-2 ring-[#fbbf24]',
        )}
        style={boxStyle(slot.badge)}
      >
        {weather ? (
          <>
            <WeatherIcon weather={weather} night={night} className="size-[max(16px,5cqw)] drop-shadow-[0_1px_1px_rgba(15,23,42,0.3)]" />
            <span className="text-[max(13px,4.4cqw)] font-black leading-none tabular-nums tracking-tight">{Math.round(weather.temp)}°</span>
          </>
        ) : (
          <CloudOff aria-hidden className="size-[max(16px,5cqw)] opacity-60" />
        )}
      </button>
      {/* 이름표: 누르면 아래 권역 영역이 눌려 같은 권역이 골라짐 */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center whitespace-nowrap rounded-[2.4cqw] px-[1cqw] leading-tight text-[max(10px,2.3cqw)] font-extrabold shadow-sm ring-1 backdrop-blur-md',
          nightTrip ? 'bg-[#0f172a]/90 text-[#e2e8f0] ring-[#ffffff]/20' : 'bg-[#f8fbff]/95 text-[#1e293b] ring-[#ffffff]',
        )}
        style={boxStyle(slot.label)}
      >
        {name}
        {korean && (
                    <span lang="ko" className="hidden text-[max(9px,1.8cqw)] font-semibold opacity-75 @lg:block">
            {korean}
          </span>
        )}
      </span>
    </>
  );
}
