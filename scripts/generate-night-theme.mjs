/**
 * 🌙 밤 여행 모드 색상표 만들기 — src/index.css 의 NIGHT-THEME 구역을 다시 씁니다.
 *
 *   node scripts/generate-night-theme.mjs
 *
 * 컴포넌트마다 dark: 클래스를 붙이는 대신, <html class="night-trip"> 일 때 Tailwind 색 변수를 바꿔 끼웁니다.
 *   · slate(본문·배경): 50↔950, 100↔900 … 전체를 뒤집어 밝은 화면 → 깊은 남색 화면
 *   · 나머지 색: 연한 쪽(50~300)과 진한 쪽(700~950)만 맞바꿈 → 연한 배경은 어두운 색조로, 진한 글자는 밝게.
 *     400~600(버튼·점)은 그대로 두어 흰 글자가 얹힌 버튼은 읽기 쉽게 유지
 *   · white: 카드 바탕(bg-white)은 남색 패널로, 흰 글자·흰 테두리는 그대로 흰색
 * 색 값은 설치된 tailwindcss/theme.css 에서 읽으므로 Tailwind를 올려도 이 스크립트만 다시 돌리면 됩니다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const themeCss = readFileSync(require.resolve('tailwindcss/theme.css', { paths: [root] }), 'utf8');

// 앱이 @theme 에서 바꾼 색(예: sky → TravelSafe 파랑)이 있으면 그 값을 먼저 씀
const appCss = readFileSync(path.join(root, 'src/index.css'), 'utf8').split('/* NIGHT-THEME:START')[0];

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const value = (family, shade) => {
  const pattern = new RegExp(`--color-${family}-${shade}:\\s*([^;]+);`);
  const match = pattern.exec(appCss) ?? pattern.exec(themeCss);
  if (!match) throw new Error(`theme.css에 --color-${family}-${shade}가 없어요`);
  return match[1].trim();
};

const lines = [];
// 본문·배경 회색: 전체 뒤집기
// 보조 글(400~600)은 그대로 뒤집으면 남색 바탕에서 흐려서 더 밝은 값을 씀 (500은 대비 4.5:1 이상)
const SLATE_TEXT = { 400: 'oklch(58% 0.043 257.281)', 500: 'oklch(70.4% 0.04 256.788)', 600: 'oklch(78% 0.032 255)' };
for (const shade of SHADES) lines.push(`    --color-slate-${shade}: ${SLATE_TEXT[shade] ?? value('slate', 1000 - shade)};`);
lines.push(`    --color-sunset-ink: var(--color-sunset);`);
// 그 밖의 색: 연한 쪽 ↔ 진한 쪽
const ACCENTS = ['sky', 'amber', 'blue', 'emerald', 'rose', 'orange', 'red', 'yellow', 'violet', 'lime', 'cyan', 'indigo', 'green', 'pink', 'teal'];
const SWAP = { 50: 950, 100: 900, 200: 800, 300: 700, 700: 300, 800: 200, 900: 100, 950: 50 };
for (const family of ACCENTS) {
  for (const [from, to] of Object.entries(SWAP)) lines.push(`    --color-${family}-${from}: ${value(family, to)};`);
}

// 400~600은 버튼 바탕용이라 그대로지만, 글자로 쓰일 때는 남색 바탕에서 읽히게 400으로
const inkRules = ACCENTS.map((family) => `.night-trip .text-${family}-600 {\n  color: ${value(family, 400)};\n}`).join('\n');

const block = `/* NIGHT-THEME:START — scripts/generate-night-theme.mjs 가 만든 구역입니다. 직접 고치지 마세요 */
@layer base {
  /* 🌙 밤 여행 모드: Deep Navy 색상표 */
  .night-trip {
    color-scheme: dark;
    /* 카드 바탕(bg-white)이 쓰는 값 → 남색 패널 */
    --color-white: oklch(23% 0.045 265);
${lines.join('\n')}
  }
}
/* 색 글자(600)는 밤에 밝은 색으로 */
${inkRules}
/* 흰 글자·흰 테두리·영상 위 반투명 흰색은 밤에도 진짜 흰색 */
.night-trip .text-white {
  color: #fff;
}
.night-trip :is(.ring-white) {
  --tw-ring-color: #fff;
}
.night-trip .border-white {
  border-color: #fff;
}
.night-trip .fill-white\\/30 {
  fill: rgb(255 255 255 / 0.3);
}
.night-trip .bg-white\\/10 {
  background-color: rgb(255 255 255 / 0.1);
}
.night-trip .hover\\:bg-white\\/20:hover {
  background-color: rgb(255 255 255 / 0.2);
}
/* 진한 버튼(bg-slate-900 + 흰 글자)은 밤에 밝은 버튼이 되므로 글자를 남색으로 */
.night-trip :is(.bg-slate-700, .bg-slate-800, .bg-slate-900, .bg-slate-950).text-white {
  color: oklch(20.8% 0.042 265.755);
}
/* 영상 위 어두운 덮개·알림 토스트는 밤에도 어둡게 */
.night-trip .bg-slate-900\\/70 {
  background-color: rgb(15 23 42 / 0.7);
}
.night-trip .bg-slate-900\\/95 {
  background-color: rgb(15 23 42 / 0.95);
}
/* NIGHT-THEME:END */`;

const cssPath = path.join(root, 'src', 'index.css');
const css = readFileSync(cssPath, 'utf8');
const start = css.indexOf('/* NIGHT-THEME:START');
const end = css.indexOf('/* NIGHT-THEME:END */');
const next =
  start >= 0 && end > start
    ? css.slice(0, start) + block + css.slice(end + '/* NIGHT-THEME:END */'.length)
    : `${css.trimEnd()}\n\n${block}\n`;
writeFileSync(cssPath, next);
console.log(`night theme: ${lines.length} color variables → src/index.css`);
