import type { DerivedWeather, PrecipType, SkyState, SpotAssessment } from '../types/weather';
import type { Messages } from './messages';
import { STRONG_WIND_MS } from '../lib/weatherLogic';
import { pad2, round1, toKst } from '../lib/format';

/* 날씨·판정을 화면 언어로 옮기는 함수들. 판단 로직(lib/weatherLogic)은 언어와 무관하게 코드만 돌려줍니다. */

export const skyLabel = (sky: SkyState, t: Messages) => t.weather.sky[sky];

export const precipLabel = (precipType: PrecipType, t: Messages) => t.weather.precip[precipType];

/** 맑음 / 구름많음 / 흐림 / 비 / 비·강풍 / 눈 / 강풍 … */
export function conditionLabel(weather: DerivedWeather, t: Messages): string {
  if (weather.precipType !== 'none') {
    const base = t.weather.precip[weather.precipType];
    return weather.windSpeed >= STRONG_WIND_MS ? t.weather.withStrongWind(base) : base;
  }
  if (weather.condition === 'windy') return t.weather.strongWind;
  return t.weather.sky[weather.sky];
}

/** 강수 없음 / 비 2.5mm */
export function precipSummary(weather: DerivedWeather, t: Messages): string {
  if (weather.precipType === 'none') return t.weather.noPrecip;
  const label = t.weather.precip[weather.precipType];
  return weather.rain1h > 0 ? t.weather.precipAmount(label, round1(weather.rain1h)) : label;
}

/** 지도 권역 표의 읽기용 이름 (날씨를 받지 못했으면 ‘날씨 정보 없음’) */
export function pinLabel(name: string, weather: DerivedWeather | null | undefined, t: Messages): string {
  if (!weather) return `${name}: ${t.data.none}`;
  return t.map.pinLabel({
    name,
    cond: conditionLabel(weather, t),
    temp: round1(weather.temp),
    wind: round1(weather.windSpeed),
    precip: precipSummary(weather, t),
  });
}

/** 풍향(°, 불어오는 방향) → 북서풍 / NW wind */
export function windDirLabel(degree: number, t: Messages): string {
  const index = Math.round((((degree % 360) + 360) % 360) / 22.5) % 16;
  return t.weather.windFrom(t.weather.windDirs[index]);
}

/** 16방위 이름만 (바람 문장 안에 넣을 때) */
export function windDirName(degree: number, t: Messages): string {
  const index = Math.round((((degree % 360) + 360) % 360) / 22.5) % 16;
  return t.weather.windDirs[index];
}

/** 적합도 이름표. 같은 ‘주의’라도 바람 때문인지 비 때문인지 나눠 적습니다 */
export function suitabilityText({ level, reason }: SpotAssessment, t: Messages): string {
  if (reason === 'needsRain') return t.suitability.afterRain;
  return level === 'caution' && isWetCaution(reason) ? t.suitability.wet : t.suitability[level];
}

export const isWetCaution = (reason: SpotAssessment['reason']) =>
  reason === 'indoorRain' || reason === 'forestLightRain' || reason === 'highPop';

export function assessText(assessment: SpotAssessment, t: Messages): string {
  const { wind, rain, pop } = assessment;
  return t.assess[assessment.reason]({ wind, rain, pop });
}

/** 2026.12.12 (Sat) 14:32:05 — KST 기준 */
export function formatKstDateTime(date: Date, t: Messages): string {
  const k = toKst(date);
  return `${k.getUTCFullYear()}.${pad2(k.getUTCMonth() + 1)}.${pad2(k.getUTCDate())} (${t.weekdays[k.getUTCDay()]}) ${pad2(
    k.getUTCHours(),
  )}:${pad2(k.getUTCMinutes())}:${pad2(k.getUTCSeconds())}`;
}

const AUTH_CODES = new Set([
  'SERVICE_KEY_IS_NOT_REGISTERED_ERROR',
  'SERVICE_ACCESS_DENIED_ERROR',
  'UNREGISTERED_IP_ERROR',
  'DEADLINE_HAS_EXPIRED_ERROR',
  'LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR',
]);

/** API 오류 코드 → 화면 언어 안내. 모르는 코드는 원문 메시지를 씁니다 */
export function apiErrorText(code: string | undefined, message: string | undefined, t: Messages): string {
  const errors = t.apiErrors;
  if (code === 'NO_KEY' || code === 'TIMEOUT' || code === 'NETWORK' || code === 'NO_DATA' || code === 'BAD_RESPONSE') {
    return errors[code];
  }
  if (code && AUTH_CODES.has(code)) return errors.AUTH;
  if (code?.startsWith('HTTP_')) return errors.HTTP(code.slice(5));
  return message || errors.UNKNOWN;
}
