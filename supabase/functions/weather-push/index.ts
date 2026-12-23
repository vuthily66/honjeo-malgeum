/**
 * 앱을 닫아도 오는 날씨 변동 알림 — Supabase Edge Function (설정 방법: supabase/PUSH-SETUP.md)
 * supabase/push-schedule.sql 의 예약이 15분마다 부릅니다. 판단 규칙은 logic.ts.
 *
 * 비밀 값: CRON_SECRET · VAPID_PUBLIC_KEY · VAPID_PRIVATE_KEY, (선택) APP_URL
 * 로그와 응답에는 알림 주소나 찜한 곳을 남기지 않고 개수만 남깁니다.
 */
import webpush from 'npm:web-push@3.6.7';
import { forecastBase, isPushEndpoint, isQuiet, observationBase, review, toObservation, type KmaItem, type Observation, type Subscription } from './logic.ts';

const env = (name: string) => (Deno.env.get(name) ?? '').trim();
const APP_URL = (env('APP_URL') || 'https://honjeo-malgeum.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 15_000;
const PAGE = 500;
const KEEP_DAYS = 90;
/** 늦게 도착한 '비가 그쳤어요'는 틀린 말이 되므로, 한 시간 안에 못 전하면 버림 */
const TTL_SECONDS = 3600;

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** 새 비밀 키(sb_secret_…)가 있으면 그것을, 없으면 예전 service_role 키를 씁니다. 둘 다 Supabase가 넣어 주는 값 */
function adminHeaders(): Record<string, string> {
  let key = '';
  try {
    key = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default ?? '';
  } catch {
    // 형식이 다르면 예전 키로
  }
  key ||= env('SUPABASE_SERVICE_ROLE_KEY');
  // 예전 키(JWT)는 Authorization에도 있어야 권한이 생기고, 새 키는 apikey에만 넣어야 함
  return { apikey: key, 'content-type': 'application/json', ...(key.startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}) };
}

async function table(method: 'GET' | 'PATCH' | 'DELETE', query: string, body?: unknown): Promise<Response> {
  const response = await fetch(`${env('SUPABASE_URL')}/rest/v1/push_subscriptions?${query}`, {
    method,
    headers: adminHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`DB ${method} ${response.status}`);
  return response;
}

/** 여러 개를 한꺼번에, 다만 동시에 limit개까지만 */
async function eachLimit<T>(items: readonly T[], limit: number, run: (item: T) => Promise<void>) {
  const queue = items.values();
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (const item of queue) await run(item);
    }),
  );
}

/** 앱의 날씨 중계를 그대로 씀 (기상청 인증키를 Supabase에 따로 넣지 않아도 됨) */
async function kma(operation: string, params: Record<string, string | number>): Promise<{ code: string; items: KmaItem[] }> {
  const query = new URLSearchParams({ pageNo: '1', dataType: 'JSON' });
  for (const [key, value] of Object.entries(params)) query.set(key, String(value));
  const response = await fetch(`${APP_URL}/api/kma/1360000/VilageFcstInfoService_2.0/${operation}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`KMA ${response.status}`);
  const { header, body } = (await response.json()).response;
  const item = body?.items?.item ?? [];
  return { code: header.resultCode, items: Array.isArray(item) ? item : [item] };
}

async function observe(grid: { nx: number; ny: number }, now: Date): Promise<Observation | null> {
  const forecast = kma('getUltraSrtFcst', { ...forecastBase(now), ...grid, numOfRows: 60 }).then(({ items }) => items, () => []);
  // 이번 정시 자료가 아직 없으면(03) 한 시간 전 자료로
  for (const hoursBack of [0, 1]) {
    const base = observationBase(now, hoursBack);
    const { code, items } = await kma('getUltraSrtNcst', { ...base, ...grid, numOfRows: 10 });
    if (code === '00') return toObservation(items, await forecast, base);
    if (code !== '03') return null;
  }
  return null;
}

async function send(row: Subscription, message: { title: string; body: string }): Promise<'sent' | 'gone' | 'failed'> {
  if (!isPushEndpoint(row.endpoint)) return 'gone';
  const { endpoint, headers, body } = webpush.generateRequestDetails(
    { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
    JSON.stringify(message),
    { TTL: TTL_SECONDS, vapidDetails: { subject: APP_URL, publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY') } },
  );
  delete headers['Content-Length']; // fetch가 직접 계산
  const response = await fetch(endpoint, { method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
  await response.body?.cancel();
  if (response.ok) return 'sent';
  // 404·410: 앱을 지웠거나 알림을 끈 기기
  if (response.status === 404 || response.status === 410) return 'gone';
  console.error(`[weather-push] 알림 서버 응답 ${response.status}`);
  return 'failed';
}

async function run(now: Date) {
  await table('DELETE', `updated_at=lt.${new Date(now.getTime() - KEEP_DAYS * 86_400_000).toISOString()}`);

  const rows: Subscription[] = [];
  for (let last = ''; ; ) {
    const page: Subscription[] = await (
      await table('GET', `select=id,endpoint,p256dh,auth,lang,better,worse,places,states&order=id&limit=${PAGE}${last && `&id=gt.${last}`}`)
    ).json();
    rows.push(...page);
    if (page.length < PAGE) break;
    last = page[page.length - 1].id;
  }

  const grids = new Map(rows.flatMap((row) => row.places.map(({ nx, ny }) => [`${nx},${ny}`, { nx, ny }] as const)));
  const weather = new Map<string, Observation | null>();
  await eachLimit([...grids], 5, async ([key, grid]) => {
    weather.set(
      key,
      await observe(grid, now).catch((error: unknown) => {
        console.error(`[weather-push] 날씨 확인 실패: ${error instanceof Error ? error.message : 'error'}`);
        return null;
      }),
    );
  });

  const count = { devices: rows.length, grids: grids.size, noWeather: [...weather.values()].filter((value) => !value).length, sent: 0, gone: 0, failed: 0 };
  await eachLimit(rows, 10, async (row) => {
    try {
      const { states, changed, message } = review(row, weather);
      // 먼저 기록하고 보냄: 중간에 멈춰도 같은 알림이 두 번 가지 않게
      if (changed) await table('PATCH', `id=eq.${row.id}`, { states });
      if (!message) return;
      const result = await send(row, message);
      count[result]++;
      if (result === 'gone') await table('DELETE', `id=eq.${row.id}`);
    } catch (error) {
      count.failed++;
      console.error(`[weather-push] 한 기기 처리 실패: ${error instanceof Error ? error.name : 'error'}`);
    }
  });
  return count;
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return json(405, { error: 'METHOD_NOT_ALLOWED' });
  const missing = ['CRON_SECRET', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'].filter((name) => !env(name));
  if (missing.length > 0) return json(503, { error: 'NOT_CONFIGURED', missing });
  if (request.headers.get('x-cron-secret') !== env('CRON_SECRET')) return json(401, { error: 'UNAUTHORIZED' });
  const now = new Date();
  if (isQuiet(now)) return json(200, { quiet: true });
  try {
    const count = await run(now);
    console.log(`[weather-push] ${JSON.stringify(count)}`);
    return json(200, count);
  } catch (error) {
    console.error(`[weather-push] ${error instanceof Error ? error.message : 'error'}`);
    return json(500, { error: 'FAILED' });
  }
});
