import { withBase } from '../lib/basePath';

export interface ChatTurn {
  role: 'user' | 'bot';
  text: string;
}

/** 답을 못 받는 까닭: 한도 초과 · 이 지역에서는 못 씀 · 그 밖(키 없음·오류) */
export type AiFailure = 'limit' | 'region' | 'off';

export async function askAi(lang: string, context: string, messages: readonly ChatTurn[]): Promise<{ text: string } | { failure: AiFailure }> {
  try {
    const response = await fetch(withBase('api/chat'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lang, context, messages }),
      signal: AbortSignal.timeout(30_000),
    });
    const body = (await response.json()) as { text?: string };
    if (response.ok && body.text) return { text: body.text };
    return { failure: response.status === 429 ? 'limit' : response.status === 403 ? 'region' : 'off' };
  } catch {
    return { failure: 'off' };
  }
}
