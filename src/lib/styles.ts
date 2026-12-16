import { Landmark, Mountain, Trees, Waves, type LucideIcon } from 'lucide-react';
import type { SpotCategory, Suitability, WeatherTone } from '../types/weather';

/*
 * Tailwind는 소스에 그대로 적힌 클래스만 생성하므로, 동적으로 조합하지 않고 전체 클래스 문자열을 매핑합니다.
 */

export const TONE_ORDER: readonly WeatherTone[] = ['sunny', 'cloudy', 'rainy'];

/** 지도 권역 색 (밝은 쪽 → 어두운 쪽 그라데이션). 지도 범례도 같은 색을 씁니다 */
export const MAP_TONE_COLORS: Record<WeatherTone, readonly [string, string, string]> = {
  sunny: ['#ffe58a', '#f8b526', '#e2860a'],
  cloudy: ['#c3d0c6', '#8aa092', '#5d7366'],
  rainy: ['#86bdff', '#3380f2', '#1a4cc0'],
};

/** 범례 견본처럼 CSS에서 지도 권역 색을 쓸 때 */
export const mapToneGradient = (tone: WeatherTone) => {
  const [a, b, c] = MAP_TONE_COLORS[tone];
  return `linear-gradient(135deg, ${a}, ${b} 55%, ${c})`;
};

interface ToneStyle {
  label: string;
  /** 카드 배경 + 테두리 (요구 컬러 시스템) */
  surface: string;
  text: string;
  icon: string;
  chip: string;
  dot: string;
  ring: string;
  /** 지도 권역 채우기 (SVG fill) */
  zone: string;
  zoneActive: string;
  swatch: string;
}

export const TONE_STYLES: Record<WeatherTone, ToneStyle> = {
  sunny: {
    label: '맑음',
    surface: 'bg-amber-50 border-amber-300',
    text: 'text-amber-700',
    icon: 'text-amber-500',
    chip: 'bg-amber-100 text-amber-800',
    dot: 'bg-amber-400',
    ring: 'ring-amber-400',
    zone: 'fill-amber-200',
    zoneActive: 'fill-amber-300',
    swatch: 'bg-amber-200 ring-amber-300',
  },
  cloudy: {
    label: '구름·흐림',
    surface: 'bg-slate-100 border-slate-300',
    text: 'text-slate-700',
    icon: 'text-slate-500',
    chip: 'bg-slate-200 text-slate-700',
    dot: 'bg-slate-400',
    ring: 'ring-slate-400',
    zone: 'fill-slate-300',
    zoneActive: 'fill-slate-400',
    swatch: 'bg-slate-300 ring-slate-400',
  },
  rainy: {
    label: '비·강풍',
    surface: 'bg-blue-50 border-blue-300',
    text: 'text-blue-700',
    icon: 'text-blue-600',
    chip: 'bg-blue-100 text-blue-800',
    dot: 'bg-blue-500',
    ring: 'ring-blue-400',
    zone: 'fill-blue-300',
    zoneActive: 'fill-blue-400',
    swatch: 'bg-blue-300 ring-blue-400',
  },
};

interface SuitabilityStyle {
  label: string;
  dot: string;
  badge: string;
}

export const SUITABILITY_STYLES: Record<Suitability, SuitabilityStyle> = {
  good: { label: '지금 가기 딱 좋음', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  caution: { label: '바람 주의 (우비 권장)', dot: 'bg-yellow-400', badge: 'bg-yellow-50 text-yellow-900 ring-yellow-300' },
  dark: { label: '해 뜬 뒤 방문 추천', dot: 'bg-indigo-400', badge: 'bg-indigo-50 text-indigo-900 ring-indigo-200' },
  avoid: { label: '우천·강풍 대피 권장', dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-800 ring-rose-200' },
};

export const SUITABILITY_EMOJI: Record<Suitability, string> = { good: '🟢', caution: '🟡', dark: '🌙', avoid: '🔴' };

export const CATEGORY_STYLES: Record<SpotCategory, { icon: LucideIcon; chip: string }> = {
  해변: { icon: Waves, chip: 'bg-cyan-50 text-cyan-700 ring-cyan-200' },
  오름: { icon: Mountain, chip: 'bg-lime-50 text-lime-800 ring-lime-200' },
  숲길: { icon: Trees, chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  '실내/전시': { icon: Landmark, chip: 'bg-violet-50 text-violet-700 ring-violet-200' },
};
