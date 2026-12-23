import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOW, REGION_IDS, hours, loadModules, reading } from './helpers.mjs';

const LANGS = ['ko', 'en', 'vi', 'zh', 'ja', 'ru'];
const [{ answerTopic, answerNearby }, { recommend }, { answerQuestion }, { deriveWeather }, { SPOT_BY_ID }, { NIGHT_SPOT_BY_ID }, { spotInfo }, ...dictionaries] = await loadModules(
  '/src/lib/chatTopics.ts',
  '/src/lib/recommend.ts',
  '/src/lib/assistant.ts',
  '/src/lib/weatherLogic.ts',
  '/src/data/jeju.ts',
  '/src/data/nightSpots.ts',
  '/src/data/spotInfo.ts',
  ...LANGS.map((lang) => `/src/i18n/messages/${lang}.ts`),
);
const messages = Object.fromEntries(LANGS.map((lang, index) => [lang, dictionaries[index][lang]]));
const placeOf = (lang) => ({ lang, regionName: (id) => messages[lang].places.regions[id].name });
const ko = messages.ko.chat.topics;
const say = (reply, lang = 'ko') => reply.render(messages[lang], placeOf(lang));

const RAIN = { precipType: 'rain', rain1h: 2, hourly: hours({ precipType: 'rain', pop: 90 }) };
const CLEAR = { sky: 'clear', hourly: hours({ sky: 'clear' }) };
const WINDY = { windSpeed: 7, hourly: hours({ windSpeed: 7 }) };
const every = (change) => Object.fromEntries(REGION_IDS.map((id) => [id, change]));

function contextOf(changes, now = NOW, currentId = 'jeju-city') {
  const regions = Object.fromEntries(REGION_IDS.map((id) => [id, deriveWeather(reading(changes[id]))]));
  return { snapshot: { regions }, currentId, plan: recommend(currentId, regions, now), spotWeather: (id) => regions[SPOT_BY_ID[id].regionId], now };
}
const EVENING = new Date('2026-12-23T19:30:00+09:00');
const DAWN = new Date('2026-12-23T03:30:00+09:00');

test('해 뜨는 곳: 하늘이 맑은 권역의 야외만 고른다', () => {
  const reply = answerTopic('sunny', contextOf({ 'jeju-city': RAIN, 'seongsan-gujwa': CLEAR, 'seogwipo-jungmun': CLEAR }));
  assert.equal(say(reply), ko.sunny);
  assert.equal(reply.cards.length, 3);
  for (const card of reply.cards) {
    assert.ok(['seongsan-gujwa', 'seogwipo-jungmun'].includes(card.regionId));
    assert.equal(card.target.indoor, false);
  }
});

test('해 뜨는 곳: 맑은 곳이 없으면 없다고 말하고 비 없는 곳을 고른다', () => {
  const reply = answerTopic('sunny', contextOf({ 'jeju-city': RAIN }));
  assert.equal(say(reply), ko.sunnyNone);
  assert.ok(reply.cards.length > 0 && reply.cards.every((card) => card.regionId !== 'jeju-city'));
});

test('해 뜨는 곳: 밤에는 해가 졌다고 말하고 밤에 열린 곳만 고른다', () => {
  const reply = answerTopic('sunny', contextOf(every(CLEAR), EVENING));
  assert.equal(say(reply), ko.sunnyNight);
  assert.ok(reply.cards.length > 0 && reply.cards.every((card) => card.kind === 'night' && ['open', 'always', 'closingSoon'].includes(card.open.status)));
});

test('걷기 좋은 곳: 바람이 약한 순서이고 반나절 등산 코스는 없다', () => {
  const reply = answerTopic('walk', contextOf({ ...every(WINDY), 'pyoseon-namwon': { windSpeed: 1 }, 'seongsan-gujwa': { windSpeed: 2 } }));
  assert.equal(say(reply), ko.walk);
  const winds = reply.cards.map((card) => card.target.weather.windSpeed);
  assert.deepEqual(winds, [...winds].sort((a, b) => a - b));
  assert.ok(winds.every((wind) => wind < 6));
  assert.ok(reply.cards.every((card) => spotInfo(card.id).minutes <= 120));
});

test('걷기 좋은 곳: 모두 바람이 불면 바람이 약하다고 하지 않는다', () => {
  assert.equal(say(answerTopic('walk', contextOf(every(WINDY)))), ko.walkWindy);
});

test('섬 전체에 비가 오면 야외를 권하지 않고 실내로 돌린다', () => {
  for (const topic of ['sunny', 'walk', 'rain']) {
    const reply = answerTopic(topic, contextOf(every(RAIN)));
    assert.ok(reply.cards.length > 0, topic);
    assert.ok(reply.cards.every((card) => card.target.indoor), topic);
  }
  assert.ok(say(answerTopic('sunny', contextOf(every(RAIN)))).startsWith(ko.noOutdoor));
});

test('비 올 때: 지금 비가 오는지 사실대로 말하고 카페는 카카오맵으로 잇는다', () => {
  const wet = answerTopic('rain', contextOf({ 'jeju-city': RAIN }));
  const dry = answerTopic('rain', contextOf({}));
  assert.ok(say(wet).startsWith(ko.rainNow('제주시권')));
  assert.ok(say(dry).startsWith(ko.rainNot('제주시권')));
  assert.match(decodeURIComponent(wet.link.url), /^https:\/\/map\.kakao\.com\/link\/search\/제주시 실내 카페$/);
});

test('새벽에는 문 닫은 곳을 열렸다고 하지 않는다', () => {
  for (const topic of ['sunny', 'walk', 'rain']) {
    for (const card of answerTopic(topic, contextOf(every(CLEAR), DAWN)).cards) assert.notEqual(card.open.status, 'closed', topic);
  }
});

test('주변 안내: 위치가 있으면 가까운 곳부터, 날씨가 없어도 답한다', () => {
  const seongsan = SPOT_BY_ID['seongsan-ilchulbong'].position;
  const near = answerNearby({ currentId: 'jeju-city', now: NOW, position: seongsan, weather: null });
  assert.ok(near.cards.some((card) => card.id === 'seongsan-ilchulbong'));
  assert.ok(near.cards.every((card) => card.target === null));
  assert.ok(say(near).startsWith(ko.nearMe));
  const region = answerNearby({ currentId: 'jeju-city', now: EVENING, position: null, weather: contextOf({}) });
  assert.ok(say(region).startsWith(ko.nearRegion('제주시권')));
  assert.ok(region.cards.every((card) => NIGHT_SPOT_BY_ID[card.id]));
});

test('답하지 못하는 질문에는 모른다고 말하고 선택지를 다시 보여 준다', () => {
  const reply = answerQuestion('렌터카 보험은 어떻게 들어?', contextOf({}));
  assert.equal(say(reply), ko.unknown);
  assert.equal(reply.suggest, true);
});

test('6개 언어 모두 빈 값 없이 문장을 만든다', () => {
  for (const now of [NOW, EVENING, DAWN]) {
    for (const changes of [{}, every(RAIN), every(CLEAR), every(WINDY)]) {
      const context = contextOf(changes, now);
      const replies = [...['sunny', 'walk', 'rain'].map((topic) => answerTopic(topic, context)), answerNearby({ currentId: 'jeju-city', now, position: null, weather: context })];
      for (const reply of replies) for (const lang of LANGS) assert.doesNotMatch(say(reply, lang), /undefined|null|NaN|=>|\[object/);
    }
  }
});
