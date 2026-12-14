// Netlify 함수: 날씨·CCTV 오픈API 중계 (인증키는 Netlify 환경 변수 KMA_API_KEY · ITS_CCTV_API_KEY)
import { handleApiRequest } from '../../server/apiProxy.mjs';

export default async (request) =>
  (await handleApiRequest(request.method, new URL(request.url), process.env)) ??
  new Response('Not Found', { status: 404 });

export const config = { path: ['/api/status', '/api/kma/*', '/api/its/*', '/api/tour/*'] };
