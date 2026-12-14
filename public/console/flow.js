// 콘솔 하단 플로우 정의 — 앱의 하단 탭 6개
// id는 앱이 알아듣는 화면 이름(src/lib/consoleBridge.ts 의 ConsoleScreen)과 같아야 합니다.
window.FLOW = [
  {
    id: 'home',
    title: '홈 / 대피소',
    desc: '지금 있는 권역의 날씨, 차로 가장 가까운 맑은 곳 추천, 📍 내 위치로 자동 설정',
    edge: '하단 탭',
  },
  {
    id: 'map',
    title: '제주 지도',
    desc: '6개 권역 날씨 지도 · 내 위치 파란 점과 맑은 곳까지 점선 길 · GPS 테스트 위치',
    edge: '하단 탭',
  },
  {
    id: 'cctv',
    title: '실시간 CCTV',
    desc: '해안·산간 도로 카메라 19곳 · 누르면 실제 영상 창',
    edge: '하단 탭',
  },
  {
    id: 'tickets',
    demo: true, // 데모 모드(?demo=1)에서만
    title: '내 티켓',
    desc: '날씨 연동 할인으로 예매한 데모 티켓 · 현장용 QR · 사용 완료 처리',
    edge: '하단 탭',
  },
  {
    id: 'community',
    title: '커뮤니티',
    desc: '지금 하늘 제보 → 1시간 동안 내 추천에 반영 (데모 모드: 예시 제보 · 맑음 포인트)',
    edge: '하단 탭',
  },
  {
    id: 'ai',
    title: 'AI 가이드',
    desc: '글·음성으로 묻고 6개 언어로 답을 듣는 날씨 도우미',
  },
];
