import { useId, type ReactNode } from 'react';
import type { DerivedWeather } from '../types/weather';
import { useI18n } from '../i18n/context';

/**
 * API 키 없이도 동작하는 ‘시뮬레이션 CCTV 화면’.
 * 기상청 수치(하늘상태·강수·풍속·습도)를 그대로 그림으로 옮겨, 실제 CCTV에서 무엇을 확인해야 하는지 보여줍니다.
 * 실제 영상이 아니므로 화면에 항상 ‘시뮬레이션’ 표시를 함께 둡니다.
 */

export type SceneKind = 'coast' | 'oreum' | 'forest' | 'town' | 'road';

type Cover = 'clear' | 'partly' | 'overcast' | 'rain' | 'snow';

const W = 640;
const H = 360;

function coverOf(weather: DerivedWeather): Cover {
  if (weather.condition === 'snow') return 'snow';
  if (weather.condition === 'rain') return 'rain';
  if (weather.sky === 'overcast') return 'overcast';
  if (weather.sky === 'partlyCloudy') return 'partly';
  return 'clear';
}

const SKY_DAY: Record<Cover, readonly [string, string]> = {
  clear: ['#38bdf8', '#e0f2fe'],
  partly: ['#60a5fa', '#e0f2fe'],
  overcast: ['#94a3b8', '#e2e8f0'],
  rain: ['#475569', '#94a3b8'],
  snow: ['#a3b1c4', '#eef2f7'],
};

const SKY_NIGHT: Record<Cover, readonly [string, string]> = {
  clear: ['#020617', '#1e293b'],
  partly: ['#0f172a', '#334155'],
  overcast: ['#1e293b', '#475569'],
  rain: ['#0f172a', '#334155'],
  snow: ['#1e293b', '#64748b'],
};

interface Palette {
  sky: readonly [string, string];
  sea: string;
  grass: string;
  grassDark: string;
  sand: string;
  rock: string;
  road: string;
  hill: string;
  cloud: string;
  cloudShade: string;
}

function paletteOf(cover: Cover, night: boolean, month: number): Palette {
  const winter = month === 12 || month <= 2;
  const wet = cover === 'rain';
  const snow = cover === 'snow';
  const dim = cover === 'overcast' || wet || snow;
  return {
    sky: night ? SKY_NIGHT[cover] : SKY_DAY[cover],
    sea: cover === 'clear' ? '#0ea5e9' : cover === 'partly' ? '#0284c7' : wet ? '#475569' : '#64748b',
    grass: snow ? '#f1f5f9' : winter ? '#a3a46a' : wet ? '#4d7c0f' : '#65a30d',
    grassDark: snow ? '#cbd5e1' : winter ? '#6b6e3d' : '#3f6212',
    sand: wet ? '#cbbd8f' : '#fde68a',
    rock: '#1f2937',
    road: wet ? '#2b3440' : '#4b5563',
    hill: snow ? '#e2e8f0' : dim ? '#64748b' : '#4d7c0f',
    cloud: night ? '#334155' : wet ? '#64748b' : dim ? '#cbd5e1' : '#ffffff',
    cloudShade: night ? '#1e293b' : wet ? '#475569' : dim ? '#94a3b8' : '#e2e8f0',
  };
}

const CLOUD_COUNT: Record<Cover, number> = { clear: 1, partly: 3, overcast: 5, rain: 6, snow: 5 };

interface SkyCamSceneProps {
  scene: SceneKind;
  weather: DerivedWeather;
  night: boolean;
  month: number;
  className?: string;
}

export function SkyCamScene({ scene, weather, night, month, className }: SkyCamSceneProps) {
  const { t } = useI18n();
  const uid = `cam${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const url = (name: string) => `url(#${uid}-${name})`;
  const cover = coverOf(weather);
  const palette = paletteOf(cover, night, month);
  const wind = weather.windSpeed;
  const heavy = weather.rain1h >= 3 || wind >= 12;
  const haze = cover === 'rain' ? 0.55 : weather.humidity >= 90 ? 0.45 : weather.humidity >= 80 ? 0.25 : 0;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={t.cctv.sim.sceneAria}>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.sky[0]} />
          <stop offset="1" stopColor={palette.sky[1]} />
        </linearGradient>
        <radialGradient id={`${uid}-sun`}>
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset="0.35" stopColor="#fde047" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f5f9" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f1f5f9" stopOpacity="1" />
          <stop offset="1" stopColor="#f1f5f9" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${uid}-waves`} width="60" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6 q7.5 -5 15 0 t15 0 t15 0 t15 0" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.4" />
        </pattern>
        <pattern id={`${uid}-rain`} width="24" height="48" patternUnits="userSpaceOnUse">
          <path d="M12 0 L12 18" stroke="#e2e8f0" strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M3 26 L3 40" stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M20 30 L20 44" stroke="#e2e8f0" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
        </pattern>
        <pattern id={`${uid}-snow`} width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="10" r="2.2" fill="#ffffff" />
          <circle cx="28" cy="28" r="1.6" fill="#ffffff" fillOpacity="0.9" />
          <circle cx="34" cy="6" r="1.2" fill="#ffffff" fillOpacity="0.8" />
          <circle cx="16" cy="34" r="1.3" fill="#ffffff" fillOpacity="0.85" />
        </pattern>
      </defs>

      {/* 하늘 */}
      <rect width={W} height={H} fill={url('sky')} />
      {night && (cover === 'clear' || cover === 'partly') && <Stars />}
      {!night && (cover === 'clear' || cover === 'partly') && (
        <g>
          <circle cx="515" cy="72" r="70" fill={url('sun')} className="motion-safe:animate-sun-pulse" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          <circle cx="515" cy="72" r="22" fill="#fef08a" />
        </g>
      )}
      {night && (cover === 'clear' || cover === 'partly') && (
        <g>
          <circle cx="515" cy="68" r="17" fill="#e2e8f0" />
          <circle cx="523" cy="62" r="15" fill={palette.sky[0]} />
        </g>
      )}

      {/* 구름 */}
      {(cover === 'overcast' || cover === 'rain' || cover === 'snow') && (
        <rect width={W} height="120" fill={palette.cloudShade} opacity={cover === 'rain' ? 0.75 : 0.45} />
      )}
      {Array.from({ length: CLOUD_COUNT[cover] }, (_, index) => (
        <g
          key={index}
          className="motion-safe:animate-cloud-drift"
          style={{
            // 애니메이션이 꺼진 환경(동작 줄이기)에서는 이 위치에 고정
            transform: `translateX(${70 + ((index * 113) % 520)}px)`,
            animationDuration: `${46 + index * 11 - Math.min(wind, 12) * 2}s`,
            animationDelay: `-${index * 13 + 4}s`,
          }}
        >
          <CloudShape
            y={30 + ((index * 37) % 110)}
            scale={0.8 + ((index * 3) % 5) * 0.12}
            fill={palette.cloud}
            shade={palette.cloudShade}
          />
        </g>
      ))}

      {/* 지형 */}
      <Ground scene={scene} palette={palette} cover={cover} wavesFill={url('waves')} />

      {/* 밤에는 지면을 어둡게, 창문·가로등은 그 위에 */}
      {night && <rect y="150" width={W} height={H - 150} fill="#020617" opacity="0.45" />}
      {night && scene === 'town' && <TownLights />}
      {night && scene === 'road' && <RoadLights />}

      {/* 바람: 깃발 */}
      <WindFlag wind={wind} />

      {/* 안개·연무 */}
      {haze > 0 && <rect y="110" width={W} height="160" fill={url('haze')} opacity={haze} />}

      {/* 비·눈 */}
      {cover === 'rain' && (
        <g transform={`skewX(${-Math.min(wind * 1.6, 24).toFixed(1)})`} opacity={night ? 0.7 : 1}>
          <rect x="-240" y="-60" width={W + 480} height={H + 120} fill={url('rain')} className="motion-safe:animate-cam-rain" />
          {heavy && (
            <g transform="scale(1.5)">
              <rect
                x="-200"
                y="-60"
                width={W + 200}
                height={H}
                fill={url('rain')}
                opacity="0.7"
                className="motion-safe:animate-cam-rain"
                style={{ animationDuration: '0.28s' }}
              />
            </g>
          )}
        </g>
      )}
      {cover === 'snow' && (
        <g>
          <rect x="-40" y="-60" width={W + 80} height={H + 120} fill={url('snow')} className="motion-safe:animate-cam-snow" />
          <g transform="scale(1.6)">
            <rect
              x="-40"
              y="-60"
              width={W}
              height={H}
              fill={url('snow')}
              opacity="0.8"
              className="motion-safe:animate-cam-snow"
              style={{ animationDuration: '3s' }}
            />
          </g>
        </g>
      )}
      {cover === 'rain' && <rect width={W} height={H} fill="#0f172a" opacity="0.12" />}
    </svg>
  );
}

/* ───────── 장면 요소 ───────── */

function CloudShape({ y, scale, fill, shade }: { y: number; scale: number; fill: string; shade: string }) {
  return (
    <g transform={`translate(0 ${y}) scale(${scale.toFixed(2)})`}>
      <ellipse cx="0" cy="14" rx="62" ry="18" fill={shade} />
      <ellipse cx="-26" cy="4" rx="30" ry="20" fill={fill} />
      <ellipse cx="12" cy="-6" rx="36" ry="28" fill={fill} />
      <ellipse cx="44" cy="8" rx="26" ry="16" fill={fill} />
    </g>
  );
}

function Stars() {
  const stars = [
    [60, 40],
    [140, 80],
    [220, 30],
    [300, 64],
    [380, 24],
    [430, 96],
    [590, 40],
    [250, 110],
    [90, 120],
  ] as const;
  return (
    <g fill="#f8fafc">
      {stars.map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r={index % 3 === 0 ? 1.6 : 1.1} opacity={0.6 + (index % 3) * 0.15} />
      ))}
    </g>
  );
}

interface GroundProps {
  scene: SceneKind;
  palette: Palette;
  cover: Cover;
  wavesFill: string;
}

function Ground({ scene, palette, cover, wavesFill }: GroundProps) {
  const wet = cover === 'rain';
  switch (scene) {
    case 'coast':
      return (
        <g>
          <path d="M60 198 q40 -24 86 0 z" fill={palette.hill} opacity="0.55" />
          <rect y="196" width={W} height="110" fill={palette.sea} />
          <rect y="196" width={W} height="6" fill="#0f172a" opacity="0.15" />
          <rect x="-60" y="206" width={W + 120} height="96" fill={wavesFill} className="motion-safe:animate-cam-wave" />
          <path d="M0 302 C120 284 250 296 360 290 C470 284 560 296 640 288 L640 360 L0 360 Z" fill={palette.sand} />
          <path d="M0 300 C120 282 250 294 360 288 C470 282 560 294 640 286" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="3" />
          <path d="M410 304 q20 -24 48 -9 q18 -15 36 2 l12 16 z" fill={palette.rock} />
          <ellipse cx="120" cy="322" rx="40" ry="11" fill={palette.rock} opacity="0.9" />
          <ellipse cx="560" cy="336" rx="30" ry="8" fill={palette.rock} opacity="0.85" />
        </g>
      );
    case 'oreum':
      return (
        <g>
          <path d="M0 232 Q140 198 260 220 T520 208 T640 216 L640 360 L0 360 Z" fill={palette.hill} opacity="0.5" />
          <path d="M-20 360 L-20 292 Q120 152 300 170 Q420 182 520 252 Q590 292 660 302 L660 360 Z" fill={palette.grass} />
          <path d="M-20 360 L-20 320 Q200 250 420 300 Q540 326 660 330 L660 360 Z" fill={palette.grassDark} opacity="0.55" />
          <path d="M150 360 Q210 262 300 174" stroke="#e7e5e4" strokeOpacity="0.85" strokeWidth="5" fill="none" strokeDasharray="10 8" />
          {cover !== 'snow' && (
            <g stroke="#f5f5dc" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
              {[440, 470, 500, 530, 560, 590, 620].map((x, index) => (
                <path key={x} d={`M${x} 352 q${4 + (index % 3)} -22 ${10 + (index % 2) * 4} -34`} fill="none" />
              ))}
            </g>
          )}
        </g>
      );
    case 'forest':
      return (
        <g>
          <rect y="150" width={W} height={H - 150} fill={palette.grassDark} />
          {Array.from({ length: 16 }, (_, index) => {
            const x = index * 42 - 10;
            const h = 70 + ((index * 29) % 50);
            return <path key={index} d={`M${x} 236 L${x + 22} ${236 - h} L${x + 44} 236 Z`} fill="#14532d" opacity="0.85" />;
          })}
          <rect y="234" width={W} height={H - 234} fill={palette.grassDark} />
          <path d="M262 360 L378 360 L334 232 L314 232 Z" fill={wet ? '#78716c' : '#a8a29e'} />
          {[
            [40, 380],
            [120, 330],
            [520, 340],
            [600, 390],
          ].map(([x, h]) => (
            <g key={x}>
              <rect x={x - 7} y={360 - h * 0.45} width="14" height={h * 0.45} fill="#3f2a1e" />
              <path d={`M${x - 48} ${360 - h * 0.35} L${x} ${360 - h} L${x + 48} ${360 - h * 0.35} Z`} fill="#166534" />
            </g>
          ))}
        </g>
      );
    case 'town':
      return (
        <g>
          <path d="M0 178 Q320 72 640 178 L640 212 L0 212 Z" fill={palette.hill} opacity="0.5" />
          {BUILDINGS.map(([x, w, h], index) => (
            <g key={index}>
              <rect x={x} y={292 - h} width={w} height={h} fill={index % 2 ? '#cbd5e1' : '#e2e8f0'} />
              <rect x={x} y={292 - h} width={w} height="6" fill="#94a3b8" />
            </g>
          ))}
          <rect y="290" width={W} height="70" fill={palette.road} />
          <g fill="#f8fafc" opacity="0.8">
            {[20, 120, 220, 320, 420, 520, 620].map((x) => (
              <rect key={x} x={x} y="322" width="50" height="5" />
            ))}
          </g>
          {wet && <ReflectionStreaks y={300} />}
        </g>
      );
    case 'road':
      return (
        <g>
          <path d="M0 222 Q160 196 320 208 T640 214 L640 262 L0 262 Z" fill={palette.hill} opacity="0.5" />
          <rect y="214" width={W} height={H - 214} fill={palette.grass} />
          <path d="M30 360 L302 214 L338 214 L610 360 Z" fill={palette.road} />
          <path d="M30 360 L302 214 M610 360 L338 214" stroke="#f8fafc" strokeOpacity="0.85" strokeWidth="3" />
          <g fill="#facc15">
            {[0, 1, 2, 3, 4].map((index) => {
              const t = index / 5;
              const y1 = 218 + t * t * 142;
              const y2 = y1 + 6 + t * 18;
              const w = 1.5 + t * 4;
              return <path key={index} d={`M${320 - w} ${y1} L${320 + w} ${y1} L${320 + w * 1.3} ${y2} L${320 - w * 1.3} ${y2} Z`} />;
            })}
          </g>
          {/* 돌담 */}
          <g fill="#374151">
            {Array.from({ length: 9 }, (_, index) => (
              <ellipse key={index} cx={10 + index * 26} cy={300 - index * 9} rx={14 - index * 0.8} ry={8 - index * 0.5} />
            ))}
          </g>
          {wet && <ReflectionStreaks y={292} />}
        </g>
      );
  }
}

const BUILDINGS: ReadonlyArray<readonly [x: number, w: number, h: number]> = [
  [0, 70, 90],
  [78, 56, 130],
  [142, 80, 70],
  [230, 60, 150],
  [298, 90, 100],
  [396, 54, 120],
  [458, 84, 80],
  [550, 90, 140],
];

function TownLights() {
  const windows: ReactNode[] = [];
  BUILDINGS.forEach(([x, w, h], index) => {
    for (let row = 0; row < Math.floor(h / 26); row += 1) {
      for (let col = 0; col < Math.floor(w / 20); col += 1) {
        if ((index + row * 3 + col) % 3 === 0) continue;
        windows.push(<rect key={`${index}-${row}-${col}`} x={x + 6 + col * 20} y={292 - h + 14 + row * 26} width="9" height="11" />);
      }
    }
  });
  return (
    <g fill="#fde68a" opacity="0.85">
      {windows}
    </g>
  );
}

function RoadLights() {
  return (
    <g>
      <circle cx="420" cy="300" r="4" fill="#fef9c3" />
      <circle cx="438" cy="300" r="4" fill="#fef9c3" />
      <path d="M416 300 L330 360 L520 360 Z" fill="#fef9c3" opacity="0.12" />
    </g>
  );
}

function ReflectionStreaks({ y }: { y: number }) {
  return (
    <g stroke="#e2e8f0" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round">
      {[80, 190, 300, 420, 530].map((x) => (
        <path key={x} d={`M${x} ${y + 8} L${x} ${y + 40}`} />
      ))}
    </g>
  );
}

/** 풍속에 따라 처지거나(무풍) 팽팽하게 펄럭이는(강풍) 깃발 — CCTV에서 바람을 가늠하는 단서 */
function WindFlag({ wind }: { wind: number }) {
  const poleX = 58;
  const top = 196;
  let flag: string;
  let duration: string | null;
  if (wind < 2) {
    flag = `M${poleX + 2} ${top} L${poleX + 9} ${top + 2} L${poleX + 7} ${top + 38} L${poleX + 2} ${top + 34} Z`;
    duration = null;
  } else if (wind < 7) {
    flag = `M${poleX + 2} ${top} L${poleX + 42} ${top + 12} L${poleX + 2} ${top + 24} Z`;
    duration = '0.9s';
  } else {
    flag = `M${poleX + 2} ${top} L${poleX + 56} ${top + 5} L${poleX + 2} ${top + 20} Z`;
    duration = wind >= 12 ? '0.25s' : '0.4s';
  }
  return (
    <g>
      <rect x={poleX - 1.5} y={top - 4} width="3" height="140" fill="#e5e7eb" />
      <circle cx={poleX} cy={top - 5} r="3" fill="#e5e7eb" />
      <path
        d={flag}
        fill="#f97316"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="1"
        className={duration ? 'motion-safe:animate-flag' : undefined}
        style={
          duration
            ? { animationDuration: duration, transformBox: 'view-box', transformOrigin: `${poleX}px ${top + 10}px` }
            : undefined
        }
      />
    </g>
  );
}
