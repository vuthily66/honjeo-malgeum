import type { ReactNode } from 'react';
import { useState } from 'react';
import { ArrowDownWideNarrow, ArrowRight, CloudRain, Info, MapPin, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotAssessment, SpotCategory, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS, driveMinutes, spotsOf, type Spot } from '../data/jeju';
import { JEJU_REGION_GRID } from '../services/weatherApi';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import type { Recommendation } from '../lib/recommend';
import { reasonText } from '../lib/recommendText';
import { assessVisit } from '../lib/nightLogic';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { arrivalClock, kstMonth, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { fill } from '../i18n/rich';
import { DataTimes } from './DataTimes';
import { SpotCard } from './SpotCard';
import { WeatherIcon } from './WeatherIcon';

type Filter = 'all' | SpotCategory;
const CATEGORIES: readonly SpotCategory[] = ['해변', '오름', '숲길', '실내/전시'];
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
}: SpotDetailPanelProps) {
  const { t, place } = useI18n();
  const [filter, setFilter] = useState<Filter>('all');
  const [sortBySuitability, setSortBySuitability] = useState(true);

  const region = place.region(regionId);
  const regionWeather = snapshot.regions[regionId];
  const grid = JEJU_REGION_GRID[regionId];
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
  const visible = entries.filter((entry) => filter === 'all' || entry.spot.category === filter);
  if (sortBySuitability) {
    visible.sort((a, b) => SUITABILITY_RANK[a.assessment.level] - SUITABILITY_RANK[b.assessment.level]);
  }
  const showSkeleton = loading || !spots;

  return (
    <section aria-labelledby="detail-title" className="rounded-3xl border border-slate-200 bg-white shadow-soft">
      <div className="border-b border-slate-100 p-4 sm:p-6">
        <div role="group" aria-label={t.detail.regionGroup} className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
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
                {place.regionName(item.id)}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-sky-600">{t.detail.eyebrow}</p>
            <h2 id="detail-title" className="mt-1 text-2xl font-extrabold text-slate-900">
              {region.name} <span className="text-base font-semibold text-slate-500">{region.direction}</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{region.description}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-bold',
                TONE_STYLES[regionWeather.tone].surface,
                TONE_STYLES[regionWeather.tone].text,
              )}
            >
              <WeatherIcon weather={regionWeather} night={night} className="size-4" />
              {conditionLabel(regionWeather, t)} {round1(regionWeather.temp)}°C ·{' '}
              {t.weather.wind(round1(regionWeather.windSpeed))}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
              <MapPin aria-hidden className="size-3.5" />
              {t.detail.grid(grid.nx, grid.ny)}
            </span>
            <DataTimes snapshot={snapshot} now={now} />
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">{t.detail.sourceKma}</span>
          </div>
        </div>

        <ContextBanner
          regionId={regionId}
          currentId={currentId}
          plan={plan}
          snapshot={snapshot}
          minutes={minutes}
          now={now}
          onSelectRegion={onSelectRegion}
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

          <div className="flex flex-wrap items-center gap-2">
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

        <div className="mt-4">
          {showSkeleton ? (
            <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <p className="sr-only">{t.detail.loading}</p>
              {regionSpots.map((spot) => (
                <div key={spot.id} className="h-[27rem] animate-pulse rounded-2xl bg-slate-100" />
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
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
            </div>
          )}
        </div>

        <p className="mt-5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
          <Info aria-hidden className="mt-px size-3.5 shrink-0" />
          {t.detail.footnote}
        </p>
      </div>
    </section>
  );
}

function SuitabilityCounts({ entries }: { entries: SpotEntry[] }) {
  const { t } = useI18n();
  const levels = ['good', 'caution', 'dark', 'avoid'] as const;
  return (
    <div className="flex items-center gap-1.5 text-xs font-bold">
      {levels.map((level) => {
        const count = entries.filter((entry) => entry.assessment.level === level).length;
        if (level === 'dark' && count === 0) return null;
        return (
          <span
            key={level}
            title={t.suitability[level]}
            className={cn('rounded-full px-2 py-1 ring-1', SUITABILITY_STYLES[level].badge, count === 0 && 'opacity-50')}
          >
            {SUITABILITY_EMOJI[level]} {count}
          </span>
        );
      })}
    </div>
  );
}

/* ───────── 상황 안내 배너 ───────── */

const BANNER_STYLES: Record<WeatherTone, string> = {
  sunny: 'bg-amber-50 text-amber-900 ring-amber-200',
  cloudy: 'bg-slate-50 text-slate-700 ring-slate-200',
  rainy: 'bg-blue-50 text-blue-900 ring-blue-200',
};

interface ContextBannerProps {
  regionId: RegionId;
  currentId: RegionId;
  plan: Recommendation;
  snapshot: WeatherSnapshot;
  minutes: number;
  now: Date;
  onSelectRegion: (id: RegionId) => void;
}

function ContextBanner({ regionId, currentId, plan, snapshot, minutes, now, onSelectRegion }: ContextBannerProps) {
  const { t, place } = useI18n();
  const weather = snapshot.regions[regionId];
  const name = place.regionName(regionId);
  const from = place.regionName(currentId);
  const cond = conditionLabel(weather, t);
  const time = <b>{arrivalClock(minutes, now)}</b>;

  let tone: WeatherTone = weather.tone;
  let body: ReactNode;
  let action: ReactNode = null;

  if (plan.primary && regionId === plan.primary.regionId) {
    tone = plan.kind === 'escape' ? 'sunny' : 'cloudy';
    body = fill(t.detail.bannerRecommended, {
      label: <b>{plan.kind === 'escape' ? t.detail.bannerEscapeLabel : t.detail.bannerDryLabel}</b>,
      from,
      minutes: t.common.minutes(minutes),
      time,
    });
  } else if (regionId === currentId) {
    if (weather.tone === 'rainy' && plan.primary) {
      const destId = plan.primary.regionId;
      const dest = place.regionName(destId);
      body = fill(t.detail.bannerCurrentRainy({ name, dest }), {
        name: <b>{name}</b>,
        cond,
        minutes: t.common.minutes(plan.primary.minutes),
        dest: <b>{dest}</b>,
      });
      action = (
        <button
          type="button"
          onClick={() => onSelectRegion(destId)}
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-50 sm:self-auto"
        >
          {t.detail.viewSpots(dest)}
          <ArrowRight aria-hidden className="size-3.5 shrink-0" />
        </button>
      );
    } else if (weather.tone === 'rainy') {
      body = plan.allRainy ? t.detail.bannerAllRainy : t.rec.noneVisitable;
    } else if (weather.tone === 'sunny') {
      body = fill(t.detail.bannerCurrentSunny, { shelter: <b>{t.hero.shelterWord}</b> });
    } else {
      // ‘비 소식은 없어요’는 앞으로의 예보로 확인했을 때만, 아니면 확인한 이유를 그대로
      const reasons = plan.overall?.regionId === regionId ? plan.overall.reasons : [];
      body = reasons.some((reason) => reason.code === 'dryLater')
        ? fill(t.detail.bannerCurrentCloudy(name), { name: <b>{name}</b>, cond })
        : `${name}: ${[cond, ...reasons.map((reason) => reasonText(reason, t))].join(' · ')}`;
    }
  } else if (weather.tone === 'rainy') {
    body = fill(t.detail.bannerOtherRainy(name), {
      name: <b>{name}</b>,
      cond,
      from,
      minutes: t.common.minutes(minutes),
    });
  } else {
    body = fill(t.detail.bannerOther, { from, minutes: t.common.minutes(minutes), time });
  }

  const Icon = tone === 'rainy' ? CloudRain : tone === 'sunny' ? Sun : Info;

  return (
    <div
      className={cn(
        'mt-4 flex flex-col gap-3 rounded-2xl px-4 py-3 text-sm ring-1 sm:flex-row sm:items-center',
        BANNER_STYLES[tone],
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0 opacity-80" />
      <p className="min-w-0 flex-1 leading-relaxed">{body}</p>
      {action}
    </div>
  );
}
