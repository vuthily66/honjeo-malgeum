import { createContext, useContext } from 'react';
import type { DerivedWeather, RegionId } from '../types/weather';
import type { BookTarget } from '../lib/booking';
import type { SpotOutlook } from '../lib/spotForecast';
import type { UserLocation } from './useUserLocation';

export type BookingTab = 'info' | 'ticket';

/** 관광지 카드 → 상세·예매 시트 (Dashboard가 제공) */
export interface BookingApi {
  open: (target: BookTarget, tab: BookingTab) => void;
  /** 쿠폰 조건 판단용: 지금 내가 있는 권역과 그 날씨 */
  /** 화면 아래에 잠깐 뜨는 알림 */
  notify: (message: string) => void;
  currentId: RegionId;
  currentWeather: DerivedWeather | null;
  userLocation: UserLocation | null;
  now: Date;
  /** 도착할 때 날씨와 대신 갈 곳 (날씨를 받지 못했으면 null) */
  outlookOf: (target: BookTarget) => SpotOutlook | null;
  /** 권역 관광지 목록으로 이동 (열린 시트는 닫음) */
  showRegion: (id: RegionId) => void;
}

export const BookingContext = createContext<BookingApi | null>(null);

/** 시트를 열 수 없는 곳(제공자 밖)에서는 null */
export const useBooking = () => useContext(BookingContext);
