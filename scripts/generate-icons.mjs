/**
 * PWA 앱 아이콘 생성기 — 외부 패키지 없이 Node만으로 PNG를 그립니다.
 *   npm run icons
 *
 * 디자인은 public/favicon.svg와 같습니다: 하늘색→햇살색 그라데이션 위의 해와 구름.
 * - icon-192.png / icon-512.png     : 모서리를 둥글게 깎은 일반 아이콘 (purpose: any)
 * - maskable-192.png / maskable-512.png : 안드로이드 적응형 아이콘용, 꽉 찬 배경 + 가운데 80% 안전 영역
 * - apple-touch-icon.png (180)       : iOS 홈 화면용, 꽉 찬 정사각형 (모서리는 iOS가 둥글게 처리)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

/* ───────── 색 ───────── */
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
const SKY = hex('#0ea5e9');
const SKY_LIGHT = hex('#38bdf8');
const SUNSET = hex('#fcd34d');
const SUN = hex('#fff7d6');
const CLOUD = hex('#ffffff');
const SHADOW = hex('#0369a1');
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* ───────── 도형 (0~1 좌표, 부호 거리: 음수 = 안쪽) ───────── */
const circle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
function capsule(x, y, ax, ay, bx, by, r) {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay;
  const h = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - dx * h, py - dy * h) - r;
}
function roundedRect(x, y, half, radius) {
  const qx = Math.abs(x - 0.5) - (half - radius);
  const qy = Math.abs(y - 0.5) - (half - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

const cloud = (x, y) =>
  Math.min(
    circle(x, y, 0.36, 0.665, 0.135),
    circle(x, y, 0.525, 0.585, 0.17),
    circle(x, y, 0.695, 0.68, 0.115),
    capsule(x, y, 0.33, 0.745, 0.71, 0.745, 0.09),
  );

const SUN_CENTER = [0.635, 0.36];
const sun = (x, y) => circle(x, y, SUN_CENTER[0], SUN_CENTER[1], 0.165);
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
  const rad = (deg * Math.PI) / 180;
  const [cx, cy] = SUN_CENTER;
  return [cx + Math.cos(rad) * 0.215, cy + Math.sin(rad) * 0.215, cx + Math.cos(rad) * 0.27, cy + Math.sin(rad) * 0.27];
});
const rays = (x, y) => Math.min(...RAYS.map(([ax, ay, bx, by]) => capsule(x, y, ax, ay, bx, by, 0.022)));

/**
 * 한 점의 색 (r,g,b,a 0~255)
 * @param {'rounded'|'full'} shape  rounded: 모서리 투명 · full: 꽉 찬 정사각형
 * @param {number} scale  그림 크기 (maskable은 안전 영역 안에 들도록 0.78)
 */
function sample(x, y, shape, scale) {
  if (shape === 'rounded' && roundedRect(x, y, 0.5, 0.225) > 0) return [0, 0, 0, 0];

  // 그림 좌표 (가운데 기준 확대·축소)
  const u = (x - 0.5) / scale + 0.5;
  const v = (y - 0.5) / scale + 0.5;

  // 배경: 위 진한 하늘색(테마색 #0EA5E9) → 아래 밝은 하늘색, 해 주변만 따뜻한 햇살 번짐
  let color = lerp(SKY, SKY_LIGHT, Math.min(1, Math.max(0, y)));
  const glow = Math.max(0, 1 - Math.hypot(u - SUN_CENTER[0], v - SUN_CENTER[1]) / 0.5);
  color = lerp(color, SUNSET, glow * glow * 0.85);

  if (rays(u, v) < 0 || sun(u, v) < 0) color = SUN;
  // 구름 아래 은은한 그림자
  if (cloud(u - 0.01, v - 0.022) < 0 && cloud(u, v) >= 0) color = lerp(color, SHADOW, 0.14);
  if (cloud(u, v) < 0) color = CLOUD;
  return [...color, 255];
}

function render(size, shape, scale) {
  const SS = 4; // 4×4 슈퍼샘플링으로 가장자리 부드럽게
  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const [cr, cg, cb, ca] = sample((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size, shape, scale);
          r += cr * ca; g += cg * ca; b += cb * ca; a += ca;
        }
      }
      const i = (py * size + px) * 4;
      pixels[i] = a ? Math.round(r / a) : 0;
      pixels[i + 1] = a ? Math.round(g / a) : 0;
      pixels[i + 2] = a ? Math.round(b / a) : 0;
      pixels[i + 3] = Math.round(a / (SS * SS));
    }
  }
  return pixels;
}

/* ───────── PNG 인코더 (RGBA 8비트) ───────── */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 비트 깊이
  header[9] = 6; // RGBA
  const rows = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    rows[y * (size * 4 + 1)] = 0; // 필터 없음
    rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const ICONS = [
  { file: 'icon-192.png', size: 192, shape: 'rounded', scale: 1 },
  { file: 'icon-512.png', size: 512, shape: 'rounded', scale: 1 },
  { file: 'maskable-192.png', size: 192, shape: 'full', scale: 0.78 },
  { file: 'maskable-512.png', size: 512, shape: 'full', scale: 0.78 },
  { file: 'apple-touch-icon.png', size: 180, shape: 'full', scale: 0.92 },
];

mkdirSync(OUT, { recursive: true });
for (const { file, size, shape, scale } of ICONS) {
  const png = encodePng(size, render(size, shape, scale));
  writeFileSync(join(OUT, file), png);
  console.log(`public/icons/${file}  ${size}×${size}  ${(png.length / 1024).toFixed(1)} KB`);
}
