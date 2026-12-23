import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOW, REGION_IDS, hours, loadModules, reading } from './helpers.mjs';

const LANGS = ['ko', 'en', 'vi', 'zh', 'ja', 'ru'];
const [{ recommend }, { recommendationText, groupPicks }, { answerQuestion, answerWithoutWeather }, { deriveWeather }, ...dictionaries] = await loadModules(
  '/src/lib/recommend.ts',
  '/src/lib/recommendText.ts',
  '/src/lib/assistant.ts',
  '/src/lib/weatherLogic.ts',
  ...LANGS.map((lang) => `/src/i18n/messages/${lang}.ts`),
);
const messages = Object.fromEntries(LANGS.map((lang, index) => [lang, dictionaries[index][lang]]));
const placeOf = (lang) => ({ lang, regionName: (id) => messages[lang].places.regions[id].name });

const RAIN = { precipType: 'rain', rain1h: 2, hourly: hours({ precipType: 'rain', pop: 90 }) };
const island = (changes) => Object.fromEntries(REGION_IDS.map((id) => [id, deriveWeather(reading(changes[id]))]));
const regions = island({ 'jeju-city': RAIN, 'seongsan-gujwa': { sky: 'clear' }, 'aewol-hallim': RAIN });
const plan = recommend('jeju-city', regions, NOW);
const context = { snapshot: { regions }, currentId: 'jeju-city', plan, spotWeather: () => regions['jeju-city'], now: NOW };

const QUESTIONS = {
  ko: ['지금 제일 맑은 곳은?', '어디로 갈까? 추천해 줘', '가까운 곳 추천'],
  en: ['Where is it sunniest right now?', 'Can you recommend a place?'],
  vi: ['Bây giờ nơi nào nắng nhất?', 'Gợi ý cho mình nơi nên đi'],
  zh: ['现在哪里最晴朗？', '推荐一个地方'],
  ja: ['今いちばん晴れているのはどこ？', 'おすすめは？'],
  ru: ['Где сейчас солнечнее всего?', 'Посоветуй, куда поехать'],
};

for (const lang of LANGS) {
  test(`AI 답변은 홈과 같은 추천을 쓴다 (${lang})`, () => {
    const expected = recommendationText(plan, messages[lang], placeOf(lang), NOW);
    for (const question of QUESTIONS[lang]) {
      const reply = answerQuestion(question, context);
      assert.equal(reply.render(messages[lang], placeOf(lang)), expected, question);
      assert.deepEqual(reply.actions.map((action) => action.regionId), groupPicks(plan).map(({ pick }) => pick.regionId));
    }
    assert.doesNotMatch(expected, /undefined|null|NaN|\[object/);
  });
}

test('맑은 곳이 없으면 AI도 없다고 말한다', () => {
  const dry = recommend('jeju-city', island({ 'jeju-city': RAIN }), NOW);
  for (const lang of LANGS) assert.ok(recommendationText(dry, messages[lang], placeOf(lang), NOW).startsWith(messages[lang].rec.noneClear));
});

test('날씨가 없으면 CCTV는 열고 날씨 질문에는 모른다고 답한다', () => {
  assert.equal(answerWithoutWeather('중문 CCTV 보여 줘', 'jeju-city', NOW).autoAction.regionId, 'seogwipo-jungmun');
  const reply = answerWithoutWeather('지금 제일 맑은 곳은?', 'jeju-city', NOW);
  assert.equal(reply.render(messages.ko), messages.ko.data.chatUnavailable);
});

test('베트남어 giờ(지금)를 gió(바람)로 오해하지 않는다', () => {
  const vi = (question) => answerQuestion(question, context).render(messages.vi, placeOf('vi'));
  assert.equal(vi('bay gio noi nao nang nhat?'), vi('Bây giờ nơi nào nắng nhất?'));
  assert.match(vi('Bây giờ gió có mạnh không?'), /m\/s/);
  assert.doesNotMatch(vi('Bây giờ gió có mạnh không?'), /▪/);
});
