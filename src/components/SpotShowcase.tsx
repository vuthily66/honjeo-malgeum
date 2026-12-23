import { PlaceName } from './PlaceName';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotAssessment, SpotCategory } from '../types/weather';
import { SPOTS, driveMinutes, type Spot } from '../data/jeju';
import { spotPhoto } from '../data/photos';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import { assessVisit } from '../lib/nightLogic';
import { mixKinds, spotKind } from '../lib/variety';
import { SUITABILITY_EMOJI } from '../lib/styles';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel, suitabilityText } from '../i18n/labels';
import { dayTarget } from '../lib/booking';
import { useBooking } from '../hooks/useBooking';
import { FavoriteButton } from './FavoriteButton';
import { PhotoImg } from './PhotoImg';
import { Swipe } from './Swipe';
import { WeatherIcon } from './WeatherIcon';

const CATEGORIES: ReadonlyArray<{ id: SpotCategory; emoji: string }> = [
  { id: '해변', emoji: '🏖️' },
  { id: '오름', emoji: '⛰️' },
  { id: '숲길', emoji: '🌲' },
  { id: '실내/전시', emoji: '🏛️' },
];
const TOP = 3;
const EXPANDED = 12;
/** ‘더 보기’에서 한 권역만 늘어서지 않게 */
const PER_REGION = 4;

interface SpotShowcaseProps {
  currentId: RegionId;
  night: boolean;
  now: Date;
  spotWeather: (spot: Spot) => DerivedWeather;
  /** 관광지를 누르면 그 권역 관광지 목록 */
  onShowRegion: (id: RegionId) => void;
}

/** ‘지금 가기 좋은 관광지’ 3곳 (방문 적합도 → 가까운 순). ‘더 보기’를 누르면 분류 칩과 나머지를 펼칩니다 */
export function SpotShowcase({ currentId, night, now, spotWeather, onShowRegion }: SpotShowcaseProps) {
  const { t, place } = useI18n();
  const booking = useBooking();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<SpotCategory | 'all'>('all');

  const rankOf = (item: { assessment: SpotAssessment }) => SUITABILITY_RANK[item.assessment.level];
  const sorted = SPOTS.map((spot) => {
    const weather = spotWeather(spot);
    return { spot, weather, assessment: assessVisit(spot, weather, now), minutes: driveMinutes(currentId, spot.regionId) };
  }).sort((a, b) => rankOf(a) - rankOf(b) || a.minutes - b.minutes);
  // 적합도·가까운 순은 그대로, 같은 권역 안에서만 분류를 번갈아 보여 줌
  const ranked = mixKinds(
    sorted.filter((item) => category === 'all' || item.spot.category === category),
    (item) => rankOf(item) * 1000 + item.minutes,
    (item) => spotKind(item.spot),
  );
  const used = new Map<RegionId, number>();
  const shown = ranked
    .filter(({ spot: { regionId } }) => {
      used.set(regionId, (used.get(regionId) ?? 0) + 1);
      return used.get(regionId)! <= PER_REGION;
    })
    .slice(0, open ? EXPANDED : TOP);

  return (
    <section aria-labelledby="showcase-title">
      <h2 id="showcase-title" className="text-lg font-extrabold text-slate-900">
        {t.home.spotsTitle}
      </h2>
      <p className="text-xs text-slate-500">{night ? t.home.spotsHintNight : t.home.spotsHint}</p>

      {open && (
        <div role="group" aria-label={t.home.categoryTitle} className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0">
          {(['all', ...CATEGORIES.map((c) => c.id)] as const).map((id) => {
            const active = id === category;
            const emoji = CATEGORIES.find((c) => c.id === id)?.emoji;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'border-sky-600 bg-sky-600 text-white' : 'border-sky-300 bg-white text-slate-800 hover:bg-sky-50',
                )}
              >
                {emoji && <span aria-hidden>{emoji}</span>}
                {id === 'all' ? t.home.allCategories : t.category[id]}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-2">
        <Swipe key={`${open}-${category}`} label={t.home.spotsTitle} itemClass="w-44" bleed="-mx-4 px-4 scroll-px-4" gridClass="sm:grid-cols-3">
          {shown.map(({ spot, weather, assessment, minutes }) => {
            // 지금은 좋아도 도착할 때 나쁘면 미리 알림 (자세한 내용은 관광지 카드에서)
            const outlook = booking?.outlookOf(dayTarget(spot, weather));
            return (
              <div key={spot.id} className="relative h-full">
              <button
                type="button"
                onClick={() => onShowRegion(spot.regionId)}
                className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-soft ring-1 ring-slate-100 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
              >
                <span className="relative block h-24 w-full shrink-0">
                  <PhotoImg photo={spotPhoto(spot.id, spot.regionId)} className="absolute inset-0 size-full" />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-extrabold text-slate-900">
                    <WeatherIcon weather={weather} night={night} className="size-4" />
                    <span className="sr-only">{conditionLabel(weather, t)} </span>
                    {Math.round(weather.temp)}°
                  </span>
                </span>
                <span className="block p-3">
                  <span className="block text-sm font-extrabold leading-snug text-slate-900">
                    <PlaceName name={place.spot(spot.id).name} korean={place.korean.spot(spot.id)} />
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">
                    {spot.regionId === currentId ? t.rec.here : t.common.byCar(minutes)}
                  </span>
                  <span className="mt-1 block text-xs font-bold leading-snug text-slate-800">
                    <span aria-hidden>{SUITABILITY_EMOJI[assessment.level]}</span> {suitabilityText(assessment, t)}
                  </span>
                  {outlook?.bad && outlook.minutes > 0 && (
                    <span className="mt-0.5 block text-xs font-bold leading-snug text-orange-800">⚠️ {t.rec.tags.badAtArrival}</span>
                  )}
                </span>
              </button>
              <FavoriteButton id={`day:${spot.id}`} name={place.spotName(spot.id)} className="absolute right-1.5 top-1.5 size-10" />
              </div>
            );
          })}
        </Swipe>
      </div>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setCategory('all');
        }}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-300 bg-white px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:mx-auto sm:w-auto sm:px-8"
      >
        {open ? t.home.showLess : t.home.showMore}
        <ChevronDown aria-hidden className={cn('size-4 transition', open && 'rotate-180')} />
      </button>
    </section>
  );
}
