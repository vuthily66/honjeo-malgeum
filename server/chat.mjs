/**
 * AI 도우미: POST /api/chat → Google Gemini (무료 등급). 인증키 GEMINI_API_KEY 는 서버에만 둡니다.
 * 대화는 저장하지 않고, 로그에도 남기지 않습니다.
 */
// 빠른 모델 먼저, 실패하면 다음 모델
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
const LANGUAGES = { ko: 'Korean', en: 'English', vi: 'Vietnamese', zh: 'Simplified Chinese', ja: 'Japanese', ru: 'Russian' };
/** Gemini 약관: 유럽경제지역·스위스·영국 이용자에게는 유료 서비스만 쓸 수 있음 */
const PAID_ONLY = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB'.split(' '));
const MAX_TEXT = 500;
const MAX_CONTEXT = 1500;
const MAX_MESSAGES = 8;
/** 같은 접속 주소는 1분에 10번까지 (함수 하나의 기억이라 대략적인 제한) */
const PER_MINUTE = 10;
const hits = new Map();

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function tooMany(ip, now) {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((at) => now - at < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > PER_MINUTE;
}

const system = (lang, context) => `You are the assistant inside "Honjeo Malgeum", a Jeju Island travel weather app. Answer any question the user asks, not only about weather.
Reply in ${LANGUAGES[lang]} unless the user writes in another language. Keep it short (under 120 words), plain text, no markdown.
Be accurate. If you are not sure, or the answer depends on current information you do not have (prices, opening hours, events, news), say so and tell the user where to check. Never invent places, prices, phone numbers or links.
For Jeju weather use only the live readings below.
Live readings:
${context || '(not available right now)'}`;

/**
 * @param {Request} request
 * @param {Record<string, string | undefined>} env
 */
export async function handleChat(request, env, now = Date.now()) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json(403, { error: 'ORIGIN' });
  if (PAID_ONLY.has(request.headers.get('x-vercel-ip-country') ?? '')) return json(403, { error: 'REGION' });
  const key = (env.GEMINI_API_KEY ?? '').trim();
  if (!key) return json(503, { error: 'NO_KEY' });
  if (tooMany(request.headers.get('x-real-ip') ?? 'unknown', now)) return json(429, { error: 'LIMIT' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'BAD_REQUEST' });
  }
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  const last = messages.at(-1);
  if (!last || last.role !== 'user' || typeof last.text !== 'string' || !last.text.trim() || !Object.hasOwn(LANGUAGES, body.lang)) {
    return json(400, { error: 'BAD_REQUEST' });
  }
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system(body.lang, String(body.context ?? '').slice(0, MAX_CONTEXT)) }] },
    contents: messages.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: String(m.text).slice(0, MAX_TEXT) }] })),
  });

  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL] : MODELS;
  let status = 502;
  for (const model of models) {
    try {
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: payload,
        signal: AbortSignal.timeout(12_000),
      });
      if (!upstream.ok) {
        console.error(`[chat] ${model} ${upstream.status}`);
        status = upstream.status === 429 ? 429 : 502;
        continue;
      }
      const answer = (await upstream.json()).candidates?.[0]?.content?.parts
        ?.filter((part) => !part.thought)
        .map((part) => part.text ?? '')
        .join('')
        .trim();
      if (answer) return json(200, { text: answer });
    } catch (error) {
      console.error(`[chat] ${model} ${error instanceof Error ? error.name : 'error'}`);
    }
  }
  return json(status, { error: status === 429 ? 'LIMIT' : 'UPSTREAM' });
}
