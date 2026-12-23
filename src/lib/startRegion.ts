import { REGION_BY_ID } from '../data/jeju';
import type { RegionId } from '../types/weather';

/**
 * 첫 화면 지도 퍼즐에서 ‘이 지역 보러 가기’를 누른 권역.
 * 카카오 로그인으로 페이지가 새로 열려도 이어지도록 이 탭에만 잠깐 적어 두고, 메인 화면이 열리면 지웁니다.
 */
const KEY = 'jeju-start-region';

export function setStartRegion(id: RegionId | null) {
  try {
    if (id) sessionStorage.setItem(KEY, id);
    else sessionStorage.removeItem(KEY);
  } catch {
    // 저장할 수 없으면 평소처럼 홈에서 시작
  }
}

export function getStartRegion(): RegionId | null {
  try {
    const id = sessionStorage.getItem(KEY);
    return id && id in REGION_BY_ID ? (id as RegionId) : null;
  } catch {
    return null;
  }
}
