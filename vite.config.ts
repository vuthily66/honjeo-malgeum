import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleApiRequest, sendNodeResponse } from './server/apiProxy.mjs';

/**
 * 공공데이터포털(기상청)·국가교통정보센터(ITS) 오픈API는 개발 서버(npm run dev)·미리보기 서버(npm run preview)가 중계합니다.
 * 인증키(.env 의 KMA_API_KEY · ITS_CCTV_API_KEY)는 이 서버 쪽에서만 붙이므로 브라우저 코드에는 들어가지 않습니다.
 *
 *   /api/status  →  키 설정 여부
 *   /api/kma/**  →  https://apis.data.go.kr/**              (server/apiProxy.mjs)
 *   /api/its/**  →  https://openapi.its.go.kr:9443/**
 */
function apiKeyProxy(env: Record<string, string | undefined>): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return next();
    handleApiRequest(req.method ?? 'GET', url, env)
      .then((response) => (response ? sendNodeResponse(res, response) : next()))
      .catch(next);
  };
  return {
    name: 'api-key-proxy',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

const mediaProxy = {
  // 제주 재난안전대책본부 실시간 CCTV(HLS). 스트림 서버가 CORS 헤더를 주지 않아 같은 출처로 중계합니다.
  // 재생목록 안의 조각(ts) 주소도 /media/api/... 로 시작하므로 경로를 바꾸지 않고 그대로 넘깁니다.
  '/media/api': {
    target: 'http://59.8.86.94:8080',
    changeOrigin: true,
  },
};

export default defineConfig(({ mode }) => ({
  // 앱이 놓일 경로. 보통은 /, GitHub Pages 빌드는 BASE_PATH=/honjeo-malgeum/ (.github/workflows/pages.yml)
  base: process.env.BASE_PATH || '/',
  // VITE_ 가 붙지 않은 키도 서버 쪽(위 플러그인)에서만 읽습니다
  plugins: [react(), tailwindcss(), apiKeyProxy({ ...loadEnv(mode, process.cwd(), ''), ...process.env })],
  server: { port: 5173, proxy: mediaProxy },
  preview: { port: 4173, proxy: mediaProxy },
  // hls.js(약 600kB)는 CCTV 영상을 재생할 때만 동적으로 불러오는 별도 청크라 첫 화면 로딩과 무관합니다
  build: { chunkSizeWarningLimit: 700 },
}));
