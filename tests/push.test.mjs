import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { REGION_IDS, loadModules, reading } from './helpers.mjs';

// 서버 함수의 규칙이 앱과 같은지 확인 (서버 함수는 앱 코드를 불러올 수 없어 따로 적어 둠)
const [server, alerts, { deriveWeather }, { MESSAGES }, { pushPlaces }, { SPOTS }, { NIGHT_SPOTS }, { CHANGE_EMOJI }] = await loadModules(
  '/supabase/functions/weather-push/logic.ts',
  '/src/lib/weatherAlerts.ts',
  '/src/lib/weatherLogic.ts',
  '/src/i18n/messages/index.ts',
  '/src/lib/push.ts',
  '/src/data/jeju.ts',
  '/src/data/nightSpots.ts',
  '/src/components/FavoritesSheet.tsx',
);

const T1 = '2026-12-23T03:00:00.000Z';
const T2 = '2026-12-23T04:00:00.000Z';
const SKY = { clear: '1', partlyCloudy: '3', overcast: '4' };
const seen = (values = {}) => ({ wet: false, wind: 3, sky: '4', observedAt: T2, ...values });
const state = (values = {}) => ({ wet: false, windy: false, clear: false, observedAt: T1, ...values });
const row = (values = {}) => ({
  id: '1', endpoint: '', p256dh: '', auth: '', lang: 'ko', better: true, worse: true,
  places: [{ key: 'day:yongduam', name: '용두암', nx: 52, ny: 38 }], states: { 'day:yongduam': state({ wet: true }) }, ...values,
});
const weather = (value) => new Map([['52,38', value]]);

test('모든 날씨 조합에서 앱과 서버가 같은 변화를 알린다', () => {
  const all = ['none', 'rain', 'snow'].flatMap((precipType) =>
    [3, 8.9, 9, 14].flatMap((windSpeed) => Object.keys(SKY).map((sky) => ({ precipType, windSpeed, sky }))),
  );
  const observation = (item, observedAt) => ({ wet: item.precipType !== 'none', wind: item.windSpeed, sky: SKY[item.sky], observedAt });
  for (const before of all) {
    const appBefore = alerts.updateRecord(undefined, deriveWeather(reading({ ...before, observedAt: T1 }))).record;
    const serverBefore = server.compare(undefined, observation(before, T1)).state;
    for (const after of all) {
      const app = alerts.updateRecord(appBefore, deriveWeather(reading({ ...after, observedAt: T2 }))).change;
      assert.equal(server.compare(serverBefore, observation(after, T2)).change, app, JSON.stringify({ before, after }));
    }
  }
});

test('알림 문구와 그림이 6개 언어 모두 앱과 같다', () => {
  assert.deepEqual(Object.keys(server.TEXTS).sort(), Object.keys(MESSAGES).sort());
  for (const [lang, { alert }] of Object.entries(MESSAGES)) {
    assert.deepEqual(server.TEXTS[lang], { title: alert.changedTitle, changes: alert.changes });
  }
  const before = { rainStopped: { wet: true }, cleared: {}, windCalmed: { windy: true }, rainStarted: {}, windRose: {} };
  const after = { rainStopped: {}, cleared: { sky: '1' }, windCalmed: {}, rainStarted: { wet: true }, windRose: { wind: 12 } };
  for (const [kind, emoji] of Object.entries(CHANGE_EMOJI)) {
    const { message } = server.review(row({ states: { 'day:yongduam': state(before[kind]) } }), weather(seen(after[kind])));
    assert.equal(message.body, `${emoji} 용두암: ${MESSAGES.ko.alert.changes[kind]}`);
  }
});

test('비가 그치면 한 번만 보낸다', () => {
  const first = server.review(row(), weather(seen()));
  assert.equal(first.message.body, '🌤️ 용두암: 비·눈이 그쳤어요');
  const second = server.review(row({ states: first.states }), weather(seen()));
  assert.equal(second.message, null);
  assert.equal(second.changed, false, '바뀐 것이 없으면 DB도 고치지 않음');
});

test('끈 종류, 처음 본 곳, 6시간 넘은 기록은 알리지 않는다', () => {
  assert.equal(server.review(row({ better: false }), weather(seen())).message, null);
  assert.equal(server.review(row({ states: {} }), weather(seen())).message, null);
  assert.equal(server.review(row(), weather(seen({ observedAt: '2026-12-23T09:00:01.000Z' }))).message, null);
});

test('날씨를 못 받으면 알리지 않고 지난 기록을 지킨다', () => {
  const result = server.review(row(), weather(null));
  assert.equal(result.message, null);
  assert.deepEqual(result.states, row().states);
  // 하늘 상태만 못 받으면 '맑아졌다'고 하지 않음
  assert.equal(server.compare(state(), seen({ sky: null })).change, null);
  assert.equal(server.compare(server.compare(undefined, seen({ sky: null, observedAt: T1 })).state, seen({ sky: '1' })).change, null);
});

test('기상청 응답을 읽고, 값이 비면 버린다', () => {
  const base = { base_date: '20261223', base_time: '1300' };
  const items = (PTY, WSD) => [{ category: 'PTY', obsrValue: PTY }, { category: 'WSD', obsrValue: WSD }];
  const sky = [{ category: 'SKY', fcstDate: '20261223', fcstTime: '1500', fcstValue: '4' }, { category: 'SKY', fcstDate: '20261223', fcstTime: '1400', fcstValue: '1' }];
  assert.deepEqual(server.toObservation(items('0', '2.5'), sky, base), { wet: false, wind: 2.5, sky: '1', observedAt: T2 });
  assert.equal(server.toObservation(items('-999', '2.5'), sky, base), null);
  assert.equal(server.toObservation([], sky, base), null);
});

test('발표 시각과 조용한 시간은 한국 시각', () => {
  assert.deepEqual(server.observationBase(new Date('2026-12-23T00:05:00+09:00')), { base_date: '20261222', base_time: '2300' });
  assert.deepEqual(server.forecastBase(new Date('2026-12-23T14:50:00+09:00')), { base_date: '20261223', base_time: '1430' });
  const quiet = (time) => server.isQuiet(new Date(`2026-12-23T${time}:00+09:00`));
  assert.deepEqual(['06:59', '07:00', '21:59', '22:00'].map(quiet), [true, false, false, true]);
});

test('알림 서버가 아닌 주소로는 보내지 않는다 (DB와 같은 목록)', async () => {
  for (const good of ['https://fcm.googleapis.com/fcm/send/a', 'https://web.push.apple.com/a', 'https://updates.push.services.mozilla.com/wpush/v2/a', 'https://wns2-pn1p.notify.windows.com/w/?token=a'])
    assert.ok(server.isPushEndpoint(good), good);
  for (const bad of ['http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.evil.com/a', 'https://evil.com/fcm.googleapis.com/', 'https://localhost/', 'https://a@evil.com/.notify.windows.com/'])
    assert.ok(!server.isPushEndpoint(bad), bad);
  const sql = await readFile(new URL('../supabase/push.sql', import.meta.url), 'utf8');
  const code = await readFile(new URL('../supabase/functions/weather-push/logic.ts', import.meta.url), 'utf8');
  const hosts = /\(fcm[^)]+\)/;
  assert.equal(hosts.exec(sql)[0], hosts.exec(code)[0]);
});

test('찜할 수 있는 모든 곳이 DB가 받는 형식이다', () => {
  const keys = [...REGION_IDS.map((id) => `region:${id}`), ...SPOTS.map(({ id }) => `day:${id}`), ...NIGHT_SPOTS.map(({ id }) => `night:${id}`)];
  const places = pushPlaces(keys, (key) => key);
  assert.equal(places.length, keys.length);
  for (const { key, nx, ny } of places) {
    assert.match(key, /^(region|day|night):[a-z0-9-]{1,60}$/);
    assert.ok(nx >= 44 && nx <= 62 && ny >= 28 && ny <= 42, `${key} ${nx},${ny}`);
  }
});
