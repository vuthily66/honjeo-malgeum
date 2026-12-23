import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleChat } from '../server/chat.mjs';

const request = (body, headers = {}) =>
  new Request('https://app.example/api/chat', { method: 'POST', headers: { 'x-real-ip': String(Math.random()), ...headers }, body: JSON.stringify(body) });
const ask = { lang: 'ko', context: '제주시 11도', messages: [{ role: 'user', text: '제주 음식 추천해 줘' }] };
const env = { GEMINI_API_KEY: 'test-key' };
const code = async (req, e = env) => (await handleChat(req, e)).status;

test('키가 없거나, 유럽 접속이거나, 다른 사이트이거나, 질문이 없으면 보내지 않는다', async () => {
  assert.equal(await code(request(ask), {}), 503);
  assert.equal(await code(request(ask, { 'x-vercel-ip-country': 'DE' })), 403);
  assert.equal(await code(request(ask, { origin: 'https://other.example' })), 403);
  assert.equal(await code(request({ lang: 'ko', messages: [] })), 400);
});

test('질문을 Gemini에 보내고 답만 돌려준다. 키는 주소가 아니라 머리글에', async (t) => {
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    sent = { url, init };
    return Response.json({ candidates: [{ content: { parts: [{ text: '흑돼지를 드셔 보세요.' }] } }] });
  });
  const response = await handleChat(request(ask), env);
  assert.deepEqual(await response.json(), { text: '흑돼지를 드셔 보세요.' });
  assert.ok(!sent.url.includes('test-key'));
  assert.equal(sent.init.headers['x-goog-api-key'], 'test-key');
  assert.ok(JSON.parse(sent.init.body).systemInstruction.parts[0].text.includes('제주시 11도'));
});

test('한도를 넘으면 429', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 429 }));
  assert.equal(await code(request(ask)), 429);
  const same = { 'x-real-ip': '1.2.3.4' };
  for (let i = 0; i < 10; i++) await handleChat(request(ask, same), env);
  assert.equal(await code(request(ask, same)), 429);
});
