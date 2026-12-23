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
  /** (선택) 커뮤니티 제보 공유: Supabase 프로젝트 주소와 공개 키(publishable/anon). 비밀 키(secret/service_role)는 절대 넣지 마세요 */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_KEY?: string;
  /** (선택) 앱을 닫아도 오는 알림: 웹 푸시(VAPID) 공개 키. 짝이 되는 비밀 키는 Supabase 함수에만 넣습니다 */
  readonly VITE_VAPID_PUBLIC_KEY?: string;
  /** (선택) 카카오맵 위성지도: 카카오 JavaScript 키 (공개 키, 등록한 도메인에서만 동작) */
  readonly VITE_KAKAO_MAP_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
