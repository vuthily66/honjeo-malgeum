/**
 * 데모 기능 스위치 — 할인 티켓 · 결제 · QR · 맑음 포인트 · 예시(가짜) 여행자 제보
 *
 * 실제 결제·입장·다른 사람과의 제보 공유가 아직 연결되지 않은 기능이라, 실제 이용자가 진짜로 오해하지 않도록
 * 기본은 꺼져 있습니다. 발표·시연 때만 주소에 ?demo=1 을 붙여 켜고, ?demo=0 으로 끕니다.
 * (이 기기에 기억되며, 폰 목업 안 앱(iframe)도 같은 저장소를 읽습니다)
 */
const KEY = 'jeju-weather-escape:demo';

function readDemo(): boolean {
  try {
    const asked = new URLSearchParams(window.location.search).get('demo');
    if (asked === '1' || asked === '0') {
      if (asked === '1') window.localStorage.setItem(KEY, '1');
      else window.localStorage.removeItem(KEY);
      return asked === '1';
    }
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** 페이지를 열 때 한 번 정해집니다 (바꾸려면 ?demo=1 / ?demo=0 으로 다시 열기) */
export const DEMO = readDemo();
