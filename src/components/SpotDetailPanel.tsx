import { OriginBar } from './OriginBar';
import { RegionLabel } from './PlaceName';
import { useEffect, useRef, useState } from 'react';
import { ArrowDownWideNarrow, ArrowRight, Car, ChevronDown, Umbrella, Cctv } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotAssessment, SpotCategory, WeatherSnapshot } from '../types/weather';
import { REGIONS, driveMinutes, spotsOf, type Spot } from '../data/jeju';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import type { Recommendation } from '../lib/recommend';
import { assessVisit } from '../lib/nightLogic';
import { mixKinds, spotKind } from '../lib/variety';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { arrivalClock, kstMonth, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { ArrivalLine } from './ArrivalInfo';
import { SpotCard } from './SpotCard';
import { Swipe } from './Swipe';
import { WeatherIcon } from './WeatherIcon';

type Filter = 'all' | SpotCategory;
const CATEGORIES: readonly SpotCategory[] = ['해변', '오름', '숲길', '실내/전시'];
/** 처음에 보여 주는 카드 수 (나머지는 ‘더 보기’) */
const FIRST = 6;
const FILTERS: readonly Filter[] = ['all', ...CATEGORIES];

interface SpotEntry {
  spot: Spot;
  weather: DerivedWeather;
  assessment: SpotAssessment;
}

interface SpotDetailPanelProps {
  snapshot: WeatherSnapshot;
  regionId: RegionId;
  currentId: RegionId;
  plan: Recommendation;
  spots: Record<string, DerivedWeather> | null;
  loading: boolean;
  now: Date;
  night: boolean;
  onSelectRegion: (id: RegionId) => void;
  onOpenCctv: (spot: Spot, weather: DerivedWeather) => void;
  onOpenRegionCctv: (id: RegionId) => void;
}

export function SpotDetailPanel({
  snapshot,
  regionId,
  currentId,
  plan,
  spots,
  loading,
  now,
  night,
  onSelectRegion,
  onOpenCctv,
  onOpenRegionCctv,
}: SpotDetailPanelProps) {
  const { t, place } = useI18n();
  const [filter, setFilter] = useState<Filter>('all');
  const [sortBySuitability, setSortBySuitability] = useState(true);
  /** ‘더 보기’를 누른 권역 (권역을 바꾸면 다시 접힘) */
  const [expandedId, setExpandedId] = useState<RegionId | null>(null);

  // 지역을 새로 고르면 늘 ‘가기 좋은 순’부터
  useEffect(() => setSortBySuitability(true), [regionId]);

  // 다른 화면에서 고른 지역도 위쪽 지역 탭에서 바로 보이게 (숨은 탭에서는 너비가 0이라, 보이게 될 때도 맞춤)
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = tabsRef.current;
    if (!list) return;
    const reveal = () => {
      const active = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (active) list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [regionId]);

  const region = place.region(regionId);
  const month = kstMonth(now);
  const regionSpots = spotsOf(regionId);
  const minutes = driveMinutes(currentId, regionId);

  const entries: SpotEntry[] = [];
  if (spots) {
    for (const spot of regionSpots) {
      const weather = spots[spot.id];
      if (weather) entries.push({ spot, weather, assessment: assessVisit(spot, weather, now) });
    }
  }
  const rankOf = (entry: SpotEntry) => (sortBySuitability ? SUITABILITY_RANK[entry.assessment.level] : 0);
  const matching = entries.filter((entry) => filter === 'all' || entry.spot.category === filter).sort((a, b) => rankOf(a) - rankOf(b));
  // 같은 적합도 안에서는 해변 · 오름 · 숲길 · 실내를 번갈아
  const all = mixKinds(matching, rankOf, (entry) => spotKind(entry.spot));
  const expanded = expandedId === regionId;
  const visible = expanded ? all : all.slice(0, FIRST);
  const showSkeleton = loading || !spots;

  return (
    <section aria-labelledby="detail-title" className="rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="border-b border-slate-100 p-4 sm:p-6">
        <div ref={tabsRef} role="group" aria-label={t.detail.regionGroup} className="scrollbar-none relative -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {REGIONS.map((item) => {
            const active = item.id === regionId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectRegion(item.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                <span aria-hidden className={cn('size-2 rounded-full', TONE_STYLES[snapshot.regions[item.id].tone].dot)} />
                <span className="text-left">
                  <RegionLabel id={item.id} className="text-2xs text-inherit! opacity-80" />
                </span>
              </button>
            );
          })}
        </div>

        <h2 id="detail-title" className="mt-4 text-xl font-extrabold text-slate-900">
          {region.name} <span className="text-sm font-semibold text-slate-500">{region.direction}</span>
          {place.korean.region(regionId) && <span lang="ko" className="block text-sm font-medium text-slate-500">{place.korean.region(regionId)}</span>}
        </h2>
        <RegionStatus
          regionId={regionId}
          currentId={currentId}
          plan={plan}
          snapshot={snapshot}
          minutes={minutes}
          now={now}
          night={night}
          onSelectRegion={onSelectRegion}
          onOpenCctv={onOpenRegionCctv}
        />
      </div>

      <div className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div role="group" aria-label={t.detail.categoryGroup} className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
            {FILTERS.map((item) => {
              const count =
                item === 'all' ? regionSpots.length : regionSpots.filter((spot) => spot.category === item).length;
              const Icon = item === 'all' ? null : CATEGORY_STYLES[item].icon;
              const active = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  disabled={count === 0}
                  onClick={() => setFilter(item)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-40',
                    active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  {Icon && <Icon aria-hidden className="size-3.5" />}
                  {t.category[item]}
                  <span className={cn('tabular-nums', active ? 'text-sky-100' : 'text-slate-500')}>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!showSkeleton && <SuitabilityCounts entries={entries} />}
            <button
              type="button"
              aria-pressed={sortBySuitability}
              onClick={() => setSortBySuitability((value) => !value)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                sortBySuitability
                  ? 'bg-slate-900 text-white ring-slate-900'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
              )}
            >
              <ArrowDownWideNarrow aria-hidden className="size-3.5 shrink-0" />
              {t.detail.sortSuitability}
            </button>
          </div>
        </div>

        <OriginBar className="mt-3" />

        <div className="mt-4">
          {showSkeleton ? (
            <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <p className="sr-only">{t.detail.loading}</p>
              {regionSpots.slice(0, FIRST).map((spot, i) => (
                <div key={spot.id} className={cn('h-[27rem] animate-pulse rounded-2xl bg-slate-100', i > 0 && 'hidden sm:block')} />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
              <p className="font-bold text-slate-700">{t.detail.empty}</p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-3 rounded-full bg-slate-900 px-4 py-1.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                {t.detail.showAll}
              </button>
            </div>
          ) : (
            <Swipe
              key={`${regionId}-${filter}-${sortBySuitability}-${expanded}`}
              label={region.name}
              itemClass="w-[88%]"
              bleed="-mx-4 px-4 scroll-px-4"
              gridClass="sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"
            >
              {visible.map(({ spot, weather, assessment }) => (
                <SpotCard
                  key={spot.id}
                  spot={spot}
                  weather={weather}
                  assessment={assessment}
                  minutes={regionId === currentId ? 0 : minutes}
                  month={month}
                  night={night}
                  onOpenCctv={() => onOpenCctv(spot, weather)}
                />
              ))}
            </Swipe>
          )}
        </div>

        {!showSkeleton && all.length > FIRST && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpandedId(expanded ? null : regionId)}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-300 bg-white px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:mx-auto sm:w-auto sm:px-8"
          >
            {expanded ? t.home.showLess : `${t.home.showMore} (+${all.length - FIRST})`}
            <ChevronDown aria-hidden className={cn('size-4 transition', expanded && 'rotate-180')} />
          </button>
        )}

        <details className="group mt-3 text-xs text-slate-600">
          <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-1 rounded font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 [&::-webkit-details-marker]:hidden">
            {t.detail.criteria}
            <ChevronDown aria-hidden className="size-4 transition group-open:rotate-180" />
          </summary>
          <p className="leading-relaxed">{t.detail.footnote}</p>
        </details>
      </div>
    </section>
  );
}

/** 넓은 화면에서만: 휴대폰은 카드마다 붙은 뱃지로 충분 */
function SuitabilityCounts({ entries }: { entries: SpotEntry[] }) {
  const { t } = useI18n();
  const levels = ['good', 'caution', 'dark', 'avoid'] as const;
  return (
    <div className="hidden flex-wrap items-center gap-1.5 text-xs font-bold sm:flex">
      {levels.map((level) => {
        const count = entries.filter((entry) => entry.assessment.level === level).length;
        if (count === 0) return null;
        return (
          <span
            key={level}
            className={cn('rounded-full px-2.5 py-1 ring-1', SUITABILITY_STYLES[level].badge)}
          >
            {SUITABILITY_EMOJI[level]} {t.suitability[level]} {t.common.places(count)}
          </span>
        );
      })}
    </div>
  );
}

/* ───────── 고른 지역의 상태 뱃지 ───────── */

interface RegionStatusProps {
  regionId: RegionId;
  currentId: RegionId;
  plan: Recommendation;
  snapshot: WeatherSnapshot;
  minutes: number;
  now: Date;
  night: boolean;
  onSelectRegion: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
}

const BADGE = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1';

/** 날씨 · 이동 시간 · 도착 시각 · 추천을 뱃지로, 도착할 때 예보와 지역 CCTV 버튼까지. 비·강풍이면 실내를 권하고, 추천 지역으로 가는 버튼을 붙임 */
function RegionStatus({ regionId, currentId, plan, snapshot, minutes, now, night, onSelectRegion, onOpenCctv }: RegionStatusProps) {
  const { t, place } = useI18n();
  const weather = snapshot.regions[regionId];
  const tone = TONE_STYLES[weather.tone];
  const here = regionId === currentId;
  const primaryId = plan.primary?.regionId;
  const rainy = weather.tone === 'rainy';
  const outlook = plan.options.find((option) => option.regionId === regionId);
  return (
    <>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold', tone.surface, tone.text)}>
          <WeatherIcon weather={weather} night={night} className="size-4" />
          {conditionLabel(weather, t)} {round1(weather.temp)}° · {t.weather.wind(round1(weather.windSpeed))}
        </span>
        <span className={cn(BADGE, 'bg-white text-slate-700 ring-slate-200')}>
          <Car aria-hidden className="size-3.5 shrink-0 text-slate-400" />
          {here ? t.rec.here : outlook ? t.common.byCar(minutes) : `${t.common.byCar(minutes)} · ${t.common.arriveAt(arrivalClock(minutes, now))}`}
        </span>
        {regionId === primaryId && <span className={cn(BADGE, 'bg-amber-50 text-amber-800 ring-amber-200')}>{t.regionCard.recommendedBadge}</span>}
      </div>
      {outlook && (
        <div className="mt-2">
          <ArrivalLine outlook={outlook} now={now} />
        </div>
      )}
      {rainy && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900 ring-1 ring-blue-200">
          <span className="flex items-start gap-1.5">
            <Umbrella aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t.detail.indoorHint}
          </span>
          {here && primaryId && (
            <button
              type="button"
              onClick={() => onSelectRegion(primaryId)}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              {t.detail.viewSpots(place.regionName(primaryId))}
              <ArrowRight aria-hidden className="size-3.5 shrink-0" />
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={() => onOpenCctv(regionId)}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-sky-500 bg-white px-4 text-sm font-bold text-sky-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
        {t.hero.checkCctv}
      </button>
    </>
  );
}
