import { isLang, type Lang } from '../i18n/types';
import { DEMO } from './demo';

/**
 * 기기 목업 콘솔(public/console/) · PC용 폰 목업 화면(PhoneShell)과 그 안 iframe 앱 사이의 연결.
 * 콘솔이 앱을 iframe(`/?console=1&safeTop=…&safeBottom=…`)으로 띄우고, postMessage로 화면을 옮기거나 기기를 바꿉니다.
 * 같은 출처(origin)의 부모 창이 보낸 메시지만 받습니다. 콘솔 밖에서 열면 아무 일도 하지 않습니다.
 */

export type ConsoleScreen = 'home' | 'map' | 'cctv' | 'tickets' | 'community' | 'ai';
// ‘내 티켓’은 데모 기능이라 데모 모드(?demo=1)에서만
export const CONSOLE_SCREENS: readonly ConsoleScreen[] = (['home', 'map', 'cctv', 'tickets', 'community', 'ai'] as const).filter(
  (id) => DEMO || id !== 'tickets',
);
export const isConsoleScreen = (value: unknown): value is ConsoleScreen => CONSOLE_SCREENS.includes(value as ConsoleScreen);

export type ConsoleCommand =
  | { type: 'go'; id: ConsoleScreen }
  | { type: 'device'; safeTop: number; safeBottom: number }
  | { type: 'lang'; value: Lang };

export type AppMessage =
  | { type: 'ready'; lang: Lang }
  | { type: 'screen'; id: ConsoleScreen }
  | { type: 'lang'; value: Lang }
  /** 🌙 밤 여행 모드: 목업 상태바·홈 바를 흰색으로 */
  | { type: 'theme'; night: boolean };

export const IN_CONSOLE =
  typeof window !== 'undefined' &&
  window.parent !== window &&
  new URLSearchParams(window.location.search).has('console');

const toPx = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 200 ? n : null;
};

/** 목업 기기의 상태바·홈 바 높이를 CSS 변수(--safe-top/--safe-bottom)로 (iframe 안에서는 env()가 0이라서) */
function applySafeArea(top: unknown, bottom: unknown) {
  const style = document.documentElement.style;
  const t = toPx(top);
  const b = toPx(bottom);
  if (t !== null) style.setProperty('--safe-top', `${t}px`);
  if (b !== null) style.setProperty('--safe-bottom', `${b}px`);
}

/** 첫 화면을 그리기 전에 주소의 safeTop/safeBottom을 적용 */
export function initConsoleFromUrl() {
  if (!IN_CONSOLE) return;
  const query = new URLSearchParams(window.location.search);
  applySafeArea(query.get('safeTop'), query.get('safeBottom'));
}

export function postToConsole(message: AppMessage) {
  if (IN_CONSOLE) window.parent.postMessage(message, window.location.origin);
}

/** 콘솔이 보낸 명령을 받습니다. 기기 변경(안전영역)은 여기서 바로 처리하고 나머지는 handler로 */
export function onConsoleCommand(handler: (command: ConsoleCommand) => void): () => void {
  if (!IN_CONSOLE) return () => undefined;
  const listener = (event: MessageEvent) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    const data = event.data as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'device') {
      applySafeArea(data.safeTop, data.safeBottom);
      handler({ type: 'device', safeTop: Number(data.safeTop), safeBottom: Number(data.safeBottom) });
    } else if (data.type === 'go' && isConsoleScreen(data.id)) {
      handler({ type: 'go', id: data.id as ConsoleScreen });
    } else if (data.type === 'lang' && isLang(data.value)) {
      handler({ type: 'lang', value: data.value });
    }
  };
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}
