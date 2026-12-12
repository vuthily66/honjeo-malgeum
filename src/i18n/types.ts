import type { RegionId } from '../types/weather';

export type Lang = 'ko' | 'en' | 'vi' | 'zh' | 'ja' | 'ru';

export interface LanguageInfo {
  code: Lang;
  /** 언어 전환기에 보이는 이름 (각 언어로) */
  label: string;
  /** 음성 인식·음성 합성용 BCP-47 태그 */
  bcp47: string;
}

export const LANGUAGES: readonly LanguageInfo[] = [
  { code: 'ko', label: '한국어', bcp47: 'ko-KR' },
  { code: 'en', label: 'EN', bcp47: 'en-US' },
  { code: 'vi', label: 'Tiếng Việt', bcp47: 'vi-VN' },
  { code: 'zh', label: '中文', bcp47: 'zh-CN' },
  { code: 'ja', label: '日本語', bcp47: 'ja-JP' },
  { code: 'ru', label: 'Русский', bcp47: 'ru-RU' },
];

export const BCP47: Record<Lang, string> = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.bcp47])) as Record<Lang, string>;

export const isLang = (value: unknown): value is Lang => LANGUAGES.some((l) => l.code === value);

export interface RegionText {
  name: string;
  direction: string;
  description: string;
}

export interface SpotText {
  name: string;
  description: string;
  tip?: string;
  /** 계절 안내 문구 (해당 월에만 표시) */
  seasonal?: string;
}

/** 장소 이름 번역 — 빠진 항목은 한국어 원문으로 대신 보여줍니다 */
export interface PlaceTexts {
  regions: Record<RegionId, RegionText>;
  /** key: data/jeju.ts 의 spot.id */
  spots: Record<string, SpotText>;
  /** key: data/jejuCctv.ts 의 cctv.id */
  cctvs: Record<string, string>;
  /** 지도 위 섬 이름 */
  udo: string;
}
