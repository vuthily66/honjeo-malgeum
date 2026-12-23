import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, Globe, MapPin } from 'lucide-react';
import type { LatLng } from '../data/jeju';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useOrigin } from '../hooks/useOrigin';
import { googleRouteUrl } from '../lib/directions';

interface DirectionsMenuProps {
  /** 국내 지도 검색에 쓰는 한국어 이름 (카카오·네이버는 한국어 검색이 정확합니다) */
  name: string;
  position: LatLng;
  className?: string;
  /** 카드 아래 작은 버튼 크기 */
  compact?: boolean;
}

/** ‘다른 지도’ 메뉴: 네이버 지도 · Google 지도 */
export function DirectionsMenu({ name, position, className, compact = false }: DirectionsMenuProps) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { origin } = useOrigin();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // 카카오맵은 카드마다 따로 있는 [🗺️ 카카오맵 길찾기] 버튼(KakaoRoute)으로 엽니다
  const links = [
    {
      label: t.directions.naver,
      href: `https://map.naver.com/p/search/${encodeURIComponent(name)}`,
      icon: MapPin,
    },
    {
      label: t.directions.google,
      href: googleRouteUrl(origin.position, position, lang),
      icon: Globe,
    },
  ];
  // 외국어 화면에서는 Google 지도를 맨 위로
  if (lang !== 'ko') links.unshift(...links.splice(-1));

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'inline-flex w-full items-center justify-center gap-1 rounded-full font-bold text-sky-700 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
          compact ? 'min-h-11 bg-white px-2 py-2 text-xs ring-1 ring-sky-200' : 'border-[1.5px] border-sky-500 bg-white px-3 py-2 text-sm',
        )}
      >
        {t.directions.button}
        <ChevronDown aria-hidden className={cn('size-4 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute bottom-full right-0 z-30 mb-2 w-60 max-w-[80vw] rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200 motion-safe:animate-fade-in"
        >
          {links.map(({ label, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Icon aria-hidden className="size-4 text-sky-600" />
                <span className="flex-1">{label}</span>
                <ExternalLink aria-hidden className="size-3.5 text-slate-400" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
