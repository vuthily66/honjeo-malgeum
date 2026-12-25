import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ JEJU_CCTVS, isLinkOnlyCctv, isLiveCctv, jejuCctvPage }, { findNearbyJejuCctvs }] = await loadModules(
  '/src/data/jejuCctv.ts',
  '/src/services/weatherApi.ts',
);

test('허락받지 않은 CCTV 25곳은 앱에서 재생하지 않고 공식 페이지로 연결한다', () => {
  const linked = JEJU_CCTVS.filter(isLinkOnlyCctv);
  const halla = linked.filter((cam) => cam.kind === '한라산 국립공원');
  assert.equal(linked.length, 25);
  assert.equal(halla.length, 5);
  for (const cam of linked) {
    const page = cam.kind === '한라산 국립공원' ? /^https:\/\/www\.jeju\.go\.kr\/tool\/hallacctv\// : /^https:\/\/bangjae\.jeju\.go\.kr\//;
    assert.match(jejuCctvPage(cam), page);
  }
  assert.equal(JEJU_CCTVS.filter(isLiveCctv).length, 0);
  assert.deepEqual(findNearbyJejuCctvs(33.36, 126.53, { radiusKm: 200 }), []);
});

test('영상 중계 설정이 남아 있지 않다', () => {
  for (const file of ['vercel.json', 'netlify.toml', 'vite.config.ts', 'server.mjs']) {
    assert.ok(!readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes('59.8.86.94'), file);
  }
});
