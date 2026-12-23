import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { ExternalLink, LoaderCircle, RefreshCw, VideoOff } from 'lucide-react';
import type { CctvInfo } from '../services/weatherApi';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import type { Messages } from '../i18n/messages';

type PlayerError = Exclude<keyof Messages['player'], 'imageAlt' | 'mixedContent' | 'connecting'>;

/** 영상 서버는 쉬던 카메라의 첫 요청에 10초쯤 뒤 오류를 주고, 다시 부르면 열리는 일이 많아 몇 번 더 붙어 봅니다 */
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1_000;

type MediaKind = 'hls' | 'video' | 'image';

function mediaKindOf(cctv: CctvInfo): MediaKind {
  const url = cctv.url.toLowerCase();
  const format = cctv.format.toLowerCase();
  if (format.includes('hls') || url.includes('.m3u8')) return 'hls';
  if (/\.(jpe?g|png|gif|webp)(\?|$)/.test(url) || /jpe?g|png|image/.test(format)) return 'image';
  if (/\.(mp4|webm)(\?|$)/.test(url) || format.includes('mp4')) return 'video';
  return 'hls';
}

/** live는 영상이 실제로 재생되고 있을 때만. 영상에 촬영 시각이 없어 ‘지연’은 알 수 없습니다 */
export type PlayerState = 'connecting' | 'live' | 'paused' | 'off';

interface LiveCctvPlayerProps {
  cctv: CctvInfo;
  onStateChange?: (state: PlayerState) => void;
  className?: string;
}

/**
 * ITS CCTV 스트림 재생기. HLS(m3u8)는 Safari 기본 재생 또는 hls.js(필요할 때만 불러옴)로,
 * mp4·jpg는 그대로 보여줍니다. 카메라를 바꿀 때는 부모에서 key로 다시 마운트합니다.
 */
export function LiveCctvPlayer({ cctv, onStateChange, className }: LiveCctvPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { t, place } = useI18n();
  const [error, setError] = useState<PlayerError | null>(null);
  const [playing, setPlaying] = useState(false);
  const [stream, setStream] = useState<Exclude<PlayerState, 'off'>>('connecting');
  // ‘다시 시도’를 누르면 올라가 처음부터 다시 연결
  const [attempt, setAttempt] = useState(0);
  const kind = mediaKindOf(cctv);
  const blockedByMixedContent = window.location.protocol === 'https:' && cctv.url.startsWith('http://');

  const state: PlayerState = error || blockedByMixedContent ? 'off' : stream;
  useEffect(() => onStateChange?.(state), [state, onStateChange]);

  useEffect(() => {
    if (kind !== 'hls' || blockedByMixedContent) return;
    const video = videoRef.current;
    if (!video) return;
    let hls: Hls | null = null;
    let cancelled = false;
    let retries = 0;
    let retryTimer: number | undefined;
    const retry = (reconnect: () => void) => {
      if (cancelled) return;
      if (retries >= MAX_RETRIES) {
        setError('streamFailed');
        return;
      }
      retries += 1;
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(reconnect, RETRY_DELAY_MS);
    };
    // 한 번 재생되면 다음 끊김 때 다시 처음부터 셉니다
    const onPlaying = () => {
      retries = 0;
    };
    video.addEventListener('playing', onPlaying);
    let onNativeError: (() => void) | null = null;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari 기본 재생
      onNativeError = () =>
        retry(() => {
          video.src = cctv.url;
          video.load();
          video.play().catch(() => undefined);
        });
      video.addEventListener('error', onNativeError);
      video.src = cctv.url;
    } else {
      import('hls.js')
        .then(({ default: HlsPlayer }) => {
          if (cancelled) return;
          if (!HlsPlayer.isSupported()) {
            setError('noHls');
            return;
          }
          hls = new HlsPlayer({ enableWorker: true, lowLatencyMode: true });
          hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            // 재생목록부터 다시 받습니다 (startLoad만으로는 첫 재생목록 실패가 풀리지 않음)
            if (data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR) retry(() => hls?.loadSource(cctv.url));
            else if (data.type === HlsPlayer.ErrorTypes.MEDIA_ERROR) retry(() => hls?.recoverMediaError());
            else setError('streamFailed');
          });
          hls.loadSource(cctv.url);
          hls.attachMedia(video);
        })
        .catch(() => {
          if (!cancelled) setError('playerFailed');
        });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      video.removeEventListener('playing', onPlaying);
      if (onNativeError) video.removeEventListener('error', onNativeError);
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [cctv.url, kind, blockedByMixedContent, attempt]);

  const fallbackUrl = cctv.pageUrl ?? cctv.url;
  if (blockedByMixedContent) {
    return (
      <PlayerFallback
        className={className}
        message={t.player.mixedContent}
        url={fallbackUrl}
      />
    );
  }
  if (error) {
    const retryNow = () => {
      setError(null);
      setPlaying(false);
      setStream('connecting');
      setAttempt((count) => count + 1);
    };
    return <PlayerFallback className={className} message={t.player[error]} url={fallbackUrl} onRetry={retryNow} />;
  }

  if (kind === 'image') {
    return (
      <img
        src={cctv.url}
        alt={t.player.imageAlt(place.cctvName(cctv.id.replace(/^jeju:/, ""), cctv.name))}
        className={cn('object-cover', className)}
        // 정지 사진은 실시간 영상이 아니므로 LIVE로 표시하지 않음
        onLoad={() => setStream('paused')}
        onError={() => setError('imageFailed')}
      />
    );
  }

  return (
    <div className={cn('relative', className)}>
      <video
        ref={videoRef}
        src={kind === 'video' ? cctv.url : undefined}
        className="size-full bg-black object-cover"
        muted
        autoPlay
        playsInline
        controls={playing}
        // 전체 화면은 날씨 띠까지 함께 커지는 CCTV 창의 버튼으로 엽니다 (지원하지 않는 iPhone은 기본 버튼 그대로)
        controlsList={document.fullscreenEnabled ? 'nofullscreen' : undefined}
        onLoadedMetadata={() => setPlaying(true)}
        onPlaying={() => setStream('live')}
        onWaiting={() => setStream('connecting')}
        onPause={() => setStream('paused')}
        onError={kind === 'video' ? () => setError('videoFailed') : undefined}
      />
      {!playing && (
        <div role="status" className="absolute inset-0 grid place-items-center bg-slate-900 px-4 pb-[4.75rem] pt-9 text-center text-slate-200">
          <div>
            <LoaderCircle aria-hidden className="mx-auto size-5 animate-spin sm:size-7 text-slate-400" />
            <p className="mt-1.5 text-xs font-semibold leading-snug sm:mt-3 sm:text-sm">{t.player.connecting}</p>
          </div>
        </div>
      )}
    </div>
  );
}

interface PlayerFallbackProps {
  message: string;
  url: string;
  className?: string;
  onRetry?: () => void;
}

function PlayerFallback({ message, url, className, onRetry }: PlayerFallbackProps) {
  const { t } = useI18n();
  return (
    <div className={cn('grid place-items-center bg-slate-900 p-6 text-center text-slate-200', className)}>
      <div>
        <VideoOff aria-hidden className="mx-auto size-8 text-slate-400" />
        <p className="mt-3 text-sm font-semibold">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mr-2 mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-slate-200"
          >
            <RefreshCw aria-hidden className="size-3.5" />
            {t.common.retry}
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
        >
          {t.common.openNewWindow}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
