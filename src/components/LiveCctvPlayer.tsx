import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { ExternalLink, VideoOff } from 'lucide-react';
import type { CctvInfo } from '../services/weatherApi';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import type { Messages } from '../i18n/messages';

type PlayerError = Exclude<keyof Messages['player'], 'imageAlt' | 'mixedContent'>;

type MediaKind = 'hls' | 'video' | 'image';

function mediaKindOf(cctv: CctvInfo): MediaKind {
  const url = cctv.url.toLowerCase();
  const format = cctv.format.toLowerCase();
  if (format.includes('hls') || url.includes('.m3u8')) return 'hls';
  if (/\.(jpe?g|png|gif|webp)(\?|$)/.test(url) || /jpe?g|png|image/.test(format)) return 'image';
  if (/\.(mp4|webm)(\?|$)/.test(url) || format.includes('mp4')) return 'video';
  return 'hls';
}

interface LiveCctvPlayerProps {
  cctv: CctvInfo;
  className?: string;
}

/**
 * ITS CCTV 스트림 재생기. HLS(m3u8)는 Safari 기본 재생 또는 hls.js(필요할 때만 불러옴)로,
 * mp4·jpg는 그대로 보여줍니다. 카메라를 바꿀 때는 부모에서 key로 다시 마운트합니다.
 */
export function LiveCctvPlayer({ cctv, className }: LiveCctvPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { t, place } = useI18n();
  const [error, setError] = useState<PlayerError | null>(null);
  const kind = mediaKindOf(cctv);
  const blockedByMixedContent = window.location.protocol === 'https:' && cctv.url.startsWith('http://');

  useEffect(() => {
    if (kind !== 'hls' || blockedByMixedContent) return;
    const video = videoRef.current;
    if (!video) return;
    let hls: Hls | null = null;
    let cancelled = false;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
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
          let recovered = false;
          hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            // 실시간 스트림은 일시적인 끊김이 잦아 한 번은 다시 붙어 봅니다
            if (!recovered && data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR) {
              recovered = true;
              hls?.startLoad();
              return;
            }
            if (!recovered && data.type === HlsPlayer.ErrorTypes.MEDIA_ERROR) {
              recovered = true;
              hls?.recoverMediaError();
              return;
            }
            setError('streamFailed');
          });
          hls.loadSource(cctv.url);
          hls.attachMedia(video);
        })
        .catch(() => setError('playerFailed'));
    }

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [cctv.url, kind, blockedByMixedContent]);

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
  if (error) return <PlayerFallback className={className} message={t.player[error]} url={fallbackUrl} />;

  if (kind === 'image') {
    return (
      <img
        src={cctv.url}
        alt={t.player.imageAlt(place.cctvName(cctv.id.replace(/^jeju:/, ""), cctv.name))}
        className={cn('object-cover', className)}
        onError={() => setError('imageFailed')}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={kind === 'video' ? cctv.url : undefined}
      className={cn('bg-black object-cover', className)}
      muted
      autoPlay
      playsInline
      controls
      onError={kind === 'video' ? () => setError('videoFailed') : undefined}
    />
  );
}

function PlayerFallback({ message, url, className }: { message: string; url: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn('grid place-items-center bg-slate-900 p-6 text-center text-slate-200', className)}>
      <div>
        <VideoOff aria-hidden className="mx-auto size-8 text-slate-400" />
        <p className="mt-3 text-sm font-semibold">{message}</p>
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
