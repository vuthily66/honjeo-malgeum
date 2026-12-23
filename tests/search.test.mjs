import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ searchPlaces, kakaoSearchUrl, TAG_IDS }, { updateRecord }, { MESSAGES }] = await loadModules(
  '/src/lib/search.ts',
  '/src/lib/weatherAlerts.ts',
  '/src/i18n/messages/index.ts',
);
const keys = (query) => searchPlaces(query).hits.map((hit) => `${hit.kind}:${hit.id}`);

test('관광지 이름은 맨 위에 나온다 (6개 언어)', () => {
  assert.equal(keys('용두암')[0], 'day:yongduam');
  for (const { places } of Object.values(MESSAGES)) assert.equal(keys(places.spots.yongduam.name)[0], 'day:yongduam');
});

test('지역 이름은 지역과 그 지역 관광지를 함께 찾는다', () => {
  const found = keys('애월');
  assert.equal(found[0], 'region:aewol-hallim');
  assert.ok(found.includes('day:handam') && found.includes('day:geum-oreum'));
  assert.equal(keys('Aewol')[0], 'region:aewol-hallim');
  assert.equal(keys('涯月')[0], 'region:aewol-hallim');
});

test('해시태그로 찾는다', () => {
  assert.deepEqual(keys('#오름').sort(), ['day:geum-oreum', 'day:saebyeol-oreum', 'day:seongsan-ilchulbong', 'day:yeongsil']);
  assert.deepEqual(keys('#동백'), ['day:camellia-hill', 'day:hueree']);
  assert.ok(keys('#실내추천').includes('day:dongmun-market') && keys('#실내추천').includes('night:olle-market'));
  assert.ok(keys('동백').includes('day:hueree'), '# 없이도 찾음');
});

test('모든 태그 이름표는 6개 언어에서 결과나 안내가 있다', () => {
  for (const { search } of Object.values(MESSAGES)) {
    for (const id of TAG_IDS) {
      const result = searchPlaces(`#${search.tags[id]}`);
      assert.ok(id === 'haenyeoFood' ? result.noData === id : result.hits.length > 0, `${id}: ${search.tags[id]}`);
    }
  }
});

test('식당은 앱에 자료가 없다고 알리고 지어내지 않는다', () => {
  assert.deepEqual(searchPlaces('#해녀식당'), { hits: [], noData: 'haenyeoFood' });
  assert.equal(decodeURIComponent(kakaoSearchUrl('#해녀식당').split('/').pop()), '제주 해녀식당');
});

test('여러 낱말은 모두 맞는 곳만', () => {
  assert.deepEqual(keys('애월 #오름').sort(), ['day:geum-oreum', 'day:saebyeol-oreum']);
  assert.deepEqual(keys('#오름 #동백'), []);
  assert.deepEqual(keys('  '), []);
  assert.deepEqual(keys('#'), []);
  assert.deepEqual(keys('용두아ㅁ')[0], undefined);
});

const weather = (condition, at, windSpeed = 2) => ({ condition, isPrecipitating: condition === 'rain', windSpeed, observedAt: `2026-12-23T${at}:00:00.000Z` });
const run = (a, b) => updateRecord(updateRecord(undefined, a).record, b).change;

test('찜한 곳의 날씨 변화를 알아챈다', () => {
  assert.equal(updateRecord(undefined, weather('rain', '03')).change, null, '처음에는 알리지 않음');
  assert.equal(run(weather('rain', '03'), weather('overcast', '04')), 'rainStopped');
  assert.equal(run(weather('overcast', '03'), weather('rain', '04')), 'rainStarted');
  assert.equal(run(weather('overcast', '03'), weather('clear', '04')), 'cleared');
  assert.equal(run(weather('clear', '03'), weather('overcast', '04')), null, '흐려진 것만으로는 알리지 않음');
  assert.equal(run(weather('windy', '03', 10), weather('clear', '04', 4)), 'windCalmed');
  assert.equal(run(weather('clear', '03'), weather('windy', '04', 10)), 'windRose');
});

test('너무 오래된 기록이나 더 옛날 관측과는 비교하지 않는다', () => {
  assert.equal(run(weather('rain', '03'), weather('clear', '10')), null);
  assert.equal(run(weather('rain', '05'), weather('clear', '04')), null);
});
