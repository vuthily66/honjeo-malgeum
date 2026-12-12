/* 제주 맑음 대피소 · 서비스 워커
 *
 * - 앱 화면(HTML·JS·CSS·아이콘)은 캐시해서 홈 화면에서 열 때 바로 뜨게 합니다.
 *   · 빌드 산출물(/assets/*, 해시 파일명): 캐시 우선 — 파일 이름이 바뀌므로 오래 둬도 안전
 *   · 페이지(index.html): 캐시를 먼저 보여 주고 뒤에서 새 버전 받기 (stale-while-revalidate)
 * - 날씨 API(/api/*)·CCTV 영상(/media/*)·외부 주소는 절대 캐시하지 않습니다 (항상 실시간).
 * 배포할 때 화면이 바뀌면 VERSION을 올리지 않아도 됩니다. 새 index.html이 새 해시 파일을 가리키기 때문입니다.
 */
const VERSION = 'v1';
const SHELL_CACHE = `jeju-shell-${VERSION}`;
const ASSET_CACHE = `jeju-assets-${VERSION}`;
const SHELL_URLS = [
  '/',
  '/manifest.json',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await shell.addAll(SHELL_URLS);
      // index.html이 가리키는 빌드 파일도 미리 받아 둬서 두 번째 실행부터 오프라인에서도 열리게
      const html = await (await shell.match('/')).text();
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
      if (assets.length) await (await caches.open(ASSET_CACHE)).addAll(assets);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      for (const key of await caches.keys()) {
        if (key.startsWith('jeju-') && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(staleWhileRevalidate(event, '/'));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json' || url.pathname === '/favicon.svg') {
    event.respondWith(staleWhileRevalidate(event, url.pathname));
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/** 캐시된 화면을 바로 돌려주고, 뒤에서 새 버전을 받아 다음 실행에 씁니다 */
async function staleWhileRevalidate(event, key) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(key);
  const network = fetch(event.request)
    .then(async (response) => {
      if (response.ok && response.type === 'basic') {
        await cache.put(key, response.clone());
        if (key === '/') await precacheAssetsOf(response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) ?? new Response('오프라인이에요. 인터넷에 연결한 뒤 다시 열어 주세요.', {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}

/** 새 index.html이 가리키는 빌드 파일을 미리 받아 둡니다 (다음 실행 때 새 화면이 바로 뜨도록) */
async function precacheAssetsOf(response) {
  const html = await response.text();
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  const cache = await caches.open(ASSET_CACHE);
  for (const asset of assets) {
    if (!(await cache.match(asset))) await cache.add(asset).catch(() => {});
  }
}
