/**
 * PC 폰 목업 화면(PhoneShell)에서 고를 수 있는 기기.
 * 값은 기기 목업 콘솔(public/console/devices.js)과 같습니다 — 성읍민속마을 안내 서비스 초기 구성(17f8c00)에서 가져옴.
 *   w/h: CSS 픽셀 화면 크기 · radius: 화면 모서리 · bezel: 테두리 두께
 *   safeTop/safeBottom: 앱이 비워 둘 상태바·홈 바 높이 · buttons: [옆면, top, 높이]
 */
export interface PhoneDevice {
  id: string;
  name: string;
  w: number;
  h: number;
  radius: number;
  bezel: number;
  safeTop: number;
  safeBottom: number;
  os: 'ios' | 'android';
  cutout: 'island' | 'notch' | 'punch';
  frame: string;
  edge: string;
  buttons: ReadonlyArray<readonly ['left' | 'right', number, number]>;
}

export const PHONE_DEVICES: readonly PhoneDevice[] = [
  {
    id: 'iphone15pro',
    name: 'iPhone 15 Pro',
    w: 393, h: 852, radius: 55, bezel: 12,
    safeTop: 54, safeBottom: 34,
    os: 'ios', cutout: 'island',
    frame: '#2b2b2e', edge: '#5d5d62',
    buttons: [['left', 168, 32], ['left', 228, 60], ['left', 300, 60], ['right', 260, 96]],
  },
  {
    id: 'iphone13mini',
    name: 'iPhone 13 mini',
    w: 375, h: 812, radius: 44, bezel: 12,
    safeTop: 50, safeBottom: 34,
    os: 'ios', cutout: 'notch',
    frame: '#1f2a36', edge: '#4a5866',
    buttons: [['left', 150, 30], ['left', 210, 56], ['left', 278, 56], ['right', 240, 90]],
  },
  {
    id: 'galaxys23',
    name: 'Galaxy S23',
    w: 360, h: 780, radius: 34, bezel: 9,
    safeTop: 32, safeBottom: 20,
    os: 'android', cutout: 'punch',
    frame: '#1c1c1e', edge: '#444448',
    buttons: [['right', 190, 80], ['right', 290, 44]],
  },
];

export const findDevice = (id: unknown): PhoneDevice => PHONE_DEVICES.find((d) => d.id === id) ?? PHONE_DEVICES[0];
