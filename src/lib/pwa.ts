/** PWA 도우미: 서비스 워커 등록 · 설치 상태 · 설치 안내 */

import { withBase } from './basePath';

/** 배포 빌드에서만 서비스 워커를 등록합니다 (개발 서버에서는 Vite 핫 리로드와 부딪혀서 끕니다) */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(withBase('sw.js'), { scope: withBase('') }).catch((error: unknown) => {
      console.warn('서비스 워커 등록 실패', error);
    });
  });
}

const ENTRY = /assets\/index-[\w-]+\.js/;
const TRIED_KEY = 'jeju-weather-escape:updated';

/**
 * 휴대폰은 숨겨 둔 앱·탭을 다시 꺼낼 때 새로고침하지 않아 예전 화면이 며칠씩 남습니다.
 * 다시 보일 때 새로 배포된 버전이 있는지 확인하고, 있으면 새로고침합니다 (?tab 주소가 있어 보던 화면은 유지).
 */
export function refreshWhenUpdated(): void {
  if (!import.meta.env.PROD || window.parent !== window) return; // 폰 목업 안의 앱은 바깥 창이 함께 새로고침
  const current = [...document.scripts].map((script) => ENTRY.exec(script.src)?.[0]).find(Boolean);
  if (!current) return;
  let checking = false;

  const check = async () => {
    if (document.visibilityState !== 'visible' || checking) return;
    checking = true;
    try {
      const response = await fetch(withBase(''), { cache: 'no-store' });
      const latest = response.ok ? ENTRY.exec(await response.text())?.[0] : undefined;
      if (!latest || latest === current || isTyping()) return;
      // 같은 버전으로 두 번 새로고침하지 않음 (무한 반복 방지)
      if (window.sessionStorage.getItem(TRIED_KEY) === latest) return;
      window.sessionStorage.setItem(TRIED_KEY, latest);
      window.location.reload();
    } catch {
      // 오프라인이거나 저장소를 못 쓰면 지금 화면을 그대로 둠
    } finally {
      checking = false;
    }
  };
  document.addEventListener('visibilitychange', () => void check());
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) void check();
  });
}

/** 쓰던 글(제보 메모·AI 질문)이 있으면 새로고침으로 지우지 않음 (닉네임 칸은 미리 채워지므로 제외) */
function isTyping(): boolean {
  const pages = [document, ...[...document.querySelectorAll('iframe')].map((frame) => frame.contentDocument)];
  return pages.some((page) =>
    [...(page?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type="text"]:not([autocomplete="nickname"]), input:not([type]), textarea') ?? [])].some(
      (field) => field.value.trim() !== '',
    ),
  );
}

/** 홈 화면 아이콘으로 열려 있는지 (주소창 없는 앱 모드) */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export type InstallPlatform = 'ios' | 'android' | 'other';

export function installPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  // iPadOS 13+는 데스크톱 Safari처럼 보이므로 터치 지점 수로 구분합니다
  const iOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (iOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

/** Chrome·Edge·삼성 인터넷이 주는 설치 이벤트 (표준 타입에 아직 없음) */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * beforeinstallprompt는 페이지가 뜨자마자 한 번만 오므로, React가 그리기 전에 미리 붙잡아 둡니다.
 * 설치 안내 카드가 나중에 구독해서 씁니다.
 */
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

export function captureInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // 브라우저 기본 미니 배너 대신 우리 카드에서 설치
    deferredPrompt = event as BeforeInstallPromptEvent;
    listeners.forEach((listener) => listener());
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    listeners.forEach((listener) => listener());
  });
}

export const getInstallPrompt = () => deferredPrompt;

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  await event.prompt();
  const { outcome } = await event.userChoice;
  deferredPrompt = null;
  listeners.forEach((listener) => listener());
  return outcome === 'accepted';
}
