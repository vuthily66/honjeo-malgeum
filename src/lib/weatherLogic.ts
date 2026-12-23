import type {
  AssessReasonCode,
  DerivedWeather,
  PrecipType,
  SpotAssessment,
  SpotCategory,
  Suitability,
  WeatherCondition,
  WeatherReading,
  WeatherTone,
} from '../types/weather';
import { kstHourFloat, kstMonth, round1 } from './format';

/** 이 풍속(m/s) 이상이면 ‘강풍’으로 표시 */
export const STRONG_WIND_MS = 9;

const SNOWY_PRECIP: ReadonlySet<PrecipType> = new Set<PrecipType>(['rainSnow', 'snow', 'drizzleSnow', 'snowFlurry']);

export function isSnowy(precipType: PrecipType): boolean {
  return SNOWY_PRECIP.has(precipType);
}

/** 원본 관측값 → 화면용 날씨 (대표 상태·컬러 톤·체감온도) */
export function deriveWeather(reading: WeatherReading): DerivedWeather {
  const isPrecipitating = reading.precipType !== 'none';
  let condition: WeatherCondition;
  if (isSnowy(reading.precipType)) condition = 'snow';
  else if (isPrecipitating) condition = 'rain';
  else if (reading.windSpeed >= STRONG_WIND_MS) condition = 'windy';
  else condition = reading.sky;

  return {
    ...reading,
    condition,
    tone: toneOf(condition),
    isPrecipitating,
    feelsLike: round1(calcFeelsLike(reading.temp, reading.windSpeed, reading.humidity)),
  };
}

export function toneOf(condition: WeatherCondition): WeatherTone {
  if (condition === 'clear') return 'sunny';
  if (condition === 'partlyCloudy' || condition === 'overcast') return 'cloudy';
  return 'rainy';
}

/**
 * 체감온도(°C)
 * - 10°C 이하 + 풍속 4.8km/h 이상: 기상청 겨울철 체감온도(Wind Chill)
 * - 25°C 이상: 기상청 여름철 체감온도 (Stull 습구온도 기반)
 * - 그 사이: Steadman 체감온도(기온·습도·바람)
 */
export function calcFeelsLike(temp: number, windMs: number, humidity: number): number {
  const windKmh = windMs * 3.6;
  if (temp <= 10 && windKmh >= 4.8) {
    const v = windKmh ** 0.16;
    return 13.12 + 0.6215 * temp - 11.37 * v + 0.3965 * v * temp;
  }
  if (temp >= 25) {
    const tw = stullWetBulb(temp, humidity);
    return -0.2442 + 0.55399 * tw + 0.45535 * temp - 0.0022 * tw ** 2 + 0.00278 * tw * temp + 3.0;
  }
  const vaporPressure = (humidity / 100) * 6.105 * Math.exp((17.27 * temp) / (237.7 + temp));
  return temp + 0.33 * vaporPressure - 0.7 * windMs - 4.0;
}

function stullWetBulb(temp: number, rh: number): number {
  return (
    temp * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(temp + rh) -
    Math.atan(rh - 1.67633) +
    0.00391838 * rh ** 1.5 * Math.atan(0.023101 * rh) -
    4.686035
  );
}

export function conditionEmoji(weather: DerivedWeather): string {
  switch (weather.condition) {
    case 'clear':
      return '☀️';
    case 'partlyCloudy':
      return '⛅';
    case 'overcast':
      return '☁️';
    case 'rain':
      return '🌧️';
    case 'snow':
      return '🌨️';
    case 'windy':
      return '💨';
  }
}

/* ───────── 관광지 방문 적합도 ─────────
 * 해안·오름은 바람에 그대로 노출되고, 숲길은 나무가 바람을 막아 주며, 실내 관광지는 날씨 영향이 적습니다.
 * 같은 관측값이라도 지형에 따라 기준(풍속 m/s)을 다르게 적용합니다.
 */
const WIND_LIMITS: Record<SpotCategory, { caution: number; avoid: number }> = {
  해변: { caution: 6, avoid: 9 },
  오름: { caution: 6, avoid: 10 },
  숲길: { caution: 8, avoid: 12 },
  '실내/전시': { caution: 10, avoid: 14 },
};

export const SUITABILITY_RANK: Record<Suitability, number> = { good: 0, caution: 1, dark: 2, avoid: 3 };

export function assessSpot(weather: DerivedWeather, category: SpotCategory): SpotAssessment {
  const limit = WIND_LIMITS[category];
  const wind = round1(weather.windSpeed);
  const rain = round1(weather.rain1h);
  const pop = weather.pop ?? 0;
  const snowy = isSnowy(weather.precipType);
  const result = (level: SpotAssessment['level'], reason: AssessReasonCode): SpotAssessment => ({
    level,
    reason,
    wind,
    rain,
    pop,
  });

  if (category === '실내/전시') {
    if (wind >= limit.avoid || weather.rain1h >= 10) return result('avoid', 'indoorDanger');
    if (weather.isPrecipitating) return result('caution', 'indoorRain');
    if (wind >= limit.caution) return result('caution', 'indoorWindy');
    return result('good', 'indoorGood');
  }

  if (weather.isPrecipitating) {
    if (category === '숲길' && !snowy && weather.rain1h < 3 && wind < limit.caution) {
      return result('caution', 'forestLightRain');
    }
    return result('avoid', snowy ? 'snowing' : 'raining');
  }

  if (wind >= limit.avoid) {
    if (category === '해변') return result('avoid', 'coastStorm');
    if (category === '오름') return result('avoid', 'ridgeStorm');
    return result('avoid', 'forestStorm');
  }
  if (wind >= limit.caution) return result('caution', 'windy');
  if (weather.pop != null && weather.pop >= 60) return result('caution', 'highPop');
  if (weather.condition === 'clear') return result('good', 'clearCalm');
  return result('good', 'cloudyOk');
}

/** 이 온도(°C) 이하이면 ‘나들이하기 좋다’고 말하지 않고 추위·결빙을 알립니다 */
export const COLD_C = 3;
export const isCold = (weather: { temp: number; feelsLike: number }) => Math.min(weather.temp, weather.feelsLike) <= COLD_C;

/** 월별 제주 일출·일몰(KST, 시 단위 근삿값) */
const SUN_TIMES: ReadonlyArray<readonly [sunrise: number, sunset: number]> = [
  [7.6, 17.8],
  [7.3, 18.3],
  [6.8, 18.7],
  [6.2, 19.0],
  [5.7, 19.4],
  [5.5, 19.7],
  [5.6, 19.7],
  [6.0, 19.3],
  [6.3, 18.7],
  [6.7, 18.1],
  [7.1, 17.6],
  [7.5, 17.5],
];

export function isNightAt(date: Date): boolean {
  const [sunrise, sunset] = SUN_TIMES[kstMonth(date) - 1];
  const hour = kstHourFloat(date);
  return hour < sunrise || hour >= sunset;
}
