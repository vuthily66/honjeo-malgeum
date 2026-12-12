import { Bot, Cctv, House, Map as MapIcon, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';

/** 모바일 하단 탭 (AI 가이드는 화면이 아니라 채팅 패널을 여는 탭) */
export type AppTab = 'home' | 'map' | 'cctv';
export type NavItem = AppTab | 'ai';

const ITEMS: ReadonlyArray<{ id: NavItem; icon: LucideIcon }> = [
  { id: 'home', icon: House },
  { id: 'map', icon: MapIcon },
  { id: 'cctv', icon: Cctv },
  { id: 'ai', icon: Bot },
];

interface BottomNavProps {
  tab: AppTab;
  chatOpen: boolean;
  onSelect: (item: NavItem) => void;
}

/**
 * 휴대폰 화면 아래에 고정되는 탭 바 — 엄지 하나로 누를 수 있게 탭마다 높이 56px,
 * 아이폰 홈 바·안드로이드 제스처 영역만큼(safe-area-inset-bottom) 아래를 비웁니다.
 */
export function BottomNav({ tab, chatOpen, onSelect }: BottomNavProps) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t.nav.aria}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] shadow-[0_-4px_16px_-8px_rgb(15_23_42/0.12)] backdrop-blur-md md:hidden"
    >
      <ul className="grid h-(--nav-h) grid-cols-4">
        {ITEMS.map(({ id, icon: Icon }) => {
          const active = id === 'ai' ? chatOpen : !chatOpen && tab === id;
          return (
            <li key={id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={id !== 'ai' && active ? 'page' : undefined}
                aria-pressed={id === 'ai' ? chatOpen : undefined}
                className={cn(
                  'flex size-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-bold leading-tight transition focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sky-500',
                  active ? 'text-sky-700' : 'text-slate-500 active:text-slate-900',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-12 place-items-center rounded-full transition',
                    active ? 'bg-sky-100' : 'bg-transparent',
                  )}
                >
                  <Icon aria-hidden className="size-5" strokeWidth={active ? 2.5 : 2} />
                </span>
                <span className="max-w-full truncate">{t.nav[id]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
