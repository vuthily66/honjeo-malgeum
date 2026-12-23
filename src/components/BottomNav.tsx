import { Bot, Cctv, House, Map as MapIcon, MessagesSquare, Ticket, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { DEMO } from '../lib/demo';

/** 모바일 하단 탭 (AI 가이드는 화면이 아니라 채팅 패널을 여는 탭) */
export type AppTab = 'home' | 'map' | 'cctv' | 'tickets' | 'community';
export type NavItem = AppTab | 'ai';

const ALL_ITEMS: ReadonlyArray<{ id: NavItem; icon: LucideIcon }> = [
  { id: 'home', icon: House },
  { id: 'map', icon: MapIcon },
  { id: 'cctv', icon: Cctv },
  { id: 'tickets', icon: Ticket },
  { id: 'community', icon: MessagesSquare },
  { id: 'ai', icon: Bot },
];
// ‘내 티켓’은 데모 기능이라 데모 모드(?demo=1)에서만 보여 줍니다
const ITEMS = ALL_ITEMS.filter(({ id }) => DEMO || id !== 'tickets');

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
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-[1.75rem] bg-white/95 pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] shadow-[0_-8px_28px_-12px_rgb(13_95_216/0.28)] backdrop-blur-md md:hidden"
    >
      <ul className={cn('grid h-(--nav-h)', ITEMS.length === 6 ? 'grid-cols-6' : 'grid-cols-5')}>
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
                  'flex size-full flex-col items-center justify-center gap-0.5 text-2xs font-bold leading-tight transition focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sky-500',
                  active ? 'text-sky-600' : 'text-slate-500 active:text-slate-900',
                )}
              >
                {/* TravelSafe 탭 바: 고른 탭은 파랗게 채운 아이콘 + 작은 점 */}
                <span className="relative grid h-7 w-12 place-items-center">
                  <Icon aria-hidden className={cn('size-6 transition', active && 'fill-sky-100')} strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className={cn('max-w-full truncate max-sm:tracking-tighter max-sm:[&:lang(vi)]:tracking-[-0.08em]', active ? 'font-extrabold' : 'font-semibold')}>{t.nav[id]}</span>
                <span aria-hidden className={cn('size-1 rounded-full transition', active ? 'bg-sky-600' : 'bg-transparent')} />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
