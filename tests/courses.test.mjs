import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ pickCourses, kakaoCourseUrl }, { SPOTS, REGIONS, spotsOf }, { SPOT_INFO }, { MESSAGES }, { mixKinds }, { dayOpenState }, { deriveWeather }] = await loadModules(
  '/src/lib/courses.ts',
  '/src/data/jeju.ts',
  '/src/data/spotInfo.ts',
  '/src/i18n/messages/index.ts',
  '/src/lib/variety.ts',
  '/src/lib/nightLogic.ts',
  '/src/lib/weatherLogic.ts',
);
const TUESDAY = new Date('2026-12-22T11:00:00+09:00');
const weather = (over = {}) =>
  deriveWeather({ temp: 12, humidity: 50, windSpeed: 2, windDirection: 0, rain1h: 0, precipType: 'none', sky: 'clear', pop: 0, observedAt: TUESDAY.toISOString(), ...over });
const pick = (regionId, now, over) => {
  const own = weather(over);
  return pickCourses({ regionId, weather: own, now, spotWeather: () => own });
};
const kinds = (result) => result.courses.map(({ kind }) => kind);

test('모든 권역에 관광지가 9곳 이상이고 분류가 3가지 이상', () => {
  for (const { id } of REGIONS) {
    const spots = spotsOf(id);
    assert.ok(spots.length >= 9, `${id}: ${spots.length}`);
    assert.ok(new Set(spots.map((spot) => spot.category)).size >= (id === 'hallasan' ? 2 : 3), id);
  }
});

test('관광지마다 운영 정보와 6개 언어 이름·소개가 있고 id가 겹치지 않음', () => {
  assert.equal(new Set(SPOTS.map(({ id }) => id)).size, SPOTS.length);
  for (const spot of SPOTS) {
    assert.ok(SPOT_INFO[spot.id], spot.id);
    assert.ok(spot.position[0] > 33.1 && spot.position[0] < 33.6 && spot.position[1] > 126.1 && spot.position[1] < 127, spot.id);
    for (const [lang, { places }] of Object.entries(MESSAGES)) {
      const text = places.spots[spot.id];
      assert.ok(text?.name && text.description, `${lang} ${spot.id}`);
      assert.equal(Boolean(text.tip), Boolean(spot.tip), `${lang} ${spot.id} tip`);
      if (lang !== 'ko') assert.ok(!/[가-힣]/.test(text.name + text.description), `${lang} ${spot.id}`);
      if (lang === 'ru') assert.ok(!/[A-Za-z\u00ad]/.test(text.name), `${lang} ${spot.id}`);
    }
  }
});

test('맑고 바람이 약하면 해안도로 드라이브와 러닝이 먼저', () => {
  for (const id of ['pyoseon-namwon', 'seongsan-gujwa', 'aewol-hallim', 'seogwipo-jungmun', 'jeju-city']) {
    const result = pick(id, TUESDAY);
    assert.equal(result.mood, 'clear');
    assert.deepEqual(kinds(result).slice(0, 2), ['drive', 'run'], id);
  }
});

test('흐린 겨울날 남원은 동백, 여름에는 동백 대신 숲길', () => {
  assert.equal(kinds(pick('pyoseon-namwon', TUESDAY, { sky: 'overcast' }))[0], 'camellia');
  const summer = kinds(pick('pyoseon-namwon', new Date('2026-07-21T11:00:00+09:00'), { sky: 'overcast' }));
  assert.equal(summer[0], 'forest');
  assert.ok(!summer.includes('camellia'));
});

test('비가 오면 모든 권역에 실내 코스만, 바람이 세면 바닷가 코스는 없음', () => {
  for (const { id } of REGIONS) {
    const rain = pick(id, TUESDAY, { precipType: 'rain', rain1h: 4, sky: 'overcast' });
    assert.deepEqual(kinds(rain), ['indoor'], id);
    const windy = pick(id, TUESDAY, { windSpeed: 7 });
    assert.equal(windy.mood, 'windy');
    assert.ok(windy.courses.length > 0 && !kinds(windy).some((kind) => kind === 'drive' || kind === 'run'), id);
  }
});

test('월요일에 쉬는 곳은 코스에서 빠짐', () => {
  const monday = new Date('2026-12-21T11:00:00+09:00');
  assert.equal(dayOpenState('haenyeo-museum', monday).status, 'closed');
  assert.equal(dayOpenState('haenyeo-museum', TUESDAY).status, 'open');
  const { courses } = pick('seongsan-gujwa', monday, { precipType: 'rain', rain1h: 4, sky: 'overcast' });
  assert.deepEqual(courses[0].stops.map(({ id }) => id), ['manjanggul', 'siheung-haenyeo']);
});

test('해가 졌거나 날씨가 없으면 날씨가 좋다고 하지 않음', () => {
  assert.equal(pick('pyoseon-namwon', new Date('2026-12-22T20:00:00+09:00')).mood, 'dark');
  const none = pickCourses({ regionId: 'pyoseon-namwon', weather: null, now: TUESDAY, spotWeather: () => null });
  assert.equal(none.mood, 'unknown');
  assert.ok(none.courses.length > 0);
});

test('순위가 같은 곳끼리만 분류를 번갈아 놓음', () => {
  const items = [['a', 0, 'x'], ['b', 0, 'x'], ['c', 0, 'y'], ['d', 1, 'z']];
  assert.deepEqual(mixKinds(items, (i) => i[1], (i) => i[2]).map((i) => i[0]), ['a', 'c', 'b', 'd']);
});

test('카카오맵 여러 곳 길찾기 주소', () => {
  assert.equal(decodeURIComponent(kakaoCourseUrl([{ name: '가', position: [1, 2] }, { name: '나', position: [3, 4] }])), 'https://map.kakao.com/link/by/car/가,1,2/나,3,4');
});
