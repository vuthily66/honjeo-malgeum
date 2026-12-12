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
    return {
      won: (amount: number) => t.spotInfo.won(number.format(amount)),
      /** 'YYYY-MM-DD' → 12월 12일 (토) */
      day: (key: string) => day.format(dateFromKey(key)),
      dateTime: (iso: string) => dateTime.format(new Date(iso)),
    };
  }, [t, bcp47]);
}
