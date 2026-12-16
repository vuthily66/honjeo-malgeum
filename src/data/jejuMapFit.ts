import type { LatLng } from './jeju';
import { project, type Point } from './jejuGeo';

/**
 * 위경도 → 지도 그림(jeju-weather-map-v2, 1635×962)의 픽셀 좌표.
 * 그림 속 섬은 실제 제주도와 모양이 조금 달라서(남쪽 해안이 실제보다 넓음) 단순 비례로 찍으면 점이 몇 km씩 밀립니다.
 * 실제 해안선·한라산 타원과 그림의 같은 자리를 짝지은 기준점으로 얇은 판 스플라인(thin plate spline) 보정을 더합니다.
 */

/** [위도, 경도, 그림 x, 그림 y] — 서쪽 끝에서 시계 방향 해안선, 마지막 9개는 한라산 중심과 둘레 */
const CONTROL: ReadonlyArray<readonly [number, number, number, number]> = [
  [33.295, 126.163, 78, 569],
  [33.3557, 126.1892, 146, 465],
  [33.3961, 126.2421, 221, 366],
  [33.4433, 126.2901, 311, 284],
  [33.4729, 126.3498, 430, 251],
  [33.489, 126.415, 553, 236],
  [33.5077, 126.4735, 668, 197],
  [33.5201, 126.5339, 787, 170],
  [33.5287, 126.5948, 907, 156],
  [33.543, 126.6546, 1029, 143],
  [33.555, 126.715, 1150, 137],
  [33.5578, 126.768, 1246, 131],
  [33.5472, 126.8195, 1341, 144],
  [33.5229, 126.8671, 1429, 182],
  [33.4877, 126.9052, 1503, 243],
  [33.4585, 126.9475, 1556, 322],
  [33.4302, 126.9306, 1542, 393],
  [33.3976, 126.8963, 1493, 446],
  [33.355, 126.867, 1430, 484],
  [33.3181, 126.8328, 1427, 594],
  [33.297, 126.7868, 1341, 660],
  [33.2812, 126.7386, 1228, 679],
  [33.2728, 126.6888, 1114, 691],
  [33.262, 126.64, 1000, 703],
  [33.2385, 126.5817, 902, 766],
  [33.2353, 126.5188, 790, 793],
  [33.2295, 126.4577, 674, 806],
  [33.2397, 126.3969, 558, 804],
  [33.2358, 126.3353, 443, 789],
  [33.198, 126.29, 332, 757],
  [33.2141, 126.2519, 256, 726],
  [33.2318, 126.2144, 184, 686],
  [33.2608, 126.1851, 118, 637],
  [33.372, 126.545, 765, 465],
  [33.3938, 126.6927, 1065, 428],
  [33.3372, 126.66, 989, 539],
  [33.3011, 126.56, 782, 606],
  [33.3065, 126.4511, 565, 591],
  [33.3502, 126.3973, 465, 502],
  [33.4068, 126.43, 541, 391],
  [33.4429, 126.53, 748, 324],
  [33.4375, 126.6389, 965, 339],
];

/** 보정 전의 단순 비례 좌표 */
const toImage = (p: Point): Point => ({ x: p.x * 1.6926 - 32.7, y: p.y * 1.4016 + 50.8 });

const kernel = (a: Point, b: Point) => {
  const r2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  return r2 === 0 ? 0 : r2 * Math.log(r2);
};

const ANCHORS = CONTROL.map(([lat, lng]) => toImage(project([lat, lng])));

/** 기준점마다 어긋난 만큼을 정확히 되돌리는 계수 (가우스 소거법) */
const WEIGHTS = (() => {
  const n = ANCHORS.length;
  const rows = ANCHORS.map((a, i) => [
    ...ANCHORS.map((b) => kernel(a, b)),
    1,
    a.x,
    a.y,
    CONTROL[i][2] - a.x,
    CONTROL[i][3] - a.y,
  ]);
  const affine: Array<(p: Point) => number> = [() => 1, (p) => p.x, (p) => p.y];
  for (const f of affine) rows.push([...ANCHORS.map(f), 0, 0, 0, 0, 0]);
  const size = n + 3;
  for (let col = 0; col < size; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < size; r += 1) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = 0; r < size; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      if (factor !== 0) for (let c = col; c < size + 2; c += 1) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => ({ x: row[size] / row[i], y: row[size + 1] / row[i] }));
})();

export function geoToImage(position: LatLng): Point {
  const p = toImage(project(position));
  const n = ANCHORS.length;
  const basis = [...ANCHORS.map((a) => kernel(p, a)), 1, p.x, p.y];
  let { x, y } = p;
  for (let i = 0; i < n + 3; i += 1) {
    x += WEIGHTS[i].x * basis[i];
    y += WEIGHTS[i].y * basis[i];
  }
  return { x, y };
}
