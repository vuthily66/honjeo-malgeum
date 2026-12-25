/* 혼저맑음 (Honjeo Malgeum) · 서비스 워커
 *
 * - 앱 화면(HTML·JS·CSS·아이콘)은 캐시해서 홈 화면에서 열 때 바로 뜨게 합니다.
 *   · 빌드 산출물(/assets/*, 해시 파일명): 캐시 우선 — 파일 이름이 바뀌므로 오래 둬도 안전
 *   · 페이지(index.html): 네트워크 먼저 — 새로 배포한 화면이 바로 보이고, 오프라인이면 캐시된 화면
 * - 날씨 API(/api/*)·CCTV 영상(/media/*)·외부 주소는 절대 캐시하지 않습니다 (항상 실시간).
 * 배포할 때 화면이 바뀌면 VERSION을 올리지 않아도 됩니다. 새 index.html이 새 해시 파일을 가리키기 때문입니다.
 */
const VERSION = 'v5';
// 앱이 놓인 경로 (/ 또는 GitHub Pages의 /honjeo-malgeum/). 모든 주소를 이 경로 기준으로 씁니다
const BASE = new URL(self.registration.scope).pathname;
const at = (path) => BASE + path;
const ASSET_LINK = new RegExp(`(?:src|href)="(${BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}assets/[^"]+)"`, 'g');
const SHELL_CACHE = `jeju-shell-${VERSION}`;
const ASSET_CACHE = `jeju-assets-${VERSION}`;
const SHELL_URLS = ['', 'manifest.json', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'].map(at);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await shell.addAll(SHELL_URLS);
      // index.html이 가리키는 빌드 파일도 미리 받아 둬서 두 번째 실행부터 오프라인에서도 열리게
      const html = await (await shell.match(BASE)).text();
      const assets = [...html.matchAll(ASSET_LINK)].map((match) => match[1]);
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

/** 앱을 닫아 둔 사이 서버가 보낸 날씨 변동 알림 (supabase/functions/weather-push). 받으면 반드시 띄워야 구독이 유지됨 */
self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data?.json() ?? {};
  } catch {
    // 내용을 읽지 못하면 앱 이름만
  }
  event.waitUntil(
    self.registration.showNotification(message.title || '혼저맑음', {
      body: message.body || '',
      icon: at('icons/icon-192.png'),
      tag: 'weather-change',
      renotify: true,
    }),
  );
});

/** 날씨 변동 알림을 누르면 열려 있는 앱으로 (없으면 새로 열기) */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => client.frameType === 'top-level' && new URL(client.url).pathname.startsWith(BASE));
      if (open) await open.focus();
      else await self.clients.openWindow(BASE);
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(at('api/')) || url.pathname.startsWith(at('media/')) || url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/')) return;
  // 기기 목업 콘솔은 앱 화면이 아니므로 그대로 네트워크로 (앱 index.html로 바꿔치기하지 않게)
  if (url.pathname.startsWith(at('console/')) || url.pathname === at('console')) return;
  // 개인정보처리방침·이용약관도 앱 화면이 아닌 별도 문서
  if (url.pathname === at('privacy.html') || url.pathname === at('terms.html') || url.pathname === at('licenses.html') || url.pathname === at('legal.css')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(event, BASE));
    return;
  }
  // 관광지 사진(public/photos)은 한 번 본 뒤로는 저장해 둔 것을 씀 — 파일을 바꾸면 이름을 바꿀 것
  if (url.pathname.startsWith(at('assets/')) || url.pathname.startsWith(at('photos/')) || url.pathname.startsWith(at('map/'))) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (url.pathname.startsWith(at('icons/')) || url.pathname === at('manifest.json') || url.pathname === at('favicon.svg')) {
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
        if (key === BASE) await precacheAssetsOf(response.clone());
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

/** 페이지: 네트워크에서 새로 받고(받은 것은 캐시에 저장), 안 되면 캐시된 화면 */
async function networkFirst(event, key) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(event.request);
    if (response.ok && response.type === 'basic') {
      await cache.put(key, response.clone());
      event.waitUntil(precacheAssetsOf(response.clone()));
    }
    return response;
  } catch {
    return (await cache.match(key)) ?? new Response('오프라인이에요. 인터넷에 연결한 뒤 다시 열어 주세요.', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}

/** 새 index.html이 가리키는 빌드 파일을 미리 받아 둡니다 (다음 실행 때 새 화면이 바로 뜨도록) */
async function precacheAssetsOf(response) {
  const html = await response.text();
  const assets = [...html.matchAll(ASSET_LINK)].map((match) => match[1]);
  const cache = await caches.open(ASSET_CACHE);
  for (const asset of assets) {
    if (!(await cache.match(asset))) await cache.add(asset).catch(() => {});
  }
}
