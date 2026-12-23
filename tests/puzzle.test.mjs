import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [geo, { SPOTS }] = await loadModules('/src/data/jejuGeo.ts', '/src/data/jeju.ts');
const { PUZZLE_PIECES, project, puzzleAt, snapsTo } = geo;
const piece = (id) => PUZZLE_PIECES.find((p) => p.id === id);
const middle = ({ box }) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

test('조각 자리는 실제 방향과 맞음', () => {
  assert.equal(puzzleAt(project([33.5104, 126.4914])), 'north'); // 제주공항
  assert.equal(puzzleAt(project([33.4585, 126.942])), 'east'); // 성산일출봉
  assert.equal(puzzleAt(project([33.248, 126.56])), 'south'); // 서귀포
  assert.equal(puzzleAt(project([33.394, 126.24])), 'west'); // 협재
  assert.equal(puzzleAt(project([33.3617, 126.5292])), 'center'); // 백록담
});

test('모든 관광지가 다섯 조각 중 하나에 들어감', () => {
  for (const spot of SPOTS) assert.ok(puzzleAt(project(spot.position)), spot.id);
});

test('그림 자리는 자기 조각 안에 있음', () => {
  for (const { id, mark } of PUZZLE_PIECES) assert.equal(puzzleAt(mark), id);
});

test('조각은 제자리에서만 붙고 다른 조각 자리에는 붙지 않음', () => {
  for (const a of PUZZLE_PIECES) for (const b of PUZZLE_PIECES) assert.equal(snapsTo(a, middle(b)), a === b, `${a.id} → ${b.id}`);
  const near = middle(piece('north'));
  assert.ok(snapsTo(piece('north'), { x: near.x + 80, y: near.y - 60 }));
});
