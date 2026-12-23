import { OriginBar } from './OriginBar';
import { RegionLabel } from './PlaceName';
import type { RegionId } from '../types/weather';
import { REGIONS, spotsOf, type Spot } from '../data/jeju';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { spotPhoto } from '../data/photos';
import { CATEGORY_STYLES } from '../lib/styles';
import { DirectionsMenu } from './DirectionsMenu';
import { KakaoLink } from './KakaoRoute';
import { CardButtonRow, CctvButton } from './SpotActions';
import { SpotCardFrame } from './SpotCardFrame';
import { Swipe } from './Swipe';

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
            <RegionLabel id={id} className="text-2xs opacity-90 text-inherit!" />
          </button>
        ))}
      </div>
      <h2 id="plain-title" className="mt-4 text-xl font-extrabold text-slate-900">
        {place.regionName(regionId)}
      </h2>
      <p className="mt-0.5 text-sm text-slate-600">{t.data.spotsOnly}</p>
      <OriginBar className="mt-3" />
      <div className="mt-3">
      <Swipe key={regionId} label={place.regionName(regionId)} itemClass="w-[88%]" bleed="-mx-4 px-4 scroll-px-4" gridClass="sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {spotsOf(regionId).map((spot) => {
          const text = place.spot(spot.id);
          const category = CATEGORY_STYLES[spot.category];
          return (
              <SpotCardFrame
                key={spot.id}
                photo={spotPhoto(spot.id, spot.regionId)}
                category={{ icon: category.icon, label: t.category[spot.category], chip: category.chip }}
                favorite={`day:${spot.id}`}
                name={text.name}
                korean={place.korean.spot(spot.id)}
                description={text.description}
                actions={
                  <CardButtonRow>
                    <CctvButton onClick={() => onOpenCctv(spot)} />
                    <KakaoLink name={spot.name} position={spot.position} compact />
                    <DirectionsMenu name={spot.name} position={spot.position} compact />
                  </CardButtonRow>
                }
              />
          );
        })}
      </Swipe>
      </div>
    </section>
  );
}
