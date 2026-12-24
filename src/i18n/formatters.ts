import { useMemo } from 'react';
import { useI18n } from './context';
import { dateFromKey } from '../lib/booking';

/** 언어별 금액·날짜 표기 (12,000원 / ₩12,000 …, 12월 12일 (토) / Sat, Dec 12 …) */
export function useFormat() {
  const { t, bcp47 } = useI18n();
  return useMemo(() => {
    const number = new Intl.NumberFormat(bcp47);
    const day = new Intl.DateTimeFormat(bcp47, { month: 'short', day: 'numeric', weekday: 'short', timeZone: 'Asia/Seoul' });
    const dateTime = new Intl.DateTimeFormat(bcp47, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Seoul',
    });
    const date = new Intl.DateTimeFormat(bcp47, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Seoul' });
    const relative = new Intl.RelativeTimeFormat(bcp47, { numeric: 'always', style: 'short' });
    return {
      won: (amount: number) => t.spotInfo.won(number.format(amount)),
      /** 'YYYY-MM-DD' → 12월 12일 (토) */
      day: (key: string) => day.format(dateFromKey(key)),
      /** 2026년 12월 12일 */
      date: (iso: string) => date.format(new Date(iso)),
      dateTime: (iso: string) => dateTime.format(new Date(iso)),
      /** 5분 전 · 2시간 전 (1분 안이면 null → 화면에서 ‘방금’) */
      ago: (iso: string, now: Date): string | null => {
        const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60_000);
        if (minutes < 1) return null;
        return minutes < 60 ? relative.format(-minutes, 'minute') : relative.format(-Math.floor(minutes / 60), 'hour');
      },
    };
  }, [t, bcp47]);
}
