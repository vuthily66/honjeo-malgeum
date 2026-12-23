import { createContext, useContext } from 'react';
import type { DerivedWeather, RegionId } from '../types/weather';
import type { BookTarget } from '../lib/booking';
import type { UserLocation } from './useUserLocation';

export type BookingTab = 'info' | 'ticket';

/** 관광지 카드 → 상세·예매 시트 (Dashboard가 제공) */
export interface BookingApi {
  open: (target: BookTarget, tab: BookingTab) => void;
  /** 쿠폰 조건 판단용: 지금 내가 있는 권역과 그 날씨 */
  currentId: RegionId;
  currentWeather: DerivedWeather | null;
  userLocation: UserLocation | null;
}

export const BookingContext = createContext<BookingApi | null>(null);

/** 시트를 열 수 없는 곳(제공자 밖)에서는 null */
export const useBooking = () => useContext(BookingContext);
