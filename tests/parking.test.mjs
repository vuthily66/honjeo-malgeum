import assert from 'node:assert/strict';
import test from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ parkingWords, rankParking }, jeju, night] = await loadModules('/src/services/parking.ts', '/src/data/jeju.ts', '/src/data/nightSpots.ts');
const lot = (place_name, distance, kind = '주차장') => ({
  id: place_name + distance, place_name, distance: String(distance), x: '126.2', y: '33.4',
  category_name: `교통,수송 > 교통시설 > 주차장${kind === '주차장' ? '' : ` > ${kind}`}`,
});
const names = (...args) => rankParking(...args).map((item) => item.name);

test('그 장소의 주차장을 먼저, 가게 주차장은 뺀다', () => {
  assert.deepEqual(
    names('협재해수욕장', [lot('그루브 주차장', 71), lot('스타벅스 제주협재점 주차장', 74), lot('협재해수욕장 2주차장', 128), lot('협재해수욕장 1주차장', 136), lot('공영주차장', 155, '공영주차장')]),
    ['협재해수욕장 2주차장', '협재해수욕장 1주차장', '공영주차장'],
  );
});

test('입구가 먼 곳은 이름이 맞으면 멀어도 보여 준다', () => {
  assert.deepEqual(names('영실탐방로', [lot('영실입구 주차장', 1072)]), ['영실입구 주차장']);
  assert.deepEqual(names('성산일출봉', [lot('공한지무료주차장', 932), lot('성산일출봉 주차장', 753)]), ['성산일출봉 주차장']);
});

test('이름이 안 맞는 먼 주차장은 보여 주지 않는다', () => {
  assert.deepEqual(names('보롬왓', [lot('제주아트랜드 주차장2', 1437), lot('어느 공영주차장', 1200, '공영주차장')]), []);
});

test('같은 주차장은 한 번만, 전기차 충전소는 뺀다', () => {
  const charger = { ...lot('쇠소깍 공영주차장 전기차충전소', 189), category_name: '교통,수송 > 자동차 > 전기차 충전소' };
  assert.deepEqual(names('쇠소깍', [charger, lot('쇠소깍공영주차장', 269), lot('쇠소깍 공영주차장', 260)]), ['쇠소깍 공영주차장']);
});

test('모든 장소에서 맞춰 볼 이름이 나온다', () => {
  for (const name of [...jeju.SPOTS.map((s) => s.name), ...night.NIGHT_SPOTS.map((s) => s.name.ko)]) {
    assert.ok(parkingWords(name).length > 0, name);
  }
  assert.ok(!parkingWords('서귀포 매일올레시장').includes('서귀포'));
});
