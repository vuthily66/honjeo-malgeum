// Vercel 함수: 날씨·CCTV 오픈API 중계 (인증키는 Vercel 환경 변수 KMA_API_KEY · ITS_CCTV_API_KEY)
// vercel.json 이 /api/status · /api/kma/* · /api/its/* 를 ?__svc=…&__path=… 로 이 함수에 넘깁니다.
import { handleApiRequest } from '../server/apiProxy.mjs';

function originalUrl(request) {
  const url = new URL(request.url);
  const svc = url.searchParams.get('__svc');
  if (!svc) return url;
  const sub = url.searchParams.get('__path') ?? '';
  url.searchParams.delete('__svc');
  url.searchParams.delete('__path');
  // Vercel이 rewrite의 ':path*' 값을 'path'로도 덧붙임 — 남겨 두면 관광공사 API가 잘못된 파라미터로 거절합니다
  url.searchParams.delete('path');
  url.pathname = svc === 'status' ? '/api/status' : `/api/${svc}/${sub}`.replace(/\/+$/, '');
  return url;
}

async function handle(request) {
  return (
    (await handleApiRequest(request.method, originalUrl(request), process.env)) ??
    new Response('Not Found', { status: 404 })
  );
}

export const GET = handle;
export const HEAD = handle;
