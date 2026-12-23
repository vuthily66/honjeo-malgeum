import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ArrowRight, LoaderCircle, LocateFixed, MapPin, RotateCcw } from 'lucide-react';
import {
  ISLAND_PATH,
  MAP_HEIGHT,
  MAP_WIDTH,
  PUZZLE_PIECES,
  UDO_PATH,
  locateRegion,
  project,
  puzzleAt,
  snapsTo,
  type Point,
  type PuzzleId,
  type PuzzlePiece,
} from '../data/jejuGeo';
import type { LatLng } from '../data/jeju';
import type { DerivedWeather, RegionId } from '../types/weather';
import { useUserLocation, type LocationProblem } from '../hooks/useUserLocation';
import { JEJU_REGION_GRID, fetchJejuWeatherByGrid } from '../services/weatherApi';
import { conditionEmoji, deriveWeather, isNightAt } from '../lib/weatherLogic';
import { conditionLabel } from '../i18n/labels';
import { useI18n, withKorean } from '../i18n/context';
import { ko } from '../i18n/messages/ko';
import { cn } from '../lib/cn';

/** 조각 색과 그림. 밤 색상표에서 뒤집히지 않게 hex로 고정 */
const LOOK: Record<PuzzleId, { fill: string; icon: string }> = {
  north: { fill: '#38bdf8', icon: '✈️' },
  east: { fill: '#fbbf24', icon: '🌅' },
  south: { fill: '#fb923c', icon: '🍊' },
  west: { fill: '#34d399', icon: '🏖️' },
  center: { fill: '#c4b5fd', icon: '🏔️' },
};
const ARROWS: Record<Exclude<PuzzleId, 'center'>, string> = { north: '↑', east: '→', south: '↓', west: '←' };
const TRAY_ORDER: readonly PuzzleId[] = ['south', 'center', 'north', 'west', 'east'];
const PIECE = Object.fromEntries(PUZZLE_PIECES.map((piece) => [piece.id, piece])) as Record<PuzzleId, PuzzlePiece>;

/** 위치를 쓸 수 없을 때 체험용으로 꽂는 자리 (제주국제공항). 화면에 ‘예시 위치’라고 적습니다 */
const AIRPORT: LatLng = [33.5104, 126.4914];

const DRAG_START_PX = 6;
const GLIDE_MS = 220;
const CELEBRATE_MS = 1_500;

const pctX = (x: number) => `${(x / MAP_WIDTH) * 100}%`;
const pctY = (y: number) => `${(y / MAP_HEIGHT) * 100}%`;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 가벼운 진동 (아이폰 Safari처럼 지원하지 않는 곳에서는 조용히 넘어감) */
const buzz = (pattern: number | number[]) => void navigator.vibrate?.(pattern);

interface Drag {
  id: PuzzleId;
  /** 화면에서 조각 가운데 */
  x: number;
  y: number;
  /** 지도와 같은 크기로 보이게 하는 배율 (px / SVG 단위) */
  scale: number;
  near: boolean;
  /** 놓은 뒤 제자리(또는 원래 자리)로 미끄러지는 중 */
  gliding: boolean;
}

interface Here {
  region: RegionId;
  position: LatLng;
  /** 실제 위치가 아니면 그 이유 → ‘예시 위치’로 표시 */
  problem: LocationProblem | null;
}

function IslandClip({ id }: { id: string }) {
  return (
    <clipPath id={id}>
      <path d={ISLAND_PATH} />
      <path d={UDO_PATH} />
    </clipPath>
  );
}

/** 낱개 조각 그림 (보관함·끄는 중) */
function PieceArt({ piece, clip, className, style }: { piece: PuzzlePiece; clip: string; className?: string; style?: CSSProperties }) {
  const { box, mark, path, id } = piece;
  const outer = id !== 'center';
  return (
    <svg aria-hidden viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} className={className} style={style}>
      <defs>
        <IslandClip id={clip} />
        {/* 바깥 조각은 한라산 자리만큼 비워 둠 */}
        <mask id={`${clip}-hole`} maskUnits="userSpaceOnUse" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT}>
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#ffffff" />
          {outer && <path d={PIECE.center.path} fill="#000000" />}
        </mask>
      </defs>
      <g clipPath={`url(#${clip})`} mask={`url(#${clip}-hole)`}>
        <path d={path} fill={LOOK[id].fill} stroke="#ffffff" strokeWidth={10} />
        <path d={ISLAND_PATH} fill="none" stroke="#ffffff" strokeWidth={10} clipPath={`url(#${clip}-z)`} />
      </g>
      <clipPath id={`${clip}-z`}>
        <path d={path} />
      </clipPath>
      <text x={mark.x} y={mark.y} fontSize={84} textAnchor="middle" dominantBaseline="central">
        {LOOK[id].icon}
      </text>
    </svg>
  );
}

/**
 * 언어 선택 다음의 제주 지도 퍼즐. 동·서·남·북과 한라산 다섯 조각을 끌거나(터치·마우스) 눌러서 맞추면
 * 내 위치를 지도에 꽂고 그 권역의 지금 날씨를 보여 줍니다. 위치는 이 기기 안에서만 씁니다.
 */
export function PuzzleScreen({ onDone }: { onDone: (region: RegionId | null) => void }) {
  const { t, place, lang } = useI18n();
  const p = t.puzzle;
  const { locate, locating } = useUserLocation();
  const [placed, setPlaced] = useState<readonly PuzzleId[]>([]);
  const [selected, setSelected] = useState<PuzzleId | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [note, setNote] = useState<{ id: PuzzleId; ok: boolean; key: number } | null>(null);
  const [here, setHere] = useState<Here | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: PuzzleId; pointer: number; x: number; y: number; moved: boolean; home: Point } | null>(null);
  const ignoreClick = useRef(false);
  const timers = useRef<number[]>([]);
  const done = placed.length === PUZZLE_PIECES.length;

  const later = (run: () => void, ms: number) => void timers.current.push(window.setTimeout(run, ms));
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const settle = (id: PuzzleId, ok: boolean) => {
    setNote((previous) => ({ id, ok, key: (previous?.key ?? 0) + 1 }));
    if (!ok) return buzz([12, 40, 12]);
    setSelected(null);
    setPlaced((previous) => (previous.includes(id) ? previous : [...previous, id]));
    buzz(placed.length + 1 === PUZZLE_PIECES.length ? [20, 50, 20, 50, 40] : 18);
  };

  /** 내 위치 → 없으면 제주공항을 예시로 */
  const findMe = useCallback(async () => {
    const { location, problem } = await locate();
    const position = location?.position ?? AIRPORT;
    setHere({ position, region: locateRegion(position) ?? 'jeju-city', problem: location ? null : (problem ?? 'failed') });
  }, [locate]);

  // 축하 연출이 끝나면 위치를 물어봄
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => void findMe(), CELEBRATE_MS);
    return () => window.clearTimeout(timer);
  }, [done, findMe]);

  const restart = () => {
    setPlaced([]);
    setHere(null);
    setNote(null);
  };

  /* ── 끌기 ── */
  const dragTo = (event: PointerEvent, id: PuzzleId): Drag | null => {
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return null;
    const scale = board.width / MAP_WIDTH;
    const x = event.clientX;
    // 손가락에 가리지 않게 터치에서는 조각을 조금 위에
    const y = event.clientY - (event.pointerType === 'touch' ? 36 : 0);
    const center = { x: (x - board.left) / scale, y: (y - board.top) / scale };
    return { id, x, y, scale, near: snapsTo(PIECE[id], center), gliding: false };
  };

  const onDown = (event: PointerEvent<HTMLButtonElement>, id: PuzzleId) => {
    if (event.button !== 0 || press.current || drag) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    ignoreClick.current = false;
    press.current = {
      id,
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      home: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    };
  };

  const onMove = (event: PointerEvent) => {
    const start = press.current;
    if (!start || start.pointer !== event.pointerId) return;
    if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_START_PX) return;
    start.moved = true;
    setSelected(null);
    setDrag(dragTo(event, start.id));
  };

  const onUp = (event: PointerEvent, cancelled = false) => {
    const start = press.current;
    if (!start || start.pointer !== event.pointerId) return;
    press.current = null;
    if (!start.moved) return; // 짧게 누름 → onClick이 고르기를 처리
    ignoreClick.current = true;
    const last = dragTo(event, start.id);
    const board = boardRef.current?.getBoundingClientRect();
    if (!last || !board) return setDrag(null);
    const ok = !cancelled && last.near;
    const { box } = PIECE[start.id];
    const target = ok
      ? { x: board.left + (box.x + box.width / 2) * last.scale, y: board.top + (box.y + box.height / 2) * last.scale }
      : start.home;
    const overBoard = last.x > board.left && last.x < board.right && last.y > board.top && last.y < board.bottom;
    setDrag({ ...last, ...target, near: false, gliding: true });
    later(
      () => {
        setDrag(null);
        if (ok || (overBoard && !cancelled)) settle(start.id, ok);
      },
      reducedMotion() ? 0 : GLIDE_MS,
    );
  };

  /* ── 눌러서 맞추기: 조각을 고르고 지도에서 자리를 누름 ── */
  const pick = (id: PuzzleId) => {
    if (ignoreClick.current) {
      ignoreClick.current = false;
      return;
    }
    setNote(null);
    setSelected((previous) => (previous === id ? null : id));
  };

  const onBoardClick = (event: MouseEvent) => {
    const board = boardRef.current?.getBoundingClientRect();
    if (!selected || !board) return;
    const scale = board.width / MAP_WIDTH;
    const target = puzzleAt({ x: (event.clientX - board.left) / scale, y: (event.clientY - board.top) / scale });
    if (target) settle(selected, target === selected);
  };

  const pin = here ? project(here.position) : null;
  const zoneName = (id: PuzzleId) => p.zones[id].name;
  /** 조각 이름·대표 장소의 한국어 (외국어 화면에서만) */
  const zoneKorean = (id: PuzzleId, key: 'name' | 'spots' = 'name') => (lang === 'ko' ? '' : ko.puzzle.zones[id][key]);
  const missed = note !== null && !note.ok;
  const message = missed
    ? p.wrong({ name: zoneName(note.id), dir: p.zones[note.id].dir })
    : selected
      ? p.tapPlace(zoneName(selected))
      : note
        ? `${withKorean(zoneName(note.id), zoneKorean(note.id), lang)} · ${p.zones[note.id].dir} — ${withKorean(p.zones[note.id].spots, zoneKorean(note.id, 'spots'), lang)}`
        : p.lead;

  return (
    <div className="flex flex-1 flex-col justify-center gap-3 py-3 text-[#0f2a43] select-none">
      <div className="text-center">
        <h1 className="text-2xl leading-tight font-extrabold tracking-tight">{done ? p.doneTitle : p.title}</h1>
        <p key={note?.key} aria-live="polite" className={cn('mx-auto mt-1.5 grid min-h-10 max-w-sm place-items-center text-sm leading-snug font-semibold', missed ? 'text-[#b91c1c]' : 'text-[#33536e]')}>
          {done ? (here ? p.hereLead : p.doneLead) : message}
        </p>
      </div>

      {/* 지도 판 */}
      <div className={cn('relative rounded-[1.75rem] bg-[#ffffff]/85 p-5 shadow-[0_12px_32px_rgba(14,116,144,0.18)] ring-1 ring-[#ffffff]', here && 'overflow-hidden')}>
        {!here &&
          (
            [
              ['north', 'top-0.5 left-1/2 -translate-x-1/2'],
              ['south', 'bottom-0.5 left-1/2 -translate-x-1/2'],
              ['west', 'left-2 top-2'],
              ['east', 'right-2 bottom-2'],
            ] as const
          ).map(([id, position]) => (
            <span key={id} aria-hidden className={cn('absolute z-10 text-xs font-bold text-[#33536e]', position)}>
              {ARROWS[id]} {p.zones[id].dir}
            </span>
          ))}
        <div className="relative">
          <div
            ref={boardRef}
            onClick={onBoardClick}
            className={cn('relative transition-transform duration-1000 ease-out motion-reduce:transition-none', selected && 'cursor-pointer')}
            style={pin ? { transformOrigin: `${pctX(pin.x)} ${pctY(pin.y)}`, transform: 'scale(1.18)' } : undefined}
          >
            <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="block w-full overflow-visible" role="group" aria-label={p.boardAria}>
              <defs>
                <IslandClip id="puzzle-board" />
              </defs>
              {/* 연한 섬 그림자 = 힌트 */}
              <path d={ISLAND_PATH} fill="#dbeafe" stroke="#93c5fd" strokeWidth={5} />
              <path d={UDO_PATH} fill="#dbeafe" stroke="#93c5fd" strokeWidth={5} />
              <g clipPath="url(#puzzle-board)">
                {PUZZLE_PIECES.map(({ id, path }) => {
                  const on = placed.includes(id);
                  return (
                    <Fragment key={id}>
                      {/* 한라산 자리는 바깥 조각을 먼저 놓아도 비어 보이게 */}
                      {id === 'center' && <path d={path} fill="#dbeafe" />}
                      <path
                        d={path}
                        fill={on ? LOOK[id].fill : drag?.id === id && drag.near ? LOOK[id].fill : 'transparent'}
                        fillOpacity={on ? 1 : 0.4}
                        stroke={on ? '#ffffff' : '#60a5fa'}
                        strokeWidth={done ? 0 : 5}
                        strokeDasharray={on ? undefined : '14 10'}
                        className={cn('transition-[stroke-width,fill-opacity] duration-500 outline-none focus-visible:stroke-[#1d4ed8] focus-visible:[stroke-width:16]', on && 'puzzle-pop')}
                        {...(selected && !on
                          ? {
                              role: 'button',
                              tabIndex: 0,
                              'aria-label': p.zones[id].dir,
                              onKeyDown: (event) => {
                                if (event.key !== 'Enter' && event.key !== ' ') return;
                                event.preventDefault();
                                settle(selected, id === selected);
                              },
                            }
                          : {})}
                      />
                    </Fragment>
                  );
                })}
              </g>
              {done && <path d={ISLAND_PATH} fill="none" stroke="#ffffff" strokeWidth={9} />}
            </svg>
            {PUZZLE_PIECES.filter(({ id }) => placed.includes(id)).map(({ id, mark }) => (
              <span
                key={id}
                className={cn(
                  'pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center text-xs leading-tight font-extrabold whitespace-pre-line transition-opacity duration-500',
                  pin && Math.hypot(pin.x - mark.x, pin.y - mark.y) < 190 && 'opacity-0', // 핀 이름표와 겹치면 숨김,
                )}
                style={{ left: pctX(mark.x), top: pctY(mark.y) }}
              >
                <span aria-hidden className="text-lg leading-none">
                  {LOOK[id].icon}
                </span>
                {zoneName(id).replace('·', '·\n').replace('・', '・\n')}
                {zoneKorean(id) && (
                  <span lang="ko" className="block text-[10px] font-semibold opacity-80">
                    {zoneKorean(id)}
                  </span>
                )}
              </span>
            ))}
          </div>
          {/* 핀은 확대 기준점과 같은 자리라 지도가 커져도 움직이지 않음 */}
          {here && pin && <HerePin x={pin.x} y={pin.y} label={here.problem ? p.sample : p.youAreHere} real={!here.problem} />}
        </div>
        {done && !here && <Confetti />}
      </div>

      {done ? (
        <div className="flex flex-col gap-3">
          {here ? (
            <WeatherCard key={here.region} region={here.region} name={place.regionName(here.region)} dir={place.region(here.region).direction} />
          ) : (
            <p role="status" className="flex min-h-[5.5rem] items-center justify-center gap-2 rounded-3xl bg-[#ffffff]/85 px-4 text-sm font-semibold">
              <LocateFixed aria-hidden className="size-5 shrink-0 text-[#0284c7]" />
              {p.finding}
            </p>
          )}
          {here?.problem && (
            <p className="rounded-2xl bg-[#fef3c7] px-4 py-2.5 text-xs leading-relaxed font-semibold text-[#78350f]">
              {p.problem[here.problem]} {p.sampleNote}
            </p>
          )}
          <button
            type="button"
            onClick={() => onDone(here?.region ?? null)}
            className="flex min-h-[3.375rem] w-full items-center justify-center gap-2 rounded-full bg-[#0369a1] px-5 text-[0.9375rem] font-bold text-[#ffffff] shadow-lg transition active:scale-[0.98] hover:bg-[#075985] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0369a1]"
          >
            {here ? p.go : t.share.langNext}
            <ArrowRight aria-hidden className="size-4 shrink-0" />
          </button>
          <div className="flex flex-wrap justify-center gap-x-5 text-sm font-semibold text-[#075985]">
            {here?.problem && (
              <button type="button" disabled={locating} onClick={() => void findMe()} className="flex min-h-11 items-center gap-1.5 disabled:opacity-60">
                {locating ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <LocateFixed aria-hidden className="size-4" />}
                {p.retry}
              </button>
            )}
            <button type="button" onClick={restart} className="flex min-h-11 items-center gap-1.5">
              <RotateCcw aria-hidden className="size-4" />
              {p.again}
            </button>
          </div>
        </div>
      ) : (
        <div role="group" aria-label={p.trayAria} className="grid grid-cols-6 gap-2.5">
          {TRAY_ORDER.map((id) => {
            const used = placed.includes(id);
            return (
              <button
                key={id}
                type="button"
                disabled={used}
                aria-pressed={selected === id}
                onPointerDown={(event) => onDown(event, id)}
                onPointerMove={onMove}
                onPointerUp={(event) => onUp(event)}
                onPointerCancel={(event) => onUp(event, true)}
                onContextMenu={(event) => event.preventDefault()}
                onClick={() => pick(id)}
                className={cn(
                  'flex min-h-[7.25rem] touch-none flex-col items-center justify-between gap-1 rounded-3xl bg-[#ffffff]/90 px-2 py-2.5 text-center shadow-sm ring-1 ring-[#bae6fd] transition [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369a1]',
                  id === 'west' || id === 'east' ? 'col-span-3' : 'col-span-2', // 이름이 긴 두 조각은 아랫줄에 넓게
                  selected === id && 'scale-[1.03] ring-3 ring-[#0284c7]',
                  used ? 'opacity-35' : 'cursor-grab',
                )}
              >
                <PieceArt piece={PIECE[id]} clip={`tray-${id}`} className={cn('h-16 w-full drop-shadow-md', drag?.id === id && 'opacity-20')} />
                <span className="text-xs leading-tight font-bold">
                  {zoneName(id)} <span className="font-semibold text-[#33536e]">({p.zones[id].dir})</span>
                  {zoneKorean(id) && (
                    <span lang="ko" className="block font-medium text-[#475569]">
                      {zoneKorean(id)}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {drag && (
        <PieceArt
          piece={PIECE[drag.id]}
          clip="drag"
          className={cn('pointer-events-none fixed z-50 drop-shadow-xl', drag.gliding && 'transition-[left,top] duration-200 ease-out motion-reduce:transition-none')}
          style={{
            left: drag.x,
            top: drag.y,
            width: PIECE[drag.id].box.width * drag.scale,
            height: PIECE[drag.id].box.height * drag.scale,
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}
    </div>
  );
}

/** 현재 위치 핀. 가장자리에서도 이름표가 잘리지 않게 안쪽으로 붙임 */
function HerePin({ x, y, label, real }: Point & { label: string; real: boolean }) {
  const color = real ? '#dc2626' : '#475569';
  return (
    <span role="img" aria-label={label} className="absolute" style={{ left: pctX(x), top: pctY(y) }}>
      <span aria-hidden className="absolute -top-3 -left-3 size-6 animate-ping rounded-full opacity-50 motion-reduce:animate-none" style={{ background: color }} />
      <span aria-hidden className="absolute -top-2 -left-2 size-4 rounded-full border-2 border-[#ffffff] shadow-md" style={{ background: color }} />
      <span
        aria-hidden
        className={cn(
          'absolute flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#ffffff] shadow-md',
          y < MAP_HEIGHT * 0.45 ? 'top-4' : 'bottom-4',
          x < MAP_WIDTH * 0.3 ? '-left-3' : x > MAP_WIDTH * 0.7 ? '-right-3' : 'left-0 -translate-x-1/2',
        )}
        style={{ background: color }}
      >
        <MapPin className="size-3.5" />
        {label}
      </span>
    </span>
  );
}

/** 그 권역의 지금 날씨. 받지 못하면 숫자를 지어내지 않고 못 받았다고 적습니다 */
function WeatherCard({ region, name, dir }: { region: RegionId; name: string; dir: string }) {
  const { t } = useI18n();
  const [weather, setWeather] = useState<DerivedWeather | 'failed' | null>(null);
  useEffect(() => {
    let live = true;
    const { nx, ny } = JEJU_REGION_GRID[region];
    fetchJejuWeatherByGrid(nx, ny).then(
      (reading) => live && setWeather(deriveWeather(reading)),
      () => live && setWeather('failed'),
    );
    return () => {
      live = false;
    };
  }, [region]);

  const ready = weather !== null && weather !== 'failed' ? weather : null;
  const moon = ready?.condition === 'clear' && isNightAt(new Date());
  return (
    <section aria-label={name} className="puzzle-rise flex min-h-[5.5rem] items-center gap-3 rounded-3xl bg-[#ffffff] px-4 py-3 shadow-[0_8px_24px_rgba(14,116,144,0.16)]">
      <span aria-hidden className="text-4xl leading-none">
        {ready ? (moon ? '🌙' : conditionEmoji(ready)) : '📍'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base leading-tight font-extrabold">{name}</p>
        <p className="text-xs font-semibold text-[#33536e]">{dir}</p>
        <p role="status" className="mt-1 text-sm leading-snug font-semibold">
          {ready ? `${conditionLabel(ready, t)} · ${t.puzzle.wind(ready.windSpeed)}` : weather === 'failed' ? t.puzzle.noWeather : t.puzzle.loading}
        </p>
      </div>
      {ready && <p className="shrink-0 text-3xl font-extrabold tabular-nums">{Math.round(ready.temp)}°</p>}
    </section>
  );
}

const CONFETTI = ['#38bdf8', '#fbbf24', '#fb923c', '#34d399', '#f472b6'];

function Confetti() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[1.75rem]">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="puzzle-confetti"
          style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 7) * 70}ms` }}
        />
      ))}
    </span>
  );
}
