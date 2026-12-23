import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ placeNames }, { MESSAGES }, { SPOTS, REGIONS }, { NIGHT_SPOTS }, { JEJU_CCTVS }] = await loadModules(
  '/src/i18n/context.ts',
  '/src/i18n/messages/index.ts',
  '/src/data/jeju.ts',
  '/src/data/nightSpots.ts',
  '/src/data/jejuCctv.ts',
);
const names = (place) => [
  ...SPOTS.map(({ id }) => [place.spotName(id), place.korean.spot(id), place.spot(id).name]),
  ...NIGHT_SPOTS.map(({ id }) => [place.nightName(id), place.korean.night(id), place.plain.night(id)]),
  ...REGIONS.map(({ id }) => [place.regionName(id), place.korean.region(id), place.region(id).name]),
  ...JEJU_CCTVS.map(({ id, name }) => [place.cctvName(id, name), place.korean.cctv(id, name), place.plain.cctv(id, name)]),
];

test('한국어 화면에는 겹쳐 적지 않는다', () => {
  for (const [full, korean, plain] of names(placeNames(MESSAGES.ko, 'ko'))) {
    assert.equal(korean, '');
    assert.equal(full, plain);
  }
});

test('외국어 화면의 모든 장소명 뒤에 한국어 원래 이름이 붙는다', () => {
  for (const lang of ['en', 'vi', 'zh', 'ja', 'ru']) {
    for (const [full, korean, plain] of names(placeNames(MESSAGES[lang], lang))) {
      assert.match(korean, /[가-힣]|^1100/, `${lang} ${plain}`);
      assert.equal(full, ['zh', 'ja'].includes(lang) ? `${plain}（${korean}）` : `${plain} (${korean})`);
    }
  }
});
