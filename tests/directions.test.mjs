import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ AIRPORT, PARKING, resolveOrigin, kakaoRouteUrl, googleRouteUrl }, { MESSAGES }, { SPOTS }] = await loadModules(
  '/src/lib/directions.ts',
  '/src/i18n/messages/index.ts',
  '/src/data/jeju.ts',
);
const seogwipo = [33.25, 126.56];
const seoul = [37.56, 126.97];
const picked = { name: '협재해수욕장', position: [33.394, 126.239] };
const place = { mode: 'place', kind: 'day', id: 'x' };
const kind = (choice, gps, stop = null) => resolveOrigin(choice, gps, stop).kind;

test('출발지는 직접 고른 곳 → 제주 안의 현재 위치 → 제주국제공항 순서', () => {
  assert.equal(kind(place, seogwipo, picked), 'place');
  assert.equal(kind({ mode: 'auto' }, seogwipo), 'gps');
  assert.equal(kind({ mode: 'auto' }, null), 'airport');
  assert.equal(kind({ mode: 'auto' }, seoul), 'airport');
  assert.equal(kind({ mode: 'gps' }, null), 'airport');
  assert.equal(kind({ mode: 'airport' }, seogwipo), 'airport');
  assert.equal(kind(place, null, null), 'airport');
});

test('카카오맵 주소는 by/car 방식으로 출발지와 목적지를 함께 넘긴다', () => {
  const url = kakaoRouteUrl([{ name: AIRPORT.koName, position: AIRPORT.position }, { name: '성산일출봉', position: [33.458, 126.9425] }]);
  assert.equal(
    decodeURIComponent(url),
    'https://map.kakao.com/link/by/car/제주국제공항,33.5063344,126.4952613/성산일출봉,33.458,126.9425',
  );
  const odd = decodeURIComponent(kakaoRouteUrl([{ name: '가,나/다', position: seogwipo }, picked]));
  assert.match(odd, /by\/car\/가 나 다,33\.25,126\.56\//);
});

test('Google 지도 주소는 출발지와 목적지를 함께 넘긴다', () => {
  const url = new URL(googleRouteUrl(AIRPORT.position, picked.position, 'vi'));
  assert.equal(url.pathname, '/maps/dir/');
  assert.equal(url.searchParams.get('origin'), '33.5063344,126.4952613');
  assert.equal(url.searchParams.get('destination'), '33.394,126.239');
  assert.equal(url.searchParams.get('hl'), 'vi');
});

test('6개 언어에 출발지 문구가 모두 있다', () => {
  const keys = Object.keys(MESSAGES.ko.directions.origin);
  for (const [lang, { directions }] of Object.entries(MESSAGES)) {
    assert.deepEqual(Object.keys(directions.origin), keys, lang);
    for (const value of Object.values(directions.origin)) assert.ok(value, lang);
  }
});

test('정상 좌표인 곳은 길찾기에서만 주차장 좌표를 쓴다', () => {
  for (const { id, spot, parking } of PARKING) {
    assert.deepEqual(SPOTS.find((item) => item.id === id).position, spot, `${id}: 관광지 좌표가 바뀌면 표도 고쳐야 함`);
    const url = kakaoRouteUrl([{ name: '가', position: AIRPORT.position }, { name: '나', position: spot }]);
    assert.ok(url.endsWith(`,${parking[0]},${parking[1]}`), id);
    assert.equal(new URL(googleRouteUrl(AIRPORT.position, spot, 'en')).searchParams.get('destination'), parking.join(','), id);
  }
});
