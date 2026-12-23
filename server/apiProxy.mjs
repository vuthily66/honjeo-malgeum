/**
 * 날씨·CCTV 오픈API 중계 — 인증키는 서버에서만 붙입니다 (브라우저 코드·주소에는 키가 없음)
 *
 *   GET /api/status          →  { kma, its, tour }: boolean  (키가 설정돼 있는지만 알려 줌)
 *   GET /api/kma/<경로>?...  →  https://apis.data.go.kr/<경로>?serviceKey=<KMA_API_KEY>&...
 *   GET /api/its/<경로>?...  →  https://openapi.its.go.kr:9443/<경로>?apiKey=<ITS_CCTV_API_KEY>&...
 *   GET /api/tour/<경로>?... →  https://apis.data.go.kr/<경로>?serviceKey=<TOUR_API_KEY 또는 KMA_API_KEY>&...  (한국관광공사 행사·축제)
 *
 * 한 파일을 네 곳에서 같이 씁니다: 개발 서버(vite.config.ts) · npm start(server.mjs)
 * · Netlify 함수(netlify/functions/api.mjs) · Vercel 함수(api/proxy.mjs).
 *
 * 키 환경 변수: KMA_API_KEY, ITS_CCTV_API_KEY  (VITE_ 를 붙이지 마세요 — VITE_ 값은 브라우저 코드에 들어갈 수 있습니다)
 * 예전 이름 VITE_KMA_API_KEY / VITE_ITS_CCTV_API_KEY 도 서버에서만 읽어 그대로 동작합니다.
 *
 * 키로 아무 주소나 부를 수 없게, 앱이 실제로 쓰는 오퍼레이션만 허용합니다.
 */

const UPSTREAM_TIMEOUT_MS = 15_000;

const SERVICES = {
  kma: {
    upstream: 'https://apis.data.go.kr',
    allow: /^\/1360000\/VilageFcstInfoService_2\.0\/(getUltraSrtNcst|getUltraSrtFcst|getVilageFcst)$/,
    keyParam: 'serviceKey',
    envNames: ['KMA_API_KEY', 'VITE_KMA_API_KEY'],
  },
  its: {
    upstream: 'https://openapi.its.go.kr:9443',
    allow: /^\/cctvInfo$/,
    keyParam: 'apiKey',
    envNames: ['ITS_CCTV_API_KEY', 'VITE_ITS_CCTV_API_KEY'],
  },
  // 한국관광공사 TourAPI(국문 관광정보 서비스): 행사·축제 목록, 장소 검색, 이용 정보.
  // 공공데이터포털 인증키는 계정마다 하나라서, 같은 계정으로 TourAPI 활용신청을 했다면 기상청 키를 그대로 씁니다.
  tour: {
    upstream: 'https://apis.data.go.kr',
    allow: /^\/B551011\/KorService2\/(searchFestival2|searchKeyword2|detailIntro2|detailInfo2)$/,
    keyParam: 'serviceKey',
    envNames: ['TOUR_API_KEY', 'KMA_API_KEY', 'VITE_KMA_API_KEY'],
    // 행사 목록은 하루에 몇 번 바뀌지 않으므로 오래 캐시
    sMaxAge: 3600,
    // 키 미승인 등 오류도 200으로 오므로, 정상 답(0000)일 때만 캐시
    okBody: /"resultCode"\s*:\s*"0000"/,
  },
};

const readKey = (env, service) => {
  for (const name of SERVICES[service].envNames) {
    const value = (env[name] ?? '').trim();
    if (value) return value;
  }
  return '';
};

const json = (status, body, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache },
  });

/**
 * /api/status · /api/kma/* · /api/its/* 요청이면 응답을, 아니면 null을 돌려줍니다.
 * @param {string} method
 * @param {URL} url
 * @param {Record<string, string | undefined>} env
 * @returns {Promise<Response | null>}
 */
export async function handleApiRequest(method, url, env) {
  if (url.pathname === '/api/status') {
    return json(200, {
      kma: readKey(env, 'kma') !== '',
      its: readKey(env, 'its') !== '',
      tour: readKey(env, 'tour') !== '',
    });
  }
  const match = /^\/api\/(kma|its|tour)(\/.*)?$/.exec(url.pathname);
  if (!match) return null;
  if (method !== 'GET' && method !== 'HEAD') return json(405, { error: 'METHOD_NOT_ALLOWED' });

  const service = SERVICES[match[1]];
  const subPath = match[2] ?? '/';
  if (!service.allow.test(subPath)) return json(404, { error: 'NOT_ALLOWED' });
  const key = readKey(env, match[1]);
  if (!key) return json(503, { error: 'NO_KEY' });

  // 브라우저가 보낸 키 자리는 버리고 서버의 키를 붙입니다.
  // 공공데이터포털 'Encoding' 키(이미 %로 인코딩됨)는 그대로, 'Decoding' 키는 인코딩해서
  const params = new URLSearchParams(url.search);
  for (const name of [...params.keys()]) {
    if (name.toLowerCase() === service.keyParam.toLowerCase()) params.delete(name);
  }
  const encodedKey = key.includes('%') ? key : encodeURIComponent(key);
  const rest = params.toString();
  const target = `${service.upstream}${subPath}?${service.keyParam}=${encodedKey}${rest ? `&${rest}` : ''}`;

  let upstream;
  try {
    upstream = await fetch(target, {
      method: 'GET',
      headers: { accept: 'application/json, application/xml;q=0.9, */*;q=0.8', 'user-agent': 'honjeo-malgeum' },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      redirect: 'follow',
    });
  } catch (error) {
    // 키가 들어간 주소는 로그에 남기지 않습니다
    console.error(`[api] ${url.pathname} 실패: ${error instanceof Error ? error.name : 'error'}`);
    return json(502, { error: 'UPSTREAM_UNREACHABLE' });
  }

  const body = method === 'HEAD' ? null : await upstream.arrayBuffer();
  const cacheable =
    upstream.ok && (!service.okBody || (body !== null && service.okBody.test(new TextDecoder().decode(body))));
  return new Response(body, {
    status: upstream.status,
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      // 같은 질문은 잠깐 캐시해 호출 한도를 아낍니다 (기상청 실황은 한 시간에 한 번 바뀜)
      'cache-control': cacheable ? `public, max-age=60, s-maxage=${service.sMaxAge ?? 300}` : 'no-store',
    },
  });
}

/**
 * Node http 응답(res)으로 Web Response를 내보냅니다 (server.mjs · vite 개발 서버용)
 * @param {import('node:http').ServerResponse} res
 * @param {Response} response
 */
export async function sendNodeResponse(res, response) {
  const headers = {};
  response.headers.forEach((value, name) => {
    headers[name] = value;
  });
  const body = response.body ? Buffer.from(await response.arrayBuffer()) : null;
  if (body) headers['content-length'] = String(body.length);
  res.writeHead(response.status, headers);
  res.end(body ?? undefined);
}
