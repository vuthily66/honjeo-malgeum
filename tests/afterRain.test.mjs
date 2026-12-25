import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOW, REGION_IDS, hours, loadModules, reading } from './helpers.mjs';

const LANGS = ['ko', 'en', 'vi', 'zh', 'ja', 'ru'];
const [{ assessVisit }, { assessSpot, deriveWeather }, { SPOTS, SPOT_BY_ID }, { answerTopic }, { recommend }, { answerQuestion }, { weatherPoints }, { suitabilityText }, ...dictionaries] = await loadModules(
  '/src/lib/nightLogic.ts',
  '/src/lib/weatherLogic.ts',
  '/src/data/jeju.ts',
  '/src/lib/chatTopics.ts',
  '/src/lib/recommend.ts',
  '/src/lib/assistant.ts',
  '/src/lib/booking.ts',
  '/src/i18n/labels.ts',
  ...LANGS.map((lang) => `/src/i18n/messages/${lang}.ts`),
);
const spot = SPOT_BY_ID.eongtto;
const clear = deriveWeather(reading({ sky: 'clear' }));

test('엉또폭포는 맑아도 가기 좋다고 하지 않는다', () => {
  const { level, reason } = assessVisit(spot, clear, NOW);
  assert.deepEqual([level, reason], ['caution', 'needsRain']);
});

test('폭우와 강풍이면 그대로 피하라고 한다', () => {
  for (const change of [{ precipType: 'rain', rain1h: 20 }, { windSpeed: 13 }]) {
    assert.equal(assessVisit(spot, deriveWeather(reading(change)), NOW).level, 'avoid');
  }
});

test('다른 관광지의 판정은 바뀌지 않는다', () => {
  for (const other of SPOTS.filter(({ id }) => id !== 'eongtto')) {
    assert.deepEqual(assessVisit(other, clear, NOW), assessSpot(clear, other.category), other.id);
  }
});

test('AI 가이드는 추천 카드에 넣지 않고, 물어보면 큰비가 필요하다고 말한다', () => {
  const regions = Object.fromEntries(REGION_IDS.map((id) => [id, deriveWeather(reading({ sky: 'clear', hourly: hours({ sky: 'clear' }) }))]));
  const context = { snapshot: { regions }, currentId: 'seogwipo-jungmun', plan: recommend('seogwipo-jungmun', regions, NOW), spotWeather: (id) => regions[SPOT_BY_ID[id].regionId], now: NOW };
  assert.ok(answerTopic('sunny', context).cards.every((card) => card.id !== 'eongtto'));
  const reply = answerQuestion('엉또폭포 어때?', context);
  LANGS.forEach((lang, index) => {
    const t = dictionaries[index][lang];
    const text = reply.render(t, { lang, regionName: (id) => t.places.regions[id].name, spotName: (id) => id, nightName: (id) => id });
    assert.ok(text.includes(t.assess.needsRain()), `${lang}: ${text}`);
  });
});

test('이름표와 날씨 포인트도 큰비가 필요하다고 말한다', () => {
  const points = weatherPoints({ id: 'eongtto', indoor: false, stars: false, weather: deriveWeather(reading({ sky: 'clear', windSpeed: 1 })) });
  assert.equal(points[0].key, 'needsRain');
  assert.ok(points.every(({ key }) => key !== 'calmOutdoor' && key !== 'mild'));
  LANGS.forEach((lang, index) => {
    const t = dictionaries[index][lang];
    assert.equal(suitabilityText(assessVisit(spot, clear, NOW), t), t.suitability.afterRain);
  });
});
