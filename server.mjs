/**
 * 배포용 서버 (의존성 없음, Node 18+)
 *
 *   npm run build && npm start        →  http://localhost:3000
 *
 * dist/ 의 정적 파일을 내보내면서, 브라우저가 직접 부르면 막히는 외부 주소를 같은 출처로 중계합니다.
 * (개발 서버의 vite.config.ts 프록시와 같은 경로)
 *
 *   /api/status    →  키 설정 여부 { kma, its }
 *   /api/kma/**    →  https://apis.data.go.kr/**              기상청 단기예보 (서버가 KMA_API_KEY를 붙임)
 *   /api/its/**    →  https://openapi.its.go.kr:9443/**       국가교통정보센터 CCTV 목록 (서버가 ITS_CCTV_API_KEY를 붙임)
 *   /media/api/**  →  http://59.8.86.94:8080/media/api/**     제주 재난안전대책본부 실시간 CCTV(HLS)
 *
 * CCTV 스트림 서버는 CORS 헤더가 없고 http만 지원해서, https로 배포된 페이지에서는 이 중계가 있어야 영상이 나옵니다.
 * 환경 변수: PORT(기본 3000), HOST(기본 0.0.0.0), KMA_API_KEY, ITS_CCTV_API_KEY — 같은 폴더의 .env 도 읽습니다.
 */
import http from 'node:http';
import https from 'node:https';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest, sendNodeResponse } from './server/apiProxy.mjs';

// .env 의 인증키 (Node 20.12+). 파일이 없으면 날씨 대신 오류 안내가 나옵니다
try {
  process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '.env'));
} catch {
  // .env 없음
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const UPSTREAM_TIMEOUT_MS = 15_000;

const PROXIES = [
  { prefix: '/media/api', target: 'http://59.8.86.94:8080', stripPrefix: false },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// 응답에 그대로 넘기지 않는 헤더 (연결 관련 · 쿠키)
const DROP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'set-cookie',
  'access-control-allow-origin',
  'strict-transport-security',
]);

function sendText(res, status, message) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(message);
}

function proxy(req, res, route, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method Not Allowed');

  const upstreamPath = route.stripPrefix ? url.pathname.slice(route.prefix.length) || '/' : url.pathname;
  const target = new URL(upstreamPath + url.search, route.target);
  const client = target.protocol === 'https:' ? https : http;

  const headers = { accept: req.headers.accept ?? '*/*', 'user-agent': 'honjeo-malgeum' };
  if (req.headers.range) headers.range = req.headers.range;

  const upstream = client.request(target, { method: req.method, headers, timeout: UPSTREAM_TIMEOUT_MS }, (up) => {
    const outHeaders = {};
    for (const [key, value] of Object.entries(up.headers)) {
      if (value !== undefined && !DROP_RESPONSE_HEADERS.has(key)) outHeaders[key] = value;
    }
    // 실시간 재생목록은 캐시하면 영상이 멈춘 것처럼 보이므로 저장하지 않습니다
    if (route.prefix === '/media/api' && url.pathname.includes('/hls/')) outHeaders['cache-control'] = 'no-store';
    res.writeHead(up.statusCode ?? 502, outHeaders);
    up.pipe(res);
  });

  upstream.on('timeout', () => upstream.destroy(new Error('upstream timeout')));
  upstream.on('error', (error) => {
    // 인증키가 담긴 쿼리스트링은 남기지 않습니다
    console.error(`[proxy] ${route.prefix} ${url.pathname} 실패: ${error.message}`);
    if (!res.headersSent) sendText(res, 502, '외부 서버에 연결하지 못했어요');
    else res.destroy();
  });
  req.on('close', () => {
    if (!res.writableEnded) upstream.destroy();
  });
  upstream.end();
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method Not Allowed');

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return sendText(res, 400, 'Bad Request');
  }
  let file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return sendText(res, 403, 'Forbidden');

  let info = await stat(file).catch(() => null);
  if (info?.isDirectory()) {
    // /console → /console/ (안의 console.css 같은 상대 경로가 맞게 풀리도록)
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { location: `${url.pathname}/${url.search}` });
      return res.end();
    }
    file = path.join(file, 'index.html');
    info = await stat(file).catch(() => null);
  }
  if (!info?.isFile()) {
    // 확장자가 있는 주소는 진짜 없는 파일, 나머지는 한 페이지 앱이라 index.html로
    if (path.extname(pathname)) return sendText(res, 404, 'Not Found');
    file = path.join(ROOT, 'index.html');
    info = await stat(file).catch(() => null);
    if (!info) return sendText(res, 500, 'dist/index.html이 없어요. 먼저 npm run build를 실행하세요.');
  }

  res.writeHead(200, {
    'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': info.size,
    // 해시가 붙은 빌드 산출물은 오래 캐시하고, index.html은 매번 새로 확인
    'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    handleApiRequest(req.method ?? 'GET', url, process.env)
      .then((response) => (response ? sendNodeResponse(res, response) : sendText(res, 404, 'Not Found')))
      .catch((error) => {
        console.error('[api]', error instanceof Error ? error.name : error);
        if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
      });
    return;
  }
  const route = PROXIES.find((r) => url.pathname === r.prefix || url.pathname.startsWith(r.prefix + '/'));
  if (route) return proxy(req, res, route, url);
  serveStatic(req, res, url).catch((error) => {
    console.error('[static]', error);
    if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`혼저맑음 → http://localhost:${PORT}`);
});
