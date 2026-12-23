import { Cctv } from 'lucide-react';
import type { RegionId } from '../types/weather';
import { REGIONS, spotsOf, type Spot } from '../data/jeju';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { KakaoLink } from './KakaoRoute';

interface SpotPlainListProps {
  regionId: RegionId;
  onSelectRegion: (id: RegionId) => void;
  onOpenCctv: (spot: Spot) => void;
}

/** 날씨를 받지 못했을 때의 권역 관광지 목록: 날씨와 방문 적합도 없이 이름·소개·길찾기·CCTV만 */
export function SpotPlainList({ regionId, onSelectRegion, onOpenCctv }: SpotPlainListProps) {
  const { t, place } = useI18n();
  return (
    <section aria-labelledby="plain-title" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-soft sm:p-6">
      <div role="group" aria-label={t.detail.regionGroup} className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {REGIONS.map(({ id }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === regionId}
            onClick={() => onSelectRegion(id)}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
              id === regionId ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            )}
          >
            {place.regionName(id)}
          </button>
        ))}
      </div>
      <h2 id="plain-title" className="mt-4 text-xl font-extrabold text-slate-900">
        {place.regionName(regionId)}
      </h2>
      <p className="mt-0.5 text-sm text-slate-600">{t.data.spotsOnly}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {spotsOf(regionId).map((spot) => (
          <li key={spot.id} className="flex flex-col rounded-2xl p-4 ring-1 ring-slate-200">
            <p className="text-xs font-bold text-slate-500">{t.category[spot.category]}</p>
            <h3 className="font-extrabold text-slate-900">{place.spotName(spot.id)}</h3>
            <p className="mt-1 flex-1 text-sm text-slate-600">{place.spot(spot.id).description}</p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onOpenCctv(spot)}
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-white px-2 py-2 text-center text-xs font-bold leading-tight text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Cctv aria-hidden className="size-3.5 shrink-0 text-rose-500" />
                CCTV
              </button>
              <KakaoLink name={spot.name} position={spot.position} compact />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
