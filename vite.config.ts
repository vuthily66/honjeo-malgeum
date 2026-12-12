import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * 공공데이터포털(기상청)·국가교통정보센터(ITS) 오픈API는 브라우저에서 직접 호출하면
 * CORS로 막히는 경우가 많아, 개발 서버(npm run dev)와 미리보기 서버(npm run preview)에서 프록시로 우회합니다.
 *
 *   /api/kma/**  →  https://apis.data.go.kr/**
 *   /api/its/**  →  https://openapi.its.go.kr:9443/**
 *
 * 정적 호스팅에 배포할 때는 같은 경로의 서버리스 프록시를 두거나,
 * .env 의 VITE_KMA_BASE_URL / VITE_ITS_BASE_URL 로 프록시 주소를 지정하세요. (README 참고)
 */
const apiProxy = {
  '/api/kma': {
    target: 'https://apis.data.go.kr',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/kma/, ''),
  },
  '/api/its': {
    target: 'https://openapi.its.go.kr:9443',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/its/, ''),
  },
  // 제주 재난안전대책본부 실시간 CCTV(HLS). 스트림 서버가 CORS 헤더를 주지 않아 같은 출처로 중계합니다.
  // 재생목록 안의 조각(ts) 주소도 /media/api/... 로 시작하므로 경로를 바꾸지 않고 그대로 넘깁니다.
  '/media/api': {
    target: 'http://59.8.86.94:8080',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: apiProxy },
  preview: { port: 4173, proxy: apiProxy },
  // hls.js(약 600kB)는 CCTV 영상을 재생할 때만 동적으로 불러오는 별도 청크라 첫 화면 로딩과 무관합니다
  build: { chunkSizeWarningLimit: 700 },
});
