import type {
  DataMode,
  DerivedWeather,
  PrecipType,
  RegionId,
  ScenarioId,
  SkyState,
  SpotCategory,
  WeatherReading,
  WeatherSnapshot,
} from '../types/weather';
import { REGIONS, REGION_BY_ID, SPOTS, type Spot } from './jeju';
import { deriveWeather } from '../lib/weatherLogic';
import { floorToHour, kstHourFloat, kstMonth, round1 } from '../lib/format';

/*
 * API 키가 없거나 호출에 실패해도 화면이 완전하게 동작하도록 만드는 시뮬레이션 데이터.
 *  - 기온: 제주(184) 평년 최고·최저를 월·시각에 맞춰 보간한 뒤, 권역 기후 편차와 시나리오 편차를 더합니다.
 *  - 관광지: 해안(바람↑)·오름(바람↑, 고도↓)·숲길(바람↓)·실내 특성과 해발고도(0.65°C/100m)를 반영합니다.
 *  - 10분 단위로 미세하게 값이 흔들려 ‘실시간’처럼 갱신됩니다(같은 10분 안에서는 항상 같은 값).
 */

type PrecipSetting = 'none' | 'rain' | 'drizzle' | 'auto';

interface RegionPreset {
  sky: SkyState;
  /** auto: 기온에 따라 비 / 비·눈 / 눈 */
  precip: PrecipSetting;
  /** 시나리오 기온 편차(°C) */
  tempAdj: number;
  windSpeed: number;
  windDir: number;
  humidity: number;
  rain1h: number;
  pop: number;
}

interface SpotOverride {
  windSpeed?: number;
  rain1h?: number;
  precip?: PrecipSetting;
  pop?: number;
  sky?: SkyState;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  label: string;
  tagline: string;
  description: string;
  regions: Record<RegionId, RegionPreset>;
  spots: Record<string, SpotOverride>;
}

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  A: {
    id: 'A',
    label: '시나리오 A',
    tagline: '제주시 비 · 서귀포 맑음',
    description: '북서 계절풍이 한라산 북쪽에 비구름을 쌓고, 산 너머 남쪽은 맑게 갠 ‘산북 비 · 산남 맑음’ 패턴',
    regions: {
      'jeju-city': { sky: 'overcast', precip: 'rain', tempAdj: -3.5, windSpeed: 8.4, windDir: 320, humidity: 88, rain1h: 2.5, pop: 80 },
      'aewol-hallim': { sky: 'overcast', precip: 'rain', tempAdj: -3.2, windSpeed: 9.6, windDir: 315, humidity: 85, rain1h: 1.5, pop: 70 },
      'seongsan-gujwa': { sky: 'partlyCloudy', precip: 'none', tempAdj: -2.3, windSpeed: 6.0, windDir: 330, humidity: 72, rain1h: 0, pop: 30 },
      'seogwipo-jungmun': { sky: 'clear', precip: 'none', tempAdj: -0.5, windSpeed: 2.8, windDir: 340, humidity: 55, rain1h: 0, pop: 10 },
      'pyoseon-namwon': { sky: 'clear', precip: 'none', tempAdj: -0.9, windSpeed: 3.6, windDir: 330, humidity: 58, rain1h: 0, pop: 10 },
      hallasan: { sky: 'overcast', precip: 'auto', tempAdj: -3.5, windSpeed: 13.5, windDir: 315, humidity: 95, rain1h: 1.2, pop: 90 },
    },
    spots: {
      saryeoni: { rain1h: 0.8 },
      'halla-arboretum': { rain1h: 1.4 },
      udo: { windSpeed: 10.6 },
      yongmeori: { windSpeed: 6.8 },
    },
  },
  B: {
    id: 'B',
    label: '시나리오 B',
    tagline: '동부 비 · 서부 맑음',
    description: '남쪽을 지나는 저기압의 동풍이 동부 해안에 비를 뿌리고, 한라산 서쪽은 비그늘이 되어 맑은 패턴',
    regions: {
      'jeju-city': { sky: 'partlyCloudy', precip: 'none', tempAdj: -0.5, windSpeed: 5.2, windDir: 80, humidity: 70, rain1h: 0, pop: 30 },
      'aewol-hallim': { sky: 'clear', precip: 'none', tempAdj: 0.8, windSpeed: 3.9, windDir: 90, humidity: 60, rain1h: 0, pop: 10 },
      'seongsan-gujwa': { sky: 'overcast', precip: 'rain', tempAdj: -2.5, windSpeed: 11.3, windDir: 70, humidity: 92, rain1h: 4.0, pop: 90 },
      'seogwipo-jungmun': { sky: 'clear', precip: 'none', tempAdj: 0.5, windSpeed: 4.1, windDir: 100, humidity: 62, rain1h: 0, pop: 20 },
      'pyoseon-namwon': { sky: 'overcast', precip: 'rain', tempAdj: -2.0, windSpeed: 8.7, windDir: 80, humidity: 90, rain1h: 3.0, pop: 80 },
      hallasan: { sky: 'overcast', precip: 'none', tempAdj: -1.5, windSpeed: 8.0, windDir: 90, humidity: 98, rain1h: 0, pop: 60 },
    },
    spots: {
      hueree: { rain1h: 1.6 },
    },
  },
};

/** 제주(184) 월별 평년 [최저, 최고] 기온(°C) 근삿값 */
const MONTHLY_NORMALS: ReadonlyArray<readonly [min: number, max: number]> = [
  [3.2, 8.6],
  [3.9, 9.8],
  [6.6, 13.1],
  [10.6, 17.6],
  [14.8, 21.6],
  [19.0, 24.6],
  [24.0, 29.0],
  [25.0, 30.4],
  [21.4, 26.7],
  [15.9, 22.0],
  [10.3, 16.3],
  [5.4, 10.9],
];

/** 제주시 대비 권역 기후 편차(°C) — 산남이 따뜻하고, 산간은 고도만큼 낮습니다 */
const CLIMATE_OFFSET: Record<RegionId, number> = {
  'jeju-city': 0,
  'aewol-hallim': -0.3,
  'seongsan-gujwa': -0.5,
  'seogwipo-jungmun': 1.2,
  'pyoseon-namwon': 0.6,
  hallasan: -5.5,
};

/** 지형별 미기후 보정 */
const MICROCLIMATE: Record<SpotCategory, { windMul: number; windAdd: number; tempAdd: number; humAdd: number }> = {
  해변: { windMul: 1.25, windAdd: 0.8, tempAdd: 0.3, humAdd: 6 },
  오름: { windMul: 1.35, windAdd: 1.5, tempAdd: -0.3, humAdd: 0 },
  숲길: { windMul: 0.55, windAdd: 0, tempAdd: -0.6, humAdd: 8 },
  '실내/전시': { windMul: 0.9, windAdd: 0, tempAdd: 0, humAdd: 0 },
};

const LAPSE_RATE = 0.0065; // °C/m

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const jitter = (rand: () => number, amplitude: number) => (rand() * 2 - 1) * amplitude;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const roundPop = (value: number) => Math.round(clamp(value, 0, 100) / 10) * 10;
const normalizeDeg = (value: number) => Math.round(((value % 360) + 360) % 360);

/** 월·시각에 맞춘 제주시 해안 기온 */
function seasonalTemp(now: Date): number {
  const [min, max] = MONTHLY_NORMALS[kstMonth(now) - 1];
  const hour = kstHourFloat(now);
  const daytime = 0.5 + 0.5 * Math.cos((2 * Math.PI * (hour - 14.5)) / 24); // 14시 30분 최고
  return min + (max - min) * daytime;
}

function resolvePrecip(setting: PrecipSetting, temp: number): PrecipType {
  switch (setting) {
    case 'none':
      return 'none';
    case 'rain':
      return 'rain';
    case 'drizzle':
      return 'drizzle';
    case 'auto':
      if (temp <= 1) return 'snow';
      if (temp <= 2.5) return 'rainSnow';
      return 'rain';
  }
}

function simulateRegion(
  scenario: ScenarioDefinition,
  regionId: RegionId,
  now: Date,
  observedAt: string,
  bucket: number,
): WeatherReading {
  const preset = scenario.regions[regionId];
  const rand = mulberry32(hashSeed(`${scenario.id}|${regionId}|${bucket}`));
  const temp = seasonalTemp(now) + CLIMATE_OFFSET[regionId] + preset.tempAdj + jitter(rand, 0.3);
  const precipType = resolvePrecip(preset.precip, temp);
  return {
    temp: round1(temp),
    humidity: Math.round(clamp(preset.humidity + jitter(rand, 3), 15, 100)),
    windSpeed: round1(Math.max(0.2, preset.windSpeed + jitter(rand, 0.4))),
    windDir: normalizeDeg(preset.windDir + jitter(rand, 12)),
    rain1h: precipType === 'none' ? 0 : round1(Math.max(0.1, preset.rain1h * (1 + jitter(rand, 0.15)))),
    precipType,
    sky: preset.sky,
    skyEstimated: false,
    pop: roundPop(preset.pop + jitter(rand, 5)),
    observedAt,
    source: 'simulation',
  };
}

function simulateSpot(scenario: ScenarioDefinition, spot: Spot, region: WeatherReading, bucket: number): WeatherReading {
  const rand = mulberry32(hashSeed(`${scenario.id}|${spot.id}|${bucket}`));
  const micro = MICROCLIMATE[spot.category];
  const preset = scenario.regions[spot.regionId];
  const override = scenario.spots[spot.id] ?? {};
  const lapse = -(spot.elevation - REGION_BY_ID[spot.regionId].refElevation) * LAPSE_RATE;
  const temp = region.temp + micro.tempAdd + lapse + jitter(rand, 0.4);
  const precipType = resolvePrecip(override.precip ?? preset.precip, temp);
  const windSpeed = override.windSpeed ?? region.windSpeed * micro.windMul + micro.windAdd + jitter(rand, 0.5);
  const rainBase = override.rain1h ?? Math.max(region.rain1h, preset.rain1h * 0.6) * (0.8 + rand() * 0.4);

  return {
    ...region,
    temp: round1(temp),
    humidity: Math.round(clamp(region.humidity + micro.humAdd + jitter(rand, 3), 15, 100)),
    windSpeed: round1(Math.max(0.2, windSpeed)),
    windDir: normalizeDeg(region.windDir + jitter(rand, 15)),
    rain1h: precipType === 'none' ? 0 : round1(Math.max(0.1, rainBase)),
    precipType,
    sky: override.sky ?? region.sky,
    pop: override.pop ?? roundPop((region.pop ?? 0) + jitter(rand, 8)),
  };
}

export function buildSimulationSnapshot(scenarioId: ScenarioId, now: Date = new Date(), mode?: DataMode): WeatherSnapshot {
  const scenario = SCENARIOS[scenarioId];
  const bucket = Math.floor(now.getTime() / 600_000);
  const observedAt = floorToHour(now).toISOString();

  const rawRegions = {} as Record<RegionId, WeatherReading>;
  const regions = {} as Record<RegionId, DerivedWeather>;
  for (const region of REGIONS) {
    const reading = simulateRegion(scenario, region.id, now, observedAt, bucket);
    rawRegions[region.id] = reading;
    regions[region.id] = deriveWeather(reading);
  }

  const spots: Record<string, DerivedWeather> = {};
  for (const spot of SPOTS) {
    spots[spot.id] = deriveWeather(simulateSpot(scenario, spot, rawRegions[spot.regionId], bucket));
  }

  return {
    mode: mode ?? (scenarioId === 'A' ? 'scenarioA' : 'scenarioB'),
    source: 'simulation',
    scenario: scenarioId,
    regions,
    spots,
    observedAt,
    fetchedAt: now.toISOString(),
  };
}
