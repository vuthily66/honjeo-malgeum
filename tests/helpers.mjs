import { createServer } from 'vite';

/** 앱의 TypeScript 파일을 그대로 불러옵니다 (새 패키지 없이 이미 있는 Vite로 변환) */
export async function loadModules(...paths) {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    return await Promise.all(paths.map((path) => server.ssrLoadModule(path)));
  } finally {
    await server.close();
  }
}

/** 2026-12-23 12:00 (KST) */
export const NOW = new Date('2026-12-23T12:00:00+09:00');

export const REGION_IDS = ['jeju-city', 'aewol-hallim', 'seongsan-gujwa', 'seogwipo-jungmun', 'pyoseon-namwon', 'hallasan'];

/** 오늘 13시부터 9시간의 예보. changes: { 14: { precipType: 'rain' } }처럼 특정 시각만 바꿈 */
export function hours(base = {}, changes = {}) {
  return Array.from({ length: 11 }, (_, index) => {
    const hour = 12 + index;
    return { date: '20261223', hour, temp: 12, sky: 'overcast', precipType: 'none', pop: 10, windSpeed: 3, ...base, ...changes[hour] };
  });
}

export function reading(values = {}) {
  return {
    temp: 12,
    humidity: 60,
    windSpeed: 3,
    windDir: 0,
    rain1h: 0,
    precipType: 'none',
    sky: 'overcast',
    skyEstimated: false,
    pop: 10,
    observedAt: '2026-12-23T03:00:00.000Z',
    source: 'kma',
    hourly: hours({ sky: values.sky ?? 'overcast' }),
    ...values,
  };
}
