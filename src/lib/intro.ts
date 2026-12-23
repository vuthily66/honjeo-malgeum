/**
 * 언어 선택·지도 퍼즐을 보여 줄지. 이미 로그인했거나 둘러보기를 고른 기기에서도 링크로 앱을 열 때마다 보여 줍니다.
 * 다음에는 건너뜁니다: 같은 탭에서 한 번 본 뒤의 새로고침·뒤로 가기, 카카오에서 돌아온 직후, 앱 아이콘의 바로가기(?tab=map 등).
 */
const SEEN_KEY = 'jeju-weather-escape:intro';

export function needsIntro(): boolean {
  try {
    // PC 폰 목업 안에서는 바깥 창이 어떻게 열렸는지를 봄
    const outer = window.parent;
    const params = new URLSearchParams(outer.location.search);
    if (params.has('login') || params.has('tab')) return false;
    const [entry] = outer.performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return entry?.type === 'navigate' || window.sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // 저장하지 못하면 새로고침할 때 한 번 더 보임
  }
}
