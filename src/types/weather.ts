/** 제주 6대 권역 */
export type RegionId =
  | 'jeju-city'
  | 'aewol-hallim'
  | 'seongsan-gujwa'
  | 'seogwipo-jungmun'
  | 'pyoseon-namwon'
  | 'hallasan';

export type SpotCategory = '해변' | '오름' | '숲길' | '실내/전시';

/** 기상청 PTY(강수형태) 코드를 화면용 값으로 옮긴 것 */
export type PrecipType =
  | 'none' // 0 없음
  | 'rain' // 1 비
  | 'rainSnow' // 2 비/눈
  | 'snow' // 3 눈
  | 'shower' // 4 소나기 (단기예보)
  | 'drizzle' // 5 빗방울
  | 'drizzleSnow' // 6 빗방울눈날림
  | 'snowFlurry'; // 7 눈날림

/** 기상청 SKY(하늘상태) 코드: 1 맑음 · 3 구름많음 · 4 흐림 */
export type SkyState = 'clear' | 'partlyCloudy' | 'overcast';

/** 화면에 표시하는 대표 날씨 */
export type WeatherCondition = 'clear' | 'partlyCloudy' | 'overcast' | 'rain' | 'snow' | 'windy';

/** 3단계 컬러 톤 — 맑음(amber) / 구름·흐림(slate) / 비·강풍(blue) */
export type WeatherTone = 'sunny' | 'cloudy' | 'rainy';

/** 날씨 출처 — 기상청 실측만 씁니다 (예시·시뮬레이션 날씨는 없앴어요) */
export type DataSource = 'kma';

/** 단기예보의 한 시간치 */
export interface HourForecast {
  /** YYYYMMDD (KST) */
  date: string;
  hour: number;
  temp: number | null;
  sky: SkyState | null;
  precipType: PrecipType;
  pop: number;
  windSpeed: number;
}

export interface KmaGrid {
  nx: number;
  ny: number;
}

/** 기상청 API에서 받은 원본 관측값 */
export interface WeatherReading {
  /** T1H 기온(°C) */
  temp: number;
  /** REH 습도(%) */
  humidity: number;
  /** WSD 풍속(m/s) */
  windSpeed: number;
  /** VEC 풍향(°, 바람이 불어오는 방향) */
  windDir: number;
  /** RN1 1시간 강수량(mm) */
  rain1h: number;
  /** PTY 강수형태 */
  precipType: PrecipType;
  /** SKY 하늘상태 (초단기실황에는 없어 초단기예보로 보강) */
  sky: SkyState;
  /** SKY를 받지 못해 습도·강수로 추정했는지 */
  skyEstimated: boolean;
  /** POP 강수확률(%) — 단기예보로 보강, 없으면 null */
  pop: number | null;
  /** 앞으로 약 12시간의 시간별 단기예보 (받지 못했으면 없음) */
  hourly?: HourForecast[];
  /** 관측 기준 시각(ISO 8601) */
  observedAt: string;
  source: DataSource;
  grid?: KmaGrid;
}

/** 화면 표시용으로 가공한 날씨 */
export interface DerivedWeather extends WeatherReading {
  condition: WeatherCondition;
  tone: WeatherTone;
  feelsLike: number;
  isPrecipitating: boolean;
  /** 관광지 격자 조회에 실패해 권역 대표값으로 대신 표시 중 */
  approximate?: boolean;
  /** 원래 값을 바로잡은 이유: 최근 1시간 내 제보(myReport) · 내 GPS 위치 격자의 기상청 실황(gps) */
  adjustedBy?: 'myReport' | 'gps';
}

/** dark: 날씨는 괜찮지만 해가 져서 낮에 가기를 권하는 곳 */
export type Suitability = 'good' | 'caution' | 'dark' | 'avoid';

/** 판정 이유 — 문장은 화면에서 고른 언어로 만듭니다 (i18n 사전의 assess 항목) */
export type AssessReasonCode =
  | 'indoorDanger'
  | 'indoorRain'
  | 'indoorWindy'
  | 'indoorGood'
  | 'forestLightRain'
  | 'snowing'
  | 'raining'
  | 'coastStorm'
  | 'ridgeStorm'
  | 'forestStorm'
  | 'windy'
  | 'highPop'
  | 'clearCalm'
  | 'cloudyOk'
  | 'afterDark'
  | 'needsRain';

export interface SpotAssessment {
  level: Suitability;
  reason: AssessReasonCode;
  /** 판정에 쓴 값: 풍속(m/s) · 1시간 강수(mm) · 강수확률(%) */
  wind: number;
  rain: number;
  pop: number;
}

export interface WeatherSnapshot {
  /** 데이터 출처 (기상청 실측) */
  source: DataSource;
  regions: Record<RegionId, DerivedWeather>;
  /** 관광지별 날씨는 권역을 고를 때 따로 불러옵니다 */
  spots: Record<string, DerivedWeather> | null;
  /** 관측 기준(정시). 권역마다 다르면 가장 오래된 시각 */
  observedAt: string;
  /** 앱이 날씨를 받아 온 시각 */
  fetchedAt: string;
}

/** 기상청 날씨를 불러오지 못한 이유 — code는 화면 언어로 안내할 때, reason은 원문 */
export interface WeatherLoadError {
  code: string;
  reason: string;
}

export type WeatherResult = { ok: true; snapshot: WeatherSnapshot } | { ok: false; error: WeatherLoadError };
