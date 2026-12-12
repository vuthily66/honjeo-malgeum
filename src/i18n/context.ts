import { createContext, useContext } from 'react';
import type { RegionId } from '../types/weather';
import type { Lang, RegionText, SpotText } from './types';
import type { Messages } from './messages';
import { ko } from './messages/ko';

export interface PlaceNames {
  /** 이 이름표의 언어 (야간 관광지처럼 데이터에 언어별 이름이 있는 경우) */
  lang: Lang;
  region: (id: RegionId) => RegionText;
  regionName: (id: RegionId) => string;
  spot: (id: string) => SpotText;
  spotName: (id: string) => string;
  cctvName: (id: string, fallback: string) => string;
}

export interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Messages;
  /** 음성 인식·합성용 BCP-47 태그 (ko-KR, en-US …) */
  bcp47: string;
  place: PlaceNames;
}

/** 번역이 빠진 장소는 한국어 원문으로 대신 보여줍니다 */
export function placeNames(t: Messages, lang: Lang): PlaceNames {
  const fallback = ko.places;
  const region = (id: RegionId) => t.places.regions[id] ?? fallback.regions[id];
  const spot = (id: string) => t.places.spots[id] ?? fallback.spots[id] ?? { name: id, description: '' };
  return {
    lang,
    region,
    regionName: (id) => region(id).name,
    spot,
    spotName: (id) => spot(id).name,
    cctvName: (id, name) => t.places.cctvs[id] ?? fallback.cctvs[id] ?? name,
  };
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n은 I18nProvider 안에서만 쓸 수 있어요');
  return value;
}
