import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { ExternalLink, VideoOff } from 'lucide-react';
import type { CctvInfo } from '../services/weatherApi';
import { cn } from '../lib/cn';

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
  const [error, setError] = useState<string | null>(null);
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
            setError('이 브라우저는 HLS 실시간 스트리밍을 지원하지 않아요');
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
            setError('CCTV 스트림을 불러오지 못했어요 (송출 중단 또는 외부 접근 제한)');
          });
          hls.loadSource(cctv.url);
          hls.attachMedia(video);
        })
        .catch(() => setError('영상 플레이어를 불러오지 못했어요'));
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
        message="이 CCTV는 http 주소라 보안(https) 페이지 안에서는 바로 재생할 수 없어요"
        url={fallbackUrl}
      />
    );
  }
  if (error) return <PlayerFallback className={className} message={error} url={fallbackUrl} />;

  if (kind === 'image') {
    return (
      <img
        src={cctv.url}
        alt={`${cctv.name} CCTV 화면`}
        className={cn('object-cover', className)}
        onError={() => setError('CCTV 이미지를 불러오지 못했어요')}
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
      onError={kind === 'video' ? () => setError('CCTV 영상을 불러오지 못했어요') : undefined}
    />
  );
}

function PlayerFallback({ message, url, className }: { message: string; url: string; className?: string }) {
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
          새 창에서 열기
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
