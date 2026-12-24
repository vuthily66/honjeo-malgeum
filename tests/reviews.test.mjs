import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadModules } from './helpers.mjs';

const [reviews, photos, jeju, night] = await loadModules('/src/lib/reviews.ts', '/src/data/photos.ts', '/src/data/jeju.ts', '/src/data/nightSpots.ts');

test('후기: 서버 답을 목록 · 개수 · 평균으로 바꾼다', () => {
  const row = { id: 'a', rating: 4, body: '좋아요', nickname: '제주', updated_at: '2026-12-24T00:00:00Z', mine: true, total: 7, average: '4.3' };
  assert.deepEqual(reviews.toReviewList([row]), {
    reviews: [{ id: 'a', rating: 4, body: '좋아요', author: '제주', updatedAt: row.updated_at, mine: true }],
    total: 7,
    average: 4.3,
  });
  assert.deepEqual(reviews.toReviewList([]), { reviews: [], total: 0, average: 0 });
});

test('후기: 앱의 모든 장소와 검색한 장소에 쓸 수 있다', () => {
  for (const { id } of jeju.SPOTS) assert.ok(reviews.isPlaceKey(`day:${id}`), id);
  for (const { id } of night.NIGHT_SPOTS) assert.ok(reviews.isPlaceKey(`night:${id}`), id);
  assert.ok(reviews.isPlaceKey('tour:126437') && reviews.isPlaceKey('kakao:8137464'));
  assert.ok(!reviews.isPlaceKey('kakao:') && !reviews.isPlaceKey("day:x' or 1=1"));
  assert.ok(readFileSync('supabase/reviews.sql', 'utf8').includes('^((day|night):[a-z0-9-]{1,60}|(tour|kakao):[0-9]{1,20})$'));
});

test('사진: 파일이 있고, 사진 없는 곳에 다른 곳 사진을 쓰지 않는다', () => {
  for (const [key, photo] of Object.entries(photos.PHOTOS)) {
    const head = readFileSync(`public/${photo.src.slice(photo.src.indexOf('photos/'))}`).subarray(0, 2).toString('hex');
    assert.equal(head, 'ffd8', key);
    assert.ok(photo.artist && photo.license && photo.page && photos.licenseUrl(photo.license), key);
  }
  for (const spot of jeju.SPOTS) assert.ok(!photos.spotPhoto(spot.id, spot.regionId).src.includes('/region-'), spot.id);
  for (const spot of night.NIGHT_SPOTS) assert.ok(!photos.nightPhoto(spot.id, spot.regionId).src.includes('/region-'), spot.id);
});
