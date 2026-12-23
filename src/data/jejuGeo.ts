import type { RegionId } from '../types/weather';
import type { LatLng } from './jeju';

/**
 * 제주도 개략 지도용 지오메트리.
 * 해안선 기준점(WGS84)을 등장방형 투영해 SVG 좌표로 옮기고, Catmull-Rom 곡선으로 매끄럽게 잇습니다.
 * 정밀 지도가 아니라 ‘권역별 날씨 차이를 한눈에’ 보여주기 위한 개략도입니다.
 */

export interface Point {
  x: number;
  y: number;
}

const BOUNDS = { west: 126.11, east: 127.0, north: 33.6, south: 33.16 } as const;
const COS_LAT = Math.cos((33.38 * Math.PI) / 180);

export const MAP_WIDTH = 1000;
const SCALE = MAP_WIDTH / ((BOUNDS.east - BOUNDS.west) * COS_LAT);
export const MAP_HEIGHT = Math.round((BOUNDS.north - BOUNDS.south) * SCALE);

export function project([lat, lng]: LatLng): Point {
  return {
    x: (lng - BOUNDS.west) * COS_LAT * SCALE,
    y: (BOUNDS.north - lat) * SCALE,
  };
}

/** 해안선 기준점: 서쪽 끝(수월봉)에서 시작해 북쪽 해안 → 동쪽 → 남쪽 해안 순서 */
const COASTLINE: LatLng[] = [
  [33.295, 126.163], // 수월봉
  [33.308, 126.164],
  [33.326, 126.17], // 용수
  [33.344, 126.179], // 신창
  [33.36, 126.193],
  [33.37, 126.204], // 판포
  [33.385, 126.22],
  [33.392, 126.232], // 금능
  [33.396, 126.242], // 협재
  [33.406, 126.253],
  [33.416, 126.264], // 한림항
  [33.43, 126.276],
  [33.442, 126.288], // 귀덕
  [33.451, 126.302], // 곽지
  [33.46, 126.315], // 한담
  [33.468, 126.331], // 애월항
  [33.474, 126.354],
  [33.48, 126.375],
  [33.485, 126.395],
  [33.489, 126.415], // 하귀
  [33.494, 126.438],
  [33.4985, 126.452], // 이호
  [33.505, 126.465],
  [33.512, 126.487],
  [33.5165, 126.511], // 용두암
  [33.52, 126.532],
  [33.521, 126.545], // 제주항
  [33.5225, 126.565],
  [33.526, 126.585], // 삼양
  [33.533, 126.61],
  [33.541, 126.635], // 조천
  [33.544, 126.665], // 함덕
  [33.55, 126.69],
  [33.555, 126.715],
  [33.559, 126.745], // 김녕
  [33.5575, 126.775],
  [33.5565, 126.796], // 월정
  [33.548, 126.818],
  [33.537, 126.84], // 평대
  [33.527, 126.858], // 세화
  [33.518, 126.878],
  [33.505, 126.895], // 종달
  [33.488, 126.905],
  [33.472, 126.917], // 오조
  [33.465, 126.932],
  [33.463, 126.942],
  [33.4585, 126.9475], // 성산일출봉
  [33.453, 126.942],
  [33.451, 126.93],
  [33.447, 126.92], // 광치기
  [33.438, 126.922],
  [33.428, 126.933], // 섭지코지
  [33.42, 126.924],
  [33.409, 126.905], // 온평
  [33.392, 126.892], // 신산
  [33.373, 126.88],
  [33.355, 126.867],
  [33.34, 126.856],
  [33.326, 126.845], // 표선
  [33.315, 126.828],
  [33.303, 126.803],
  [33.293, 126.776], // 태흥
  [33.283, 126.745],
  [33.276, 126.72], // 남원
  [33.273, 126.695],
  [33.272, 126.665], // 위미
  [33.262, 126.64],
  [33.252, 126.623], // 쇠소깍
  [33.244, 126.6],
  [33.238, 126.58],
  [33.237, 126.562], // 서귀포항
  [33.237, 126.54],
  [33.235, 126.515], // 법환
  [33.228, 126.495],
  [33.225, 126.48], // 강정
  [33.23, 126.455],
  [33.237, 126.43], // 주상절리
  [33.243, 126.41], // 중문
  [33.238, 126.39],
  [33.232, 126.365], // 대평
  [33.237, 126.34], // 화순
  [33.232, 126.32], // 용머리
  [33.22, 126.3],
  [33.198, 126.29], // 송악산
  [33.205, 126.27],
  [33.215, 126.25], // 모슬포
  [33.225, 126.228],
  [33.234, 126.21], // 일과
  [33.248, 126.195],
  [33.27, 126.178], // 신도
  [33.285, 126.165],
];

const UDO: LatLng[] = [
  [33.517, 126.948],
  [33.516, 126.958],
  [33.508, 126.966],
  [33.498, 126.964],
  [33.493, 126.954],
  [33.499, 126.946],
  [33.509, 126.945],
];

function smoothClosedPath(points: Point[]): string {
  const n = points.length;
  const f = (value: number) => value.toFixed(1);
  let d = `M${f(points[0].x)},${f(points[0].y)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return `${d}Z`;
}

function polygonPath(points: LatLng[]): string {
  return `${points
    .map(project)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join('')}Z`;
}

export const ISLAND_PATH = smoothClosedPath(COASTLINE.map(project));
export const UDO_PATH = smoothClosedPath(UDO.map(project));

/* ───────── 권역 구획 ─────────
 * 한라산 정상부를 중심으로 해안 쪽 5개 권역을 쐐기 모양으로 나누고,
 * 가운데 고지대는 타원(한라산·산간)으로 덮습니다. 다각형은 섬 윤곽으로 잘라(clip) 그립니다.
 */
const CENTER: LatLng = [33.372, 126.545];
const NW_EDGE: LatLng[] = [
  [33.487, 126.405],
  [33.717, 126.125],
];
const NE_EDGE: LatLng[] = [
  [33.45, 126.66],
  [33.556, 126.725],
  [33.874, 126.92],
];
const E_EDGE: LatLng[] = [
  [33.4, 126.78],
  [33.36, 126.872],
  [33.28, 127.056],
];
const S_EDGE: LatLng[] = [
  [33.258, 126.632],
  [33.087, 126.7625],
];
const W_EDGE: LatLng[] = [
  [33.3, 126.163],
  [33.264, 125.972],
];
const FAR_N = 33.95;
const FAR_S = 32.9;
const FAR_W = 125.8;
const FAR_E = 127.3;
const reversed = (edge: LatLng[]) => [...edge].reverse();

export type OuterRegionId = Exclude<RegionId, 'hallasan'>;

const ZONE_POLYGONS: Record<OuterRegionId, LatLng[]> = {
  'jeju-city': [CENTER, ...NW_EDGE, [FAR_N, 126.125], [FAR_N, 126.92], ...reversed(NE_EDGE)],
  'seongsan-gujwa': [CENTER, ...NE_EDGE, [FAR_N, 126.92], [FAR_N, FAR_E], [33.28, FAR_E], ...reversed(E_EDGE)],
  'pyoseon-namwon': [CENTER, ...E_EDGE, [33.28, FAR_E], [FAR_S, FAR_E], [FAR_S, 126.7625], ...reversed(S_EDGE)],
  'seogwipo-jungmun': [CENTER, ...S_EDGE, [FAR_S, 126.7625], [FAR_S, FAR_W], [33.264, FAR_W], ...reversed(W_EDGE)],
  'aewol-hallim': [CENTER, ...W_EDGE, [33.264, FAR_W], [FAR_N, FAR_W], [FAR_N, 126.125], ...reversed(NW_EDGE)],
};

export const OUTER_ZONE_IDS = Object.keys(ZONE_POLYGONS) as OuterRegionId[];

export const ZONE_PATHS = Object.fromEntries(
  OUTER_ZONE_IDS.map((id) => [id, polygonPath(ZONE_POLYGONS[id])]),
) as Record<OuterRegionId, string>;

const centerPoint = project(CENTER);

/** 한라산·산간 권역 타원 (SVG 좌표, rotate는 도 단위) */
export const HALLA_ELLIPSE = {
  cx: centerPoint.x,
  cy: centerPoint.y,
  rx: 0.15 * COS_LAT * SCALE,
  ry: 0.072 * SCALE,
  rotate: -10,
} as const;

export const HALLA_CENTER: Point = centerPoint;

function insideHallaEllipse(p: Point): boolean {
  const { cx, cy, rx, ry, rotate } = HALLA_ELLIPSE;
  const angle = (-rotate * Math.PI) / 180;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  return (x / rx) ** 2 + (y / ry) ** 2 <= 1;
}

function insidePolygon(p: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses = a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** 위경도가 속한 권역을 찾습니다. 제주도 범위를 벗어나면 null */
export function locateRegion(position: LatLng): RegionId | null {
  const [lat, lng] = position;
  if (lat < 33.1 || lat > 33.62 || lng < 126.1 || lng > 127.0) return null;
  const point = project(position);
  if (insideHallaEllipse(point)) return 'hallasan';
  for (const id of OUTER_ZONE_IDS) {
    if (insidePolygon(point, ZONE_POLYGONS[id].map(project))) return id;
  }
  return null;
}

/* ───────── 첫 화면 지도 퍼즐 (5조각) ─────────
 * 여섯 권역을 관광객이 외우기 쉬운 동서남북 네 조각으로 묶고,
 * 가운데 한라산을 한 조각으로 둡니다. 남쪽은 서귀포·중문 + 표선·남원.
 */
export type PuzzleId = 'north' | 'east' | 'south' | 'west' | 'center';

/** 가운데 한라산 조각. 바깥 조각 이름이 들어갈 자리가 남게 권역 타원보다 조금 작게 */
const HALLA_PIECE: Point[] = Array.from({ length: 48 }, (_, i) => {
  const { cx, cy, rx, ry, rotate } = HALLA_ELLIPSE;
  const turn = (i / 48) * Math.PI * 2;
  const tilt = (rotate * Math.PI) / 180;
  const x = rx * 0.8 * Math.cos(turn);
  const y = ry * 0.8 * Math.sin(turn);
  return { x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt) };
});

const PUZZLE_POLYGONS: Record<PuzzleId, Point[]> = {
  north: ZONE_POLYGONS['jeju-city'].map(project),
  east: ZONE_POLYGONS['seongsan-gujwa'].map(project),
  south: (
    [CENTER, ...E_EDGE, [33.28, FAR_E], [FAR_S, FAR_E], [FAR_S, FAR_W], [33.264, FAR_W], ...reversed(W_EDGE)] as LatLng[]
  ).map(project),
  west: ZONE_POLYGONS['aewol-hallim'].map(project),
  center: HALLA_PIECE,
};

const COAST_POINTS = COASTLINE.map(project);

function pieceBox(polygon: Point[]) {
  // 조각의 테두리 = 조각 안에 드는 해안선(우도 포함) + 섬 안에 있는 자른 선의 꼭짓점
  const points = [
    ...[...COAST_POINTS, ...UDO.map(project)].filter((p) => insidePolygon(p, polygon)),
    ...polygon.filter((p) => insidePolygon(p, COAST_POINTS)),
    centerPoint,
  ];
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 14;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y };
}

export interface PuzzlePiece {
  id: PuzzleId;
  path: string;
  box: { x: number; y: number; width: number; height: number };
  /** 그림·이름을 놓는 자리 */
  mark: Point;
}

const PUZZLE_MARKS: Record<PuzzleId, LatLng> = {
  north: [33.475, 126.54],
  east: [33.455, 126.81],
  south: [33.275, 126.56],
  west: [33.375, 126.315],
  center: CENTER,
};

export const PUZZLE_PIECES: readonly PuzzlePiece[] = (['north', 'east', 'south', 'west', 'center'] as const).map((id) => ({
  id,
  path: `${PUZZLE_POLYGONS[id].map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')}Z`,
  box: pieceBox(PUZZLE_POLYGONS[id]),
  mark: project(PUZZLE_MARKS[id]),
}));

/** 지도 위 한 점(SVG 좌표)이 어느 조각 자리인지 */
export function puzzleAt(point: Point): PuzzleId | null {
  if (insidePolygon(point, HALLA_PIECE)) return 'center'; // 가운데는 바깥 조각 위에 놓임
  return PUZZLE_PIECES.find(({ id }) => insidePolygon(point, PUZZLE_POLYGONS[id]))?.id ?? null;
}

/** 자석 거리(SVG 좌표): 조각 가운데가 제자리에서 이 안으로 들어오면 붙습니다 */
export const SNAP_DISTANCE = 130;

/** 끌어다 놓은 조각이 제자리에 붙는지: 자석 거리 안이고, 다른 조각 자리보다 제자리가 더 가까울 때. center = 놓은 조각 상자의 가운데 */
export function snapsTo(piece: PuzzlePiece, center: Point): boolean {
  const gap = ({ box }: PuzzlePiece) => Math.hypot(center.x - (box.x + box.width / 2), center.y - (box.y + box.height / 2));
  const own = gap(piece);
  return own <= SNAP_DISTANCE && PUZZLE_PIECES.every((other) => other === piece || gap(other) > own);
}
