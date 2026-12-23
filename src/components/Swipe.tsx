import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';

interface SwipeProps {
  label: string;
  children: ReactNode;
  /** 휴대폰에서 카드 하나의 너비 */
  itemClass: string;
  /** 화면 끝까지 이어 보이게 하는 바깥 여백 (-mx · px · scroll-px) */
  bleed: string;
  /** 넓은 화면(sm 이상)의 격자 */
  gridClass: string;
}

/** 휴대폰: 옆으로 넘기는 카드 줄 (마우스로도 넘길 수 있게 화살표). 넓은 화면: 격자 */
export function Swipe({ label, children, itemClass, bleed, gridClass }: SwipeProps) {
  const { t } = useI18n();
  const listRef = useRef<HTMLUListElement>(null);
  /** 화살표로 가는 중인 카드: 움직이는 동안 또 눌러도 그다음 카드로 */
  const aimRef = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [end, setEnd] = useState(false);
  const items = Children.toArray(children);

  const measure = () => {
    const list = listRef.current;
    const first = list?.children[0] as HTMLElement | undefined;
    const second = list?.children[1] as HTMLElement | undefined;
    if (!list || !first) return;
    const step = second ? second.offsetLeft - first.offsetLeft : 0;
    const last = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
    setEnd(last);
    const next = last && list.scrollLeft > 2 ? list.children.length - 1 : step > 0 ? Math.round(list.scrollLeft / step) : 0;
    if (next === aimRef.current) aimRef.current = null;
    setIndex(next);
  };
  useEffect(measure, [items.length]);

  const move = (by: 1 | -1) => {
    const list = listRef.current;
    const aim = Math.min(Math.max((aimRef.current ?? index) + by, 0), items.length - 1);
    const target = list?.children[aim] as HTMLElement | undefined;
    if (!list || !target) return;
    aimRef.current = aim;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: target.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrow =
    'grid size-11 place-items-center rounded-full bg-white text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-35';
  return (
    <div>
      <ul
        ref={listRef}
        aria-label={label}
        onScroll={measure}
        onPointerDown={() => (aimRef.current = null)}
        className={cn(
          'scrollbar-none relative flex snap-x snap-mandatory gap-3 overflow-x-auto py-1 sm:mx-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0',
          bleed,
          gridClass,
        )}
      >
        {items.map((item, i) => (
          <li key={i} className={cn('shrink-0 snap-start sm:w-auto', itemClass)}>
            {item}
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-3 sm:hidden">
          <button type="button" onClick={() => move(-1)} disabled={index === 0} aria-label={`${label} · ${t.common.prev}`} className={arrow}>
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <span className="min-w-10 text-center text-xs font-bold tabular-nums text-slate-600">
            {index + 1} / {items.length}
          </span>
          <button type="button" onClick={() => move(1)} disabled={end} aria-label={`${label} · ${t.common.next}`} className={arrow}>
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
