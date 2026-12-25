import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ tourPlace }] = await loadModules('/src/services/placeSearch.ts');
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('앱에 들어가는 패키지가 모두 오픈소스 안내에 있다 (없으면 npm run licenses)', () => {
  const page = read('public/licenses.html');
  for (const name of Object.keys(JSON.parse(read('package.json')).dependencies)) assert.ok(page.includes(`<strong>${name}</strong>`), name);
});

test('관광공사 사진의 공공누리 유형을 함께 가져온다', () => {
  const item = { contentid: 1, title: '가시오름', mapx: '126.24', mapy: '33.25', firstimage: 'http://example.test/a.jpg' };
  assert.equal(tourPlace({ ...item, cpyrhtDivCd: 'Type3' }).imageType, '3');
  assert.equal(tourPlace(item).imageType, undefined);
});
