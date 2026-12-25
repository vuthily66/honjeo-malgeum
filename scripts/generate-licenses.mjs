// 앱에 들어가는 오픈소스의 저작권·라이선스 안내(public/licenses.html)를 만듭니다. 패키지를 바꾸면 다시 실행하세요: npm run licenses
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 설치된 위치: 부모 패키지 안쪽부터 바깥쪽으로 찾습니다 */
function locate(name, from) {
  for (let dir = from; ; dir = dirname(dir)) {
    const path = join(dir, 'node_modules', name);
    if (existsSync(join(path, 'package.json'))) return path;
    if (dir === root || dir === dirname(dir)) return null;
  }
}

const found = new Map();
function collect(name, from) {
  const path = locate(name, from);
  if (!path || found.has(path)) return;
  const pkg = readJson(join(path, 'package.json'));
  const files = readdirSync(path).filter((file) => /^(licen[cs]e|notice)/i.test(file));
  found.set(path, { name, version: pkg.version, license: pkg.license ?? '', body: files.map((file) => readFileSync(join(path, file), 'utf8').trim()).join('\n\n') });
  for (const child of Object.keys(pkg.dependencies ?? {})) collect(child, path);
}
for (const name of Object.keys(readJson(join(root, 'package.json')).dependencies)) collect(name, root);
// 기본 스타일이 앱 CSS에 들어감
collect('tailwindcss', root);

const items = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
const missing = items.filter(({ body }) => !body);
for (const { name, license } of missing) console.warn(`라이선스 파일 없음: ${name} (${license})`);

const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>오픈소스 라이선스 · 혼저맑음</title>
  <meta name="description" content="혼저맑음에 쓰인 오픈소스의 저작권과 라이선스 · Open-source licenses" />
  <link rel="icon" href="favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="legal.css" />
  <style>
    pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.8rem; line-height: 1.5; }
    summary { cursor: pointer; padding: 0.6rem 0; overflow-wrap: anywhere; }
  </style>
</head>
<body>
  <header class="top">
    <a class="brand" href="./">← 혼저맑음</a>
    <nav aria-label="문서 · Documents">
      <a href="privacy.html">개인정보처리방침 · Privacy</a>
      <a href="terms.html">이용약관 · Terms</a>
    </nav>
  </header>

  <main>
    <article>
      <h1>오픈소스 라이선스</h1>
      <p>혼저맑음은 아래 오픈소스를 사용합니다. 이름을 누르면 저작권과 라이선스 전문을 볼 수 있습니다.</p>
      <p lang="en">This app uses the open-source software below. Tap a name for its copyright notice and full licence.</p>
${items
  .map(({ name, version, license, body }) => `      <details>\n        <summary><strong>${escapeHtml(name)}</strong> ${escapeHtml(version)} · ${escapeHtml(license)}</summary>\n        <pre lang="en">${escapeHtml(body || license)}</pre>\n      </details>`)
  .join('\n')}
      <h2>글꼴 · Font</h2>
      <p><a href="https://github.com/orioncactus/pretendard" target="_blank" rel="noopener">Pretendard</a> · <a href="https://github.com/orioncactus/pretendard/blob/main/LICENSE" target="_blank" rel="noopener">SIL Open Font License 1.1</a></p>
    </article>
  </main>
</body>
</html>
`;
writeFileSync(join(root, 'public/licenses.html'), html.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, ''));
console.log(`public/licenses.html: ${items.length}개`, items.map(({ name, license }) => `${name}(${license})`).join(', '));
