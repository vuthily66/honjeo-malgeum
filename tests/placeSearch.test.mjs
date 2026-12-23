import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadModules } from './helpers.mjs';
import { handleApiRequest } from '../server/apiProxy.mjs';

const [{ tourPlace, kakaoPlace, mergePlaces, toAdmission, feeFromInfo }] = await loadModules('/src/services/placeSearch.ts');

const tour = tourPlace({ contentid: 1, contenttypeid: 12, title: '성산일출봉(UNESCO)', addr1: '제주특별자치도 서귀포시', mapx: '126.9410', mapy: '33.4581' });
const kakao = (id, name, x, y, address = '제주특별자치도 서귀포시 성산읍') => kakaoPlace({ id, place_name: name, x, y, road_address_name: address });

test('같은 곳은 관광공사 결과만 남고, 다른 곳은 더해진다', () => {
  const merged = mergePlaces([tour], [kakao('a', '성산일출봉', '126.9411', '33.4582'), kakao('b', '성산 카페', '126.93', '33.46')]);
  assert.deepEqual(merged.map((p) => p.id), ['tour:1', 'kakao:b']);
});

test('제주 밖 주소와 좌표 없는 항목은 버린다', () => {
  assert.equal(kakao('c', '서울 가게', '126.9', '37.5', '서울특별시 중구'), null);
  assert.equal(tourPlace({ contentid: 2, title: '좌표 없음' }), null);
});

test('이용 정보는 종류별 항목에서 읽고 태그를 지운다', () => {
  const info = toAdmission({ usetimeculture: '09:00<br>~18:00', usefee: '어른 3,000원', restdateculture: '월요일' });
  assert.equal(info.hours, '09:00\n~18:00');
  assert.equal(info.fee, '어른 3,000원');
  assert.equal(info.closed, '월요일');
  assert.equal(info.parking, '');
});

test('입장료는 반복 안내의 요금 항목에서 읽는다', () => {
  const fee = feeFromInfo([
    { infoname: '입 장 료', infotext: '어른 5,000원<br>어린이 2,500원' },
    { infoname: '화장실', infotext: '있음' },
    { infoname: '주차요금', infotext: '무료' },
  ]);
  assert.equal(fee, '어른 5,000원\n어린이 2,500원');
  assert.equal(feeFromInfo([]), '');
});

test('서버는 검색과 상세 조회만 더 허용한다', async () => {
  const call = async (path) => (await handleApiRequest('GET', new URL(`http://x/api/tour/B551011/KorService2/${path}`), {})).status;
  // 키가 없으면 503 (허용된 경로), 허용하지 않은 경로는 404
  assert.equal(await call('searchKeyword2'), 503);
  assert.equal(await call('detailIntro2'), 503);
  assert.equal(await call('detailInfo2'), 503);
  assert.equal(await call('areaBasedSyncList2'), 404);
});
