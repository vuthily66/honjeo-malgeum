/**
 * 앱이 놓인 경로 기준 주소. 보통은 `/`, GitHub Pages에서는 `/honjeo-malgeum/` (vite.config.ts의 base).
 * public/ 안의 파일(사진·아이콘·지도 그림)은 이 함수로 주소를 만들어야 두 곳 모두에서 열립니다.
 */
export const withBase = (path: string): string => import.meta.env.BASE_URL + path.replace(/^\/+/, '');
