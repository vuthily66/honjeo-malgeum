import type Hls from 'hls.js';

/**
 * CCTV 목록의 미리보기: 실제 영상의 한 장면을 잠깐 받아 그림으로 남깁니다.
 *  - 화면에 보이는 카메라만, 한 번에 2곳씩, 한 곳에 1초짜리 영상 조각 몇 개(수백 KB)만 받습니다
 *  - 5분 동안 다시 받지 않고, 받은 시각을 함께 돌려줘 ‘실시간’으로 보이지 않게 합니다
 */

export type PreviewResult = { status: 'ready'; image: string; at: number } | { status: 'failed'; at: number };

const TTL_MS = 5 * 60_000;
const FAILED_TTL_MS = 60_000;
const TIMEOUT_MS = 25_000;
/** 쉬던 카메라는 첫 요청이 실패하는 일이 많아 다시 붙어 봅니다 */
const RETRIES = 2;
const RETRY_DELAY_MS = 1_000;
const CONCURRENCY = 2;
const WIDTH = 240;

const cache = new Map<string, PreviewResult>();

export function cachedPreview(url: string): PreviewResult | null {
  const hit = cache.get(url);
  if (!hit) return null;
  return Date.now() - hit.at < (hit.status === 'ready' ? TTL_MS : FAILED_TTL_MS) ? hit : null;
}

/** 데이터 절약 모드를 켠 사람에게는 미리보기를 받지 않습니다 */
export const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

interface Job {
  url: string;
  done: (result: PreviewResult) => void;
  controller: AbortController;
}
const queue: Job[] = [];
let active = 0;

/** 미리보기를 차례대로 받습니다. 돌려준 함수를 부르면 취소합니다 (목록에서 벗어났을 때) */
export function requestPreview(url: string, done: (result: PreviewResult) => void): () => void {
  const job: Job = { url, done, controller: new AbortController() };
  queue.push(job);
  pump();
  return () => {
    job.controller.abort();
    const index = queue.indexOf(job);
    if (index >= 0) queue.splice(index, 1);
  };
}

function pump() {
  while (active < CONCURRENCY && queue.length > 0) {
    const job = queue.shift()!;
    active += 1;
    capture(job.url, job.controller.signal)
      .then((image): PreviewResult => ({ status: 'ready', image, at: Date.now() }))
      .catch((): PreviewResult => ({ status: 'failed', at: Date.now() }))
      .then((result) => {
        if (job.controller.signal.aborted) return;
        cache.set(job.url, result);
        job.done(result);
      })
      .finally(() => {
        active -= 1;
        pump();
      });
  }
}

async function capture(url: string, signal: AbortSignal): Promise<string> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  let hls: Hls | null = null;
  let retryTimer: number | undefined;
  let timeout: number | undefined;
  try {
    const { default: HlsPlayer } = await import('hls.js');
    signal.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      let retries = 0;
      const retry = (reconnect: () => void) => {
        if (retries >= RETRIES) return reject(new Error('stream'));
        retries += 1;
        window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(reconnect, RETRY_DELAY_MS);
      };
      signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      timeout = window.setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
      video.addEventListener('loadeddata', () => resolve(), { once: true });
      if (HlsPlayer.isSupported()) {
        hls = new HlsPlayer({ maxBufferLength: 1, maxMaxBufferLength: 1 });
        hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
          if (data.fatal) retry(() => hls?.loadSource(url));
        });
        hls.loadSource(url);
        hls.attachMedia(video);
      } else {
        video.addEventListener('error', () =>
          retry(() => {
            video.src = url;
            video.load();
          }),
        );
        video.src = url;
        // iOS는 재생을 시작해야 첫 장면을 받습니다
        video.play().catch(() => undefined);
      }
    });
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = Math.round((WIDTH * video.videoHeight) / (video.videoWidth || 1)) || 135;
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.7);
  } finally {
    window.clearTimeout(timeout);
    window.clearTimeout(retryTimer);
    (hls as Hls | null)?.destroy();
    video.removeAttribute('src');
    video.load();
  }
}
