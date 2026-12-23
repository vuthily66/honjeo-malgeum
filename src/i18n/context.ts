import { createContext, useContext } from 'react';
import type { RegionId } from '../types/weather';
import { NIGHT_SPOT_BY_ID } from '../data/nightSpots';
import type { Lang, RegionText, SpotText } from './types';
import type { Messages } from './messages';
import { ko } from './messages/ko';

export interface PlaceNames {
  /** 이 이름표의 언어 (야간 관광지처럼 데이터에 언어별 이름이 있는 경우) */
  lang: Lang;
  region: (id: RegionId) => RegionText;
  spot: (id: string) => SpotText;
  /* 문장·버튼 이름에 넣는 장소명: 외국어 화면에서는 ‘번역 이름 (한국어 이름)’ */
  regionName: (id: RegionId) => string;
  spotName: (id: string) => string;
  nightName: (id: string) => string;
  cctvName: (id: string, fallback: string) => string;
  /** 이름 아래 작은 글씨로 따로 보여 줄 때 (PlaceName): 번역 이름만 */
  plain: {
    night: (id: string) => string;
    cctv: (id: string, fallback: string) => string;
  };
  /** 한국어 원래 이름. 한국어 화면이거나 번역 이름과 같으면 '' (겹쳐 보이지 않게) */
  korean: {
    region: (id: RegionId) => string;
    spot: (id: string) => string;
    night: (id: string) => string;
    cctv: (id: string, fallback: string) => string;
  };
}

export interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Messages;
  /** 음성 인식·합성용 BCP-47 태그 (ko-KR, en-US …) */
  bcp47: string;
  place: PlaceNames;
}

/** ‘번역 이름 (한국어 이름)’. 중국어·일본어는 전각 괄호 */
export const withKorean = (name: string, korean: string, lang: Lang): string =>
  !korean ? name : lang === 'zh' || lang === 'ja' ? `${name}（${korean}）` : `${name} (${korean})`;

/** 번역이 빠진 장소는 한국어 원문으로 대신 보여줍니다 */
export function placeNames(t: Messages, lang: Lang): PlaceNames {
  const fallback = ko.places;
  const region = (id: RegionId) => t.places.regions[id] ?? fallback.regions[id];
  const spot = (id: string) => t.places.spots[id] ?? fallback.spots[id] ?? { name: id, description: '' };
  const night = (id: string) => NIGHT_SPOT_BY_ID[id]?.name[lang] ?? id;
  const cctv = (id: string, name: string) => t.places.cctvs[id] ?? fallback.cctvs[id] ?? name;
  const only = (name: string, original: string) => (lang === 'ko' || name === original ? '' : original);
  const korean: PlaceNames['korean'] = {
    region: (id) => only(region(id).name, fallback.regions[id].name),
    spot: (id) => only(spot(id).name, fallback.spots[id]?.name ?? spot(id).name),
    night: (id) => only(night(id), NIGHT_SPOT_BY_ID[id]?.name.ko ?? night(id)),
    cctv: (id, name) => only(cctv(id, name), fallback.cctvs[id] ?? name),
  };
  return {
    lang,
    region,
    spot,
    regionName: (id) => withKorean(region(id).name, korean.region(id), lang),
    spotName: (id) => withKorean(spot(id).name, korean.spot(id), lang),
    nightName: (id) => withKorean(night(id), korean.night(id), lang),
    cctvName: (id, name) => withKorean(cctv(id, name), korean.cctv(id, name), lang),
    plain: { night, cctv },
    korean,
  };
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n은 I18nProvider 안에서만 쓸 수 있어요');
  return value;
}
