import { Heart } from 'lucide-react';
import { MAX_FAVORITES, toggleFavorite, useAlertSettings, useFavorites, type FavoriteKey } from '../lib/favorites';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useBooking } from '../hooks/useBooking';

/** 찜(하트) 버튼 — 지역·관광지 카드와 검색 결과가 함께 씀 */
export function FavoriteButton({ id, name, className }: { id: FavoriteKey; name: string; className?: string }) {
  const { t } = useI18n();
  const notify = useBooking()?.notify;
  const { on } = useAlertSettings();
  const saved = useFavorites().includes(id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t.fav.remove(name) : t.fav.add(name)}
      onClick={() => {
        const result = toggleFavorite(id);
        if (result === 'added') notify?.(`❤️ ${on ? t.fav.added : t.fav.addedHint}`);
        if (result === 'full') notify?.(t.fav.full(MAX_FAVORITES));
      }}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full bg-white/95 text-slate-500 shadow-sm ring-1 ring-slate-200 transition hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
        className,
      )}
    >
      <Heart aria-hidden className={cn('size-5', saved && 'fill-rose-500 text-rose-500')} />
    </button>
  );
}
