import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOW, REGION_IDS, hours, loadModules, reading } from './helpers.mjs';

const LANGS = ['ko', 'en', 'vi', 'zh', 'ja', 'ru'];
const [{ recommend }, { spotOutlook, nextHours }, { deriveWeather }, { SPOTS, SPOT_BY_ID }, { dayTarget, nightTarget }, { NIGHT_SPOTS }, { isDarkAt }, { answerQuestion }, ...dictionaries] = await loadModules(
  '/src/lib/recommend.ts',
  '/src/lib/spotForecast.ts',
  '/src/lib/weatherLogic.ts',
  '/src/data/jeju.ts',
  '/src/lib/booking.ts',
  '/src/data/nightSpots.ts',
  '/src/lib/nightLogic.ts',
  '/src/lib/assistant.ts',
  ...LANGS.map((lang) => `/src/i18n/messages/${lang}.ts`),
);

const RAIN = { precipType: 'rain', rain1h: 2, hourly: hours({ precipType: 'rain', pop: 90 }) };
const island = (changes = {}, base = {}) => Object.fromEntries(REGION_IDS.map((id) => [id, deriveWeather(reading({ ...base, ...changes[id] }))]));
const setup = (regions, now = NOW) => ({ plan: recommend('jeju-city', regions, now), now, spotWeather: (id) => regions[SPOT_BY_ID[id].regionId] });
const outdoor = (regionId) => SPOTS.find((spot) => spot.regionId === regionId && spot.category !== '실내/전시');
const indoorSpot = (regionId) => SPOTS.find((spot) => spot.category === '실내/전시' && (!regionId || spot.regionId === regionId));
const look = (spot, regions, now) => spotOutlook(dayTarget(spot, regions[spot.regionId]), setup(regions, now));

test('도착할 때 비 예보면 비 없는 가까운 곳을 대신 권한다', () => {
  // 제주시 → 성산 12:45 도착 → 13시 예보
  const regions = island({ 'seongsan-gujwa': { sky: 'clear', hourly: hours({ sky: 'clear' }, { 13: { precipType: 'rain', pop: 80 } }) } });
  const result = look(outdoor('seongsan-gujwa'), regions);
  assert.equal(result.arrival.precipType, 'rain');
  assert.equal(result.bad, true);
  assert.ok(result.alternatives.length >= 1 && result.alternatives.length <= 2);
  const { plan } = setup(regions);
  for (const item of result.alternatives) {
    assert.ok(plan.options.find((option) => option.regionId === item.regionId).visitable);
    assert.equal(item.arrival.precipType, 'none');
    assert.equal(item.indoor, false);
  }
  assert.equal(result.alternatives[0].minutes, Math.min(...plan.options.filter((option) => option.visitable).map((option) => option.minutes)));
});

test('도착할 때 괜찮으면 대신 갈 곳을 보여 주지 않는다', () => {
  const result = look(outdoor('seongsan-gujwa'), island());
  assert.equal(result.bad, false);
  assert.deepEqual(result.alternatives, []);
});

test('섬 전체가 비면 실내만 권한다', () => {
  const regions = island(Object.fromEntries(REGION_IDS.map((id) => [id, RAIN])));
  const result = look(outdoor('seongsan-gujwa'), regions);
  assert.ok(result.alternatives.length > 0);
  for (const item of result.alternatives) {
    assert.equal(item.indoor, true);
    assert.equal(SPOT_BY_ID[item.id].category, '실내/전시');
  }
});

test('실내 관광지는 비 예보만으로 나쁘다고 하지 않는다', () => {
  const spot = indoorSpot();
  const regions = island({ [spot.regionId]: { hourly: hours({ precipType: 'rain', pop: 90 }) } });
  assert.equal(look(spot, regions).bad, false);
});

test('예보가 없으면 지어내지 않고, 예보 없는 권역을 대신 권하지도 않는다', () => {
  const none = look(outdoor('seongsan-gujwa'), island({}, { hourly: undefined }));
  assert.equal(none.arrival, null);
  assert.equal(none.bad, false);

  const regions = island(
    { 'jeju-city': RAIN, 'seongsan-gujwa': { hourly: hours({}, { 13: { precipType: 'rain' } }) }, 'pyoseon-namwon': {} },
    { hourly: undefined },
  );
  for (const item of look(outdoor('seongsan-gujwa'), regions).alternatives) assert.ok(['jeju-city', 'pyoseon-namwon'].includes(item.regionId));
});

test('해가 진 뒤에는 어두운 야외를 대신 권하지 않는다', () => {
  const evening = new Date('2026-12-23T20:00:00+09:00');
  const regions = island({ 'seongsan-gujwa': { hourly: hours({ precipType: 'rain' }) } });
  for (const item of look(outdoor('seongsan-gujwa'), regions, evening).alternatives) assert.equal(isDarkAt(item.id, new Date(evening.getTime() + item.minutes * 60_000)), false);
});

test('밤 관광지는 도착할 때 열려 있는 밤 관광지를 권한다', () => {
  const evening = new Date('2026-12-23T19:00:00+09:00');
  const spot = NIGHT_SPOTS.find((item) => item.regionId === 'seogwipo-jungmun' && !item.covered);
  const regions = island({ 'seogwipo-jungmun': { hourly: hours({ precipType: 'rain' }) } });
  const result = spotOutlook(nightTarget(spot, regions['seogwipo-jungmun']), setup(regions, evening));
  if (result.bad) for (const item of result.alternatives) assert.equal(item.kind, 'night');
  assert.equal(result.bad, !nightTarget(spot, regions['seogwipo-jungmun']).indoor);
});

test('앞으로 3시간은 지금 이후의 예보만 순서대로', () => {
  assert.deepEqual(nextHours(deriveWeather(reading()), NOW).map((entry) => entry.hour), [13, 14, 15]);
  assert.deepEqual(nextHours(deriveWeather(reading({ hourly: undefined })), NOW), []);
});

test('AI 가이드도 관광지 카드와 같은 대신 갈 곳을 말한다 (6개 언어)', () => {
  const regions = island({ 'seongsan-gujwa': { sky: 'clear', hourly: hours({ sky: 'clear' }, { 13: { precipType: 'rain', pop: 80 } }) } });
  const context = setup(regions);
  const seongsan = SPOTS.find((spot) => spot.name === '섭지코지');
  const { alternatives } = look(seongsan, regions);
  const reply = answerQuestion(`${seongsan.name} 날씨 어때?`, { ...context, snapshot: { regions }, currentId: 'jeju-city' });
  LANGS.forEach((lang, index) => {
    const t = dictionaries[index][lang];
    const place = { lang, regionName: (id) => t.places.regions[id].name, spotName: (id) => `[${id}]` };
    const text = reply.render(t, place);
    for (const item of alternatives) assert.ok(text.includes(`[${item.id}]`), `${lang}: ${text}`);
    assert.doesNotMatch(text, /undefined|null|NaN|\[object/);
  });
});
