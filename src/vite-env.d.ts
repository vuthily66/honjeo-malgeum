/// <reference types="vite/client" />

/**
 * 브라우저 코드에 들어가는 환경 변수 (VITE_ 로 시작) — 인증키는 여기 두지 않습니다.
 * 인증키 KMA_API_KEY · ITS_CCTV_API_KEY 는 서버(server/apiProxy.mjs)에서만 읽습니다.
 */
interface ImportMetaEnv {
  /** (선택) 기상청 API 중계 주소 — 그 중계가 인증키를 붙여야 합니다 */
  readonly VITE_KMA_BASE_URL?: string;
  /** (선택) ITS API 중계 주소 — 그 중계가 인증키를 붙여야 합니다 */
  readonly VITE_ITS_BASE_URL?: string;
  /** (선택) 배포용 제주 재난안전 CCTV 스트림 프록시 주소 (기본: 같은 출처의 /media/api) */
  readonly VITE_JEJU_CCTV_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
