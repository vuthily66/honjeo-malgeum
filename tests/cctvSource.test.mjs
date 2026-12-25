import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ JEJU_CCTVS, isLinkOnlyCctv, isLiveCctv, jejuCctvPage }, { findNearbyJejuCctvs }, { SPOTS }] = await loadModules(
  '/src/data/jejuCctv.ts',
  '/src/services/weatherApi.ts',
  '/src/data/jeju.ts',
);

test('재난안전대책본부 CCTV 20곳은 앱에서 재생하지 않고 공식 페이지로 연결한다', () => {
  const linked = JEJU_CCTVS.filter(isLinkOnlyCctv);
  assert.equal(linked.length, 20);
  for (const cam of linked) assert.match(jejuCctvPage(cam), /^https:\/\/bangjae\.jeju\.go\.kr\//);
  assert.ok(JEJU_CCTVS.filter(isLiveCctv).every((cam) => cam.kind === '한라산 국립공원'));
});

test('어느 관광지에서 열어도 재생할 카메라가 있고, 재난안전대책본부 영상은 없다', () => {
  for (const { position: [lat, lng], name } of SPOTS) {
    const cams = findNearbyJejuCctvs(lat, lng, { radiusKm: 200 });
    assert.ok(cams.length > 0, name);
    assert.ok(cams.every((cam) => cam.url.startsWith('https://hallacctv.kr/')), name);
  }
});

test('영상 중계 설정이 남아 있지 않다', () => {
  for (const file of ['vercel.json', 'netlify.toml', 'vite.config.ts', 'server.mjs']) {
    assert.ok(!readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes('59.8.86.94'), file);
  }
});
