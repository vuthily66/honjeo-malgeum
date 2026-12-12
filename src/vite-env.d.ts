/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 공공데이터포털 기상청_단기예보 조회서비스 인증키 */
  readonly VITE_KMA_API_KEY?: string;
  /** 국가교통정보센터(ITS) CCTV 오픈API 인증키 */
  readonly VITE_ITS_CCTV_API_KEY?: string;
  /** (선택) 배포용 기상청 API 프록시 주소 */
  readonly VITE_KMA_BASE_URL?: string;
  /** (선택) 배포용 ITS API 프록시 주소 */
  readonly VITE_ITS_BASE_URL?: string;
  /** (선택) 배포용 제주 재난안전 CCTV 스트림 프록시 주소 (기본: 같은 출처의 /media/api) */
  readonly VITE_JEJU_CCTV_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
