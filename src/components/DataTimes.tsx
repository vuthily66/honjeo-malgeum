import { TriangleAlert } from 'lucide-react';
import type { WeatherSnapshot } from '../types/weather';
import { formatObservedAt } from '../lib/format';
import { isStale } from '../lib/recommend';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';

/** 관측 시각과 앱이 받아 온 시각. 오래된 값이면 주황색으로 알립니다 */
export function DataTimes({ snapshot, now, className }: { snapshot: WeatherSnapshot; now: Date; className?: string }) {
  const { t } = useI18n();
  const stale = isStale(snapshot, now);
  return (
    <span
      title={stale ? t.data.staleHint : undefined}
      className={cn(
        'inline-flex flex-wrap items-center gap-x-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums',
        stale ? 'bg-orange-50 text-orange-800 ring-1 ring-orange-200' : 'bg-slate-100 text-slate-600',
        className,
      )}
    >
      {stale && (
        <span className="inline-flex items-center gap-1 font-bold">
          <TriangleAlert aria-hidden className="size-3.5 shrink-0" />
          {t.data.stale}
        </span>
      )}
      {t.data.times({ observed: formatObservedAt(snapshot.observedAt), fetched: formatObservedAt(snapshot.fetchedAt) })}
    </span>
  );
}
