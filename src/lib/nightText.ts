import type { NightHours } from '../data/nightSpots';
import type { Messages } from '../i18n/messages';
import type { OpenState } from './nightLogic';

/** 영업중 / 입장마감 임박 · 21:20까지 (35분 남음) / 영업 전 · 18:00 오픈 … */
export function openStatusText(open: OpenState, t: Messages): string {
  switch (open.status) {
    case 'closingSoon':
      return t.night.status.closingSoon({ time: open.at ?? '', minutes: open.minutesLeft ?? 0 });
    case 'beforeOpen':
      return t.night.status.beforeOpen(open.at ?? '');
    default:
      return t.night.status[open.status];
  }
}

/** 18:00~24:00 · 조명 ~22:00 · 09:00~22:00 · 입장 마감 21:20 · 야외 · 시간 제한 없음 */
export function hoursText(hours: NightHours | null, t: Messages): string {
  if (!hours) return t.night.alwaysOpen;
  if (hours.lighting) return t.night.lighting(hours.close);
  const range = `${hours.open}~${hours.close}`;
  return hours.lastEntry ? `${range} · ${t.night.lastEntry(hours.lastEntry)}` : range;
}
