import { useEffect, useRef, useState } from 'react';
import { Cctv, LoaderCircle, VideoOff } from 'lucide-react';
import { cachedPreview, requestPreview, savesData, type PreviewResult } from '../lib/cctvPreview';
import { formatKstClock } from '../lib/format';
import { useI18n } from '../i18n/context';

/** 목록의 미리보기 한 칸. 화면에 보일 때만 실제 영상에서 한 장면을 받고, 받은 시각을 함께 적습니다 */
export function CctvPreview({ url }: { url: string }) {
  const { t } = useI18n();
  const boxRef = useRef<HTMLSpanElement>(null);
  const [result, setResult] = useState<PreviewResult | null>(() => cachedPreview(url));
  const [off] = useState(savesData);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || off) return;
    let cancel: (() => void) | null = null;
    const observer = new IntersectionObserver(([entry]) => {
      cancel?.();
      cancel = null;
      if (!entry.isIntersecting) return;
      const cached = cachedPreview(url);
      if (cached) setResult(cached);
      else cancel = requestPreview(url, setResult);
    });
    observer.observe(box);
    return () => {
      observer.disconnect();
      cancel?.();
    };
  }, [url, off]);

  const label = off
    ? null
    : !result
      ? t.cctv.state.connecting
      : result.status === 'ready'
        ? t.cctvTab.capturedAt(formatKstClock(new Date(result.at)))
        : t.cctv.state.off;
  const Icon = off ? Cctv : !result ? LoaderCircle : VideoOff;

  return (
    <span ref={boxRef} className="relative block aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-[#0f172a] text-[#cbd5e1]">
      {result?.status === 'ready' && !off ? (
        <img src={result.image} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <Icon aria-hidden className={`absolute left-1/2 top-[38%] size-5 -translate-1/2 ${!off && !result ? 'motion-safe:animate-spin' : ''}`} />
      )}
      {label && (
        <span className="absolute inset-x-0 bottom-0 bg-[#0f172a]/75 px-1 py-0.5 text-center text-xs font-semibold leading-tight text-[#ffffff]">{label}</span>
      )}
    </span>
  );
}
