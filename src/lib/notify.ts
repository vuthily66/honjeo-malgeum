import { withBase } from './basePath';

/** 브라우저 알림 (서버 푸시가 아니라, 앱이나 탭이 열려 있는 동안 이 기기에서 바로 띄움) */

export type NotifyPermission = NotificationPermission | 'unsupported';

export const notifyPermission = (): NotifyPermission => ('Notification' in window ? Notification.permission : 'unsupported');

/** 반드시 누른 직후에 부를 것 (브라우저가 그 밖에는 물어보지 못하게 막음) */
export async function askNotifyPermission(): Promise<NotifyPermission> {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission === 'default' ? Notification.requestPermission() : Notification.permission;
}

export async function showNotification(title: string, body: string): Promise<void> {
  if (notifyPermission() !== 'granted') return;
  const options: NotificationOptions = { body, icon: withBase('icons/icon-192.png'), tag: 'weather-change' };
  try {
    // 안드로이드 크롬은 서비스 워커로만 알림을 띄울 수 있음
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.active) return await registration.showNotification(title, options);
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch (error) {
    console.warn('알림을 띄우지 못했어요', error);
  }
}
