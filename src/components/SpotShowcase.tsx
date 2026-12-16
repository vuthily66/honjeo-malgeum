import { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotCategory } from '../types/weather';
import { SPOTS, driveMinutes, type Spot } from '../data/jeju';
import { spotPhoto } from '../data/photos';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import { assessVisit } from '../lib/nightLogic';
import { SUITABILITY_EMOJI } from '../lib/styles';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel, suitabilityText } from '../i18n/labels';
import { PhotoImg } from './PhotoImg';
import { WeatherIcon } from './WeatherIcon';

const CATEGORIES: ReadonlyArray<{ id: SpotCategory; emoji: string }> = [
  { id: '해변', emoji: '🏖️' },
  { id: '오름', emoji: '⛰️' },
  { id: '숲길', emoji: '🌲' },
  { id: '실내/전시', emoji: '🏛️' },
];
const SHOW = 10;

interface SpotShowcaseProps {
  currentId: RegionId;
  night: boolean;
  now: Date;
  spotWeather: (spot: Spot) => DerivedWeather;
  /** 카드·‘모두 보기’ → 그 권역 관광지 목록 */
  onShowRegion: (id: RegionId) => void;
  seeAllRegion: RegionId;
}

/** ‘지금 가기 좋은 관광지’: 분류 칩 + 가로로 넘기는 큰 사진 카드 (방문 적합도 → 가까운 순) */
export function SpotShowcase({ currentId, night, now, spotWeather, onShowRegion, seeAllRegion }: SpotShowcaseProps) {
  const { t, place } = useI18n();
  const [category, setCategory] = useState<SpotCategory | 'all'>('all');

  const ranked = SPOTS.map((spot) => {
    const weather = spotWeather(spot);
    return { spot, weather, assessment: assessVisit(spot, weather, now), minutes: driveMinutes(currentId, spot.regionId) };
  }).sort((a, b) => SUITABILITY_RANK[a.assessment.level] - SUITABILITY_RANK[b.assessment.level] || a.minutes - b.minutes);
  const shown = (category === 'all' ? ranked : ranked.filter((item) => item.spot.category === category)).slice(0, SHOW);

  return (
    <section aria-labelledby="showcase-title" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="showcase-title" className="text-lg font-extrabold text-slate-900">
            {t.home.spotsTitle}
          </h2>
          <p className="text-sm text-slate-500">{night ? t.home.spotsHintNight : t.home.spotsHint}</p>
        </div>
        <button
          type="button"
          onClick={() => onShowRegion(seeAllRegion)}
          className="shrink-0 rounded-full px-1 text-sm font-bold text-sky-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.home.seeAll}
        </button>
      </div>

      <div role="group" aria-label={t.home.categoryTitle} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0">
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
                'inline-flex shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                active ? 'border-sky-600 bg-sky-600 text-white' : 'border-sky-300 bg-white text-slate-800 hover:bg-sky-50',
              )}
            >
              {emoji && <span aria-hidden className="text-lg leading-none">{emoji}</span>}
              {id === 'all' ? t.home.allCategories : t.category[id]}
            </button>
          );
        })}
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 scrollbar-none sm:mx-0 sm:px-0">
        {shown.map(({ spot, weather, assessment }) => {
          const name = place.spotName(spot.id);
          return (
            <li key={spot.id} className="w-60 shrink-0 snap-start sm:w-64">
              <button
                type="button"
                onClick={() => onShowRegion(spot.regionId)}
                className="group relative block h-72 w-full overflow-hidden rounded-[1.75rem] text-left shadow-photo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <PhotoImg photo={spotPhoto(spot.id, spot.regionId)} className="absolute inset-0 size-full transition duration-500 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-black/70 via-black/25 to-transparent" />
                <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-xl bg-white/85 text-slate-800 shadow-sm backdrop-blur-sm">
                  <ArrowUpRight aria-hidden className="size-5" />
                </span>
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-1 text-xs font-extrabold text-slate-800 backdrop-blur-sm">
                  <WeatherIcon weather={weather} night={night} className="size-4" />
                  <span className="tabular-nums">{Math.round(weather.temp)}°</span>
                </span>
                <span className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/25 bg-white/15 px-3 py-2.5 text-[#ffffff] backdrop-blur-md">
                  <span className="block truncate text-base font-extrabold">{name}</span>
                  <span className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium opacity-90">
                    <MapPin aria-hidden className="size-3.5 shrink-0" />
                    {place.regionName(spot.regionId)}
                  </span>
                  <span className="mt-1 flex items-center gap-1 truncate text-xs font-bold">
                    <span aria-hidden>{SUITABILITY_EMOJI[assessment.level]}</span>
                    {suitabilityText(assessment, t)} · {conditionLabel(weather, t)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
