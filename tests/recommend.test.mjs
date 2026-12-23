import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOW, REGION_IDS, hours, loadModules, reading } from './helpers.mjs';

const [{ recommend, forecastAt, isStale, pickDefaultCurrentRegion }, { deriveWeather }] = await loadModules(
  '/src/lib/recommend.ts',
  '/src/lib/weatherLogic.ts',
);

/** 모든 권역은 흐림이 기본. 바꿀 권역만 적습니다 */
const island = (changes = {}) => Object.fromEntries(REGION_IDS.map((id) => [id, deriveWeather(reading(changes[id]))]));
const RAIN = { precipType: 'rain', rain1h: 2, hourly: hours({ precipType: 'rain', pop: 90 }) };
const allRain = (changes = {}) => island({ ...Object.fromEntries(REGION_IDS.map((id) => [id, RAIN])), ...changes });
const codes = (pick) => pick.reasons.map((reason) => reason.code);
const run = (from, regions, now = NOW) => recommend(from, regions, now);

test('지금 계신 곳이 맑으면 이동을 권하지 않는다', () => {
  const r = run('jeju-city', island({ 'jeju-city': { sky: 'clear' }, 'aewol-hallim': { sky: 'clear' } }));
  assert.equal(r.kind, 'stay');
  assert.equal(r.primary, null);
  assert.equal(r.overall.regionId, 'jeju-city');
});

test('비가 오면 맑은 권역으로 안내하고 도착 시각 예보를 쓴다', () => {
  const r = run('jeju-city', island({ 'jeju-city': RAIN, 'seogwipo-jungmun': { sky: 'clear' } }));
  assert.equal(r.kind, 'escape');
  assert.equal(r.primary.regionId, 'seogwipo-jungmun');
  assert.equal(r.primary.arrival.from, 'forecast');
  assert.ok(codes(r.overall).includes('clearAtArrival'));
});

test('지금은 맑아도 도착할 때 비 예보면 종합 추천에서 빠진다', () => {
  // 제주시 → 성산은 45분, 12:45 도착이라 13시 예보를 씁니다
  const seongsan = { sky: 'clear', hourly: hours({ sky: 'clear' }, { 13: { precipType: 'rain', pop: 80 } }) };
  const r = run('jeju-city', island({ 'jeju-city': RAIN, 'seongsan-gujwa': seongsan }));
  assert.equal(r.best.regionId, 'seongsan-gujwa');
  assert.ok(codes(r.best).includes('badAtArrival'));
  assert.notEqual(r.overall.regionId, 'seongsan-gujwa');
  assert.notEqual(r.nearest.regionId, 'seongsan-gujwa');
});

test('도착할 때 강풍 예보인 곳도 방문 가능에서 빠진다', () => {
  const windy = { sky: 'clear', hourly: hours({ sky: 'clear', windSpeed: 9 }) };
  const r = run('jeju-city', island({ 'jeju-city': RAIN, 'aewol-hallim': windy }));
  assert.notEqual(r.nearest.regionId, 'aewol-hallim');
});

test('세 추천은 서로 다른 기준으로 고른다', () => {
  const r = run(
    'jeju-city',
    allRain({
      'aewol-hallim': {}, // 30분, 흐림
      'seogwipo-jungmun': { sky: 'partlyCloudy' }, // 50분, 계속 구름많음
      'pyoseon-namwon': { sky: 'clear', hourly: hours({ sky: 'overcast' }, { 14: { precipType: 'rain', pop: 80 } }) }, // 지금만 맑음
    }),
  );
  assert.equal(r.best.regionId, 'pyoseon-namwon');
  assert.equal(r.overall.regionId, 'seogwipo-jungmun');
  assert.equal(r.nearest.regionId, 'aewol-hallim');
});

test('맑은 곳이 없으면 없다고 알리고, 맑다고 말하지 않는다', () => {
  const r = run('jeju-city', island({ 'jeju-city': RAIN }));
  assert.equal(r.noneClear, true);
  assert.equal(r.kind, 'dry');
  for (const pick of [r.best, r.overall, r.nearest]) assert.ok(!codes(pick).includes('clearNow'));
  assert.ok(codes(r.best).includes('clearestNow'));
});

test('섬 전체가 비면 아무 곳도 추천하지 않는다', () => {
  const r = run('jeju-city', allRain());
  assert.equal(r.kind, 'none');
  assert.equal(r.allRainy, true);
  assert.deepEqual([r.best, r.overall, r.nearest, r.primary], [null, null, null, null]);
});

test('도착할 때 모두 비 예보면 none이지만 allRainy는 아니다', () => {
  const soon = { hourly: hours({ precipType: 'rain', pop: 90 }) };
  const r = run('jeju-city', allRain({ 'aewol-hallim': soon }));
  assert.equal(r.kind, 'none');
  assert.equal(r.allRainy, false);
  assert.equal(r.best.regionId, 'aewol-hallim');
});

test('도착한 뒤 3시간 안의 비를 시각과 함께 알린다', () => {
  // 애월은 30분 거리 → 12:30 도착, 15시 비
  const r = run('jeju-city', allRain({ 'aewol-hallim': { sky: 'clear', hourly: hours({ sky: 'clear' }, { 15: { precipType: 'shower' } }) } }));
  assert.deepEqual(
    r.overall.reasons.find((reason) => reason.code === 'rainLater'),
    { code: 'rainLater', hour: 15, precipType: 'shower' },
  );
  assert.ok(!codes(r.overall).includes('dryLater'));
});

test('3시간 밖의 비는 알리지 않는다', () => {
  const r = run('jeju-city', allRain({ 'aewol-hallim': { sky: 'clear', hourly: hours({ sky: 'clear' }, { 17: { precipType: 'rain' } }) } }));
  assert.ok(codes(r.overall).includes('dryLater'));
});

test('예보를 못 받으면 비가 없다고 말하지 않고 예보가 없다고 알린다', () => {
  const r = run('jeju-city', allRain({ 'aewol-hallim': { sky: 'clear', hourly: undefined } }));
  assert.equal(r.overall.regionId, 'aewol-hallim');
  assert.equal(r.overall.arrival, null);
  assert.ok(codes(r.overall).includes('noForecast'));
  assert.ok(!codes(r.overall).includes('dryLater'));
});

test('비슷한 날씨면 가까운 곳이 종합 추천이다', () => {
  const r = run('jeju-city', island({ 'jeju-city': RAIN, 'aewol-hallim': { sky: 'clear' }, 'seongsan-gujwa': { sky: 'clear' } }));
  assert.equal(r.overall.regionId, 'aewol-hallim');
});

test('추운 한라산은 맑아도 종합 추천에서 밀리고, 추위를 이유에 적는다', () => {
  const cold = { sky: 'clear', temp: -4, hourly: hours({ sky: 'clear', temp: -4 }) };
  const r = run('jeju-city', island({ 'jeju-city': RAIN, hallasan: cold, 'aewol-hallim': { sky: 'clear' } }));
  assert.equal(r.overall.regionId, 'aewol-hallim');
  assert.equal(r.best.regionId, 'aewol-hallim');
  const only = run('hallasan', allRain({ hallasan: cold }));
  assert.ok(codes(only.overall).includes('cold'));
});

test('추천에는 늘 이유가 있다', () => {
  const r = run('jeju-city', island({ 'jeju-city': RAIN, 'pyoseon-namwon': { sky: 'clear' } }));
  for (const pick of [r.best, r.overall, r.nearest]) assert.ok(pick.reasons.length > 0);
});

test('자정을 넘겨도 다음 날 예보에서 도착 시각을 찾는다', () => {
  const late = new Date('2026-12-23T23:40:00+09:00');
  const list = [
    { ...hours()[0], date: '20261223', hour: 23, temp: 5 },
    { ...hours()[0], date: '20261224', hour: 0, temp: 4 },
  ];
  assert.equal(forecastAt(list, late.getTime() + 30 * 60_000).temp, 4);
  assert.equal(forecastAt(list, late.getTime() + 5 * 3_600_000), null);
});

test('오래된 관측값과 오래전에 받은 값을 가려낸다', () => {
  const ago = (minutes) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
  assert.equal(isStale({ observedAt: ago(70), fetchedAt: ago(5) }, NOW), false);
  assert.equal(isStale({ observedAt: ago(121), fetchedAt: ago(5) }, NOW), true);
  assert.equal(isStale({ observedAt: ago(70), fetchedAt: ago(31) }, NOW), true);
});

test('기본 출발지는 비 오는 해안 권역 중 추천 권역에 가장 가까운 곳이다', () => {
  const regions = island({ 'jeju-city': RAIN, 'pyoseon-namwon': RAIN, 'seongsan-gujwa': { sky: 'clear' } });
  assert.equal(pickDefaultCurrentRegion(regions, NOW), 'pyoseon-namwon');
});
