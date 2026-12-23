import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';

const [{ mayAsk }] = await loadModules('/src/lib/alertAsk.ts');
const DAY = 86_400_000;
const NOW = Date.parse('2026-12-23T12:00:00+09:00');

test('날씨 알림 질문: 처음에는 묻고, 답한 뒤 7일 동안은 묻지 않는다', () => {
  assert.equal(mayAsk(null, NOW), true);
  assert.equal(mayAsk({ at: NOW, count: 1 }, NOW), false);
  assert.equal(mayAsk({ at: NOW - 7 * DAY + 1, count: 1 }, NOW), false);
  assert.equal(mayAsk({ at: NOW - 7 * DAY, count: 1 }, NOW), true);
});

test('날씨 알림 질문: 두 번 답했으면 더 묻지 않는다', () => {
  assert.equal(mayAsk({ at: NOW - 365 * DAY, count: 2 }, NOW), false);
});
