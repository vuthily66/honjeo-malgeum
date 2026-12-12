import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { LatLng } from '../data/jeju';
import { cn } from '../lib/cn';

interface DirectionsMenuProps {
  name: string;
  position: LatLng;
  className?: string;
}

/** 카카오맵 길찾기 · 네이버 지도 검색으로 연결하는 작은 메뉴 */
export function DirectionsMenu({ name, position, className }: DirectionsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [lat, lng] = position;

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

  const links = [
    {
      label: '카카오맵 길찾기',
      href: `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`,
      icon: Navigation,
    },
    {
      label: '네이버 지도에서 보기',
      href: `https://map.naver.com/p/search/${encodeURIComponent(name)}`,
      icon: MapPin,
    },
  ];

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-800 ring-1 ring-slate-300 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        🗺️ 길찾기
        <ChevronDown aria-hidden className={cn('size-4 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute bottom-full right-0 z-30 mb-2 w-52 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200 motion-safe:animate-fade-in"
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
