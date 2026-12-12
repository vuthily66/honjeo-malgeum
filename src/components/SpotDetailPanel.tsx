import type { ReactNode } from 'react';
import { useState } from 'react';
import { ArrowDownWideNarrow, ArrowRight, CloudRain, Info, MapPin, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotAssessment, SpotCategory, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS, REGION_BY_ID, driveMinutes, spotsOf, type Spot } from '../data/jeju';
import { JEJU_REGION_GRID } from '../services/weatherApi';
import { SUITABILITY_RANK, assessSpot, conditionLabel, type EscapePlan } from '../lib/weatherLogic';
import { CATEGORY_STYLES, SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { arrivalClock, formatObservedAt, josa, kstMonth, round1 } from '../lib/format';
import { cn } from '../lib/cn';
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
  plan: EscapePlan;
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
  const [filter, setFilter] = useState<Filter>('all');
  const [sortBySuitability, setSortBySuitability] = useState(true);

  const region = REGION_BY_ID[regionId];
  const regionWeather = snapshot.regions[regionId];
  const grid = JEJU_REGION_GRID[regionId];
  const month = kstMonth(now);
  const regionSpots = spotsOf(regionId);
  const minutes = driveMinutes(currentId, regionId);

  const entries: SpotEntry[] = [];
  if (spots) {
    for (const spot of regionSpots) {
      const weather = spots[spot.id];
      if (weather) entries.push({ spot, weather, assessment: assessSpot(weather, spot.category) });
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
        <div role="group" aria-label="권역 선택" className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {REGIONS.map((item) => {
            const active = item.id === regionId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectRegion(item.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                <span aria-hidden className={cn('size-2 rounded-full', TONE_STYLES[snapshot.regions[item.id].tone].dot)} />
                {item.name}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-sky-600">관광지별 상세 날씨</p>
            <h2 id="detail-title" className="mt-1 text-2xl font-extrabold text-slate-900">
              {region.name} <span className="text-base font-semibold text-slate-400">{region.direction}</span>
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
              {conditionLabel(regionWeather)} {round1(regionWeather.temp)}°C · 바람 {round1(regionWeather.windSpeed)}m/s
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
              <MapPin aria-hidden className="size-3.5" />
              기상청 격자 nx {grid.nx} · ny {grid.ny}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">
              관측 {formatObservedAt(snapshot.observedAt)} 기준
            </span>
            <span
              className={cn(
                'rounded-full px-2.5 py-1 font-bold',
                snapshot.source === 'kma' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
              )}
            >
              {snapshot.source === 'kma' ? '기상청 실시간' : '시뮬레이션'}
            </span>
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
          <div role="group" aria-label="카테고리 필터" className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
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
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-40',
                    active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  {Icon && <Icon aria-hidden className="size-3.5" />}
                  {item === 'all' ? '전체' : item}
                  <span className={cn('tabular-nums', active ? 'text-sky-100' : 'text-slate-400')}>{count}</span>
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
              <ArrowDownWideNarrow aria-hidden className="size-3.5" />
              방문 적합도순
            </button>
          </div>
        </div>

        <div className="mt-4">
          {showSkeleton ? (
            <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <p className="sr-only">관광지별 날씨를 불러오는 중이에요</p>
              {regionSpots.map((spot) => (
                <div key={spot.id} className="h-[27rem] animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
              <p className="font-bold text-slate-700">이 권역에는 해당 카테고리 관광지가 없어요</p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-3 rounded-full bg-slate-900 px-4 py-1.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                전체 보기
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

        <p className="mt-5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-400">
          <Info aria-hidden className="mt-px size-3.5 shrink-0" />
          방문 적합도는 지형별 기준으로 판단해요 · 해변·오름은 풍속 6m/s부터 주의, 9~10m/s부터 대피 권장 · 숲길은
          나무가 바람을 막아 8m/s부터 주의 · 실내 관광지는 비가 와도 둘러볼 수 있어요
        </p>
      </div>
    </section>
  );
}

function SuitabilityCounts({ entries }: { entries: SpotEntry[] }) {
  const levels = ['good', 'caution', 'avoid'] as const;
  return (
    <div className="flex items-center gap-1.5 text-xs font-bold">
      {levels.map((level) => {
        const count = entries.filter((entry) => entry.assessment.level === level).length;
        return (
          <span
            key={level}
            title={SUITABILITY_STYLES[level].label}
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
  plan: EscapePlan;
  snapshot: WeatherSnapshot;
  minutes: number;
  now: Date;
  onSelectRegion: (id: RegionId) => void;
}

function ContextBanner({ regionId, currentId, plan, snapshot, minutes, now, onSelectRegion }: ContextBannerProps) {
  const region = REGION_BY_ID[regionId];
  const weather = snapshot.regions[regionId];
  const current = REGION_BY_ID[currentId];
  const label = conditionLabel(weather);

  let tone: WeatherTone = weather.tone;
  let body: ReactNode;
  let action: ReactNode = null;

  if (plan.primary && regionId === plan.primary.regionId) {
    tone = plan.kind === 'escape' ? 'sunny' : 'cloudy';
    body = (
      <>
        <b>{plan.kind === 'escape' ? '☀️ 추천 맑음 대피소' : '🌤️ 비 없는 대피처'}</b> — {current.name}에서 차로 약{' '}
        {minutes}분, 지금 출발하면 <b>{arrivalClock(minutes, now)}</b> 도착 예정이에요.
      </>
    );
  } else if (regionId === currentId) {
    if (weather.tone === 'rainy' && plan.primary) {
      const dest = REGION_BY_ID[plan.primary.regionId];
      body = (
        <>
          지금 계신 <b>{region.name}</b>
          {josa(region.name, '은/는')} {label} 상태라 야외 관광지는 피하는 게 좋아요. 실내 관광지를 고르거나 차로 약{' '}
          {plan.primary.minutes}분 거리의 <b>{dest.name}</b>
          {josa(dest.name, '으로/로')} 이동해 보세요.
        </>
      );
      action = (
        <button
          type="button"
          onClick={() => onSelectRegion(dest.id)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          {dest.name} 관광지 보기
          <ArrowRight aria-hidden className="size-3.5" />
        </button>
      );
    } else if (weather.tone === 'rainy') {
      body = <>섬 전체가 비·강풍이에요. 🟡 실내 관광지를 우선으로 둘러보세요.</>;
    } else if (weather.tone === 'sunny') {
      body = (
        <>
          지금 계신 곳이 바로 <b>맑음 대피소</b>예요 ☀️ 가까운 관광지부터 둘러보세요!
        </>
      );
    } else {
      body = (
        <>
          지금 계신 <b>{region.name}</b>
          {josa(region.name, '은/는')} {label} · 비 소식은 없어요.
        </>
      );
    }
  } else if (weather.tone === 'rainy') {
    body = (
      <>
        <b>{region.name}</b>
        {josa(region.name, '은/는')} 지금 {label} 상태예요 ({current.name}에서 차로 약 {minutes}분). 실내·숲길 위주로
        추천해요.
      </>
    );
  } else {
    body = (
      <>
        {current.name}에서 차로 약 {minutes}분 · 지금 출발하면 <b>{arrivalClock(minutes, now)}</b> 도착 예정이에요.
      </>
    );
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
      <p className="flex-1 leading-relaxed">{body}</p>
      {action}
    </div>
  );
}
