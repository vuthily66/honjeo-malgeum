import type { ReactNode } from 'react';
import { Car, Cctv, ChevronDown, LoaderCircle, LocateFixed, MapPinned, Moon, Sparkles } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS, REGION_BY_ID, spotsOf, type Region } from '../data/jeju';
import { assessSpot, conditionEmoji, conditionLabel, type EscapeOption, type EscapePlan } from '../lib/weatherLogic';
import { TONE_ORDER, TONE_STYLES } from '../lib/styles';
import { arrivalClock, josa, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { WeatherIcon } from './WeatherIcon';

interface HeroEscapeProps {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  onCurrentChange: (id: RegionId) => void;
  plan: EscapePlan;
  /** 선택 권역 관광지 날씨(실시간 모드에서 지연 로딩된 값) */
  spots: Record<string, DerivedWeather> | null;
  now: Date;
  night: boolean;
  locating: boolean;
  onLocate: () => void;
  onShowSpots: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
}

const HERO_BACKDROP: Record<EscapePlan['kind'], string> = {
  escape: 'from-blue-100/70 via-white to-amber-100/80',
  stay: 'from-amber-100/80 via-white to-amber-50',
  dry: 'from-blue-100/70 via-white to-slate-100',
  none: 'from-slate-100 via-white to-blue-50',
};

const temp = (weather: DerivedWeather) => `${Math.round(weather.temp)}°C`;
const wind = (weather: DerivedWeather) => `풍속 ${round1(weather.windSpeed)}m/s`;

export function HeroEscape({
  snapshot,
  currentId,
  onCurrentChange,
  plan,
  spots,
  now,
  night,
  locating,
  onLocate,
  onShowSpots,
  onOpenCctv,
}: HeroEscapeProps) {
  const current = REGION_BY_ID[currentId];
  const currentWeather = snapshot.regions[currentId];
  const targetId = plan.primary?.regionId ?? currentId;
  const target = REGION_BY_ID[targetId];

  const goodSpots = spotsOf(targetId).filter((spot) => {
    const weather = snapshot.spots?.[spot.id] ?? spots?.[spot.id];
    return weather ? assessSpot(weather, spot.category).level === 'good' : false;
  });

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft"
    >
      <div aria-hidden className={cn('absolute inset-0 bg-linear-to-br', HERO_BACKDROP[plan.kind])} />
      <div
        aria-hidden
        className="absolute -right-16 -top-16 size-64 rounded-full bg-amber-200/40 blur-3xl motion-safe:animate-sun-pulse"
      />

      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="current-region" className="text-sm font-bold text-slate-600">
              지금 어디 계세요?
            </label>
            <div className="relative">
              <select
                id="current-region"
                value={currentId}
                onChange={(event) => onCurrentChange(event.target.value as RegionId)}
                className="appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm font-bold text-slate-800 shadow-xs transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                {REGIONS.map((region) => {
                  const weather = snapshot.regions[region.id];
                  return (
                    <option key={region.id} value={region.id}>
                      {conditionEmoji(weather)} {region.name} ({region.direction}) · {conditionLabel(weather)}{' '}
                      {Math.round(weather.temp)}°C
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={onLocate}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-60"
            >
              {locating ? (
                <LoaderCircle aria-hidden className="size-4 animate-spin" />
              ) : (
                <LocateFixed aria-hidden className="size-4" />
              )}
              내 위치로
            </button>
          </div>

          <h2
            id="hero-title"
            className="mt-5 text-xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-2xl lg:text-[1.75rem] lg:leading-snug"
          >
            <HeroMessage plan={plan} current={current} currentWeather={currentWeather} snapshot={snapshot} />
          </h2>

          <HeroSubline
            plan={plan}
            target={target}
            goodSpotNames={goodSpots.map((spot) => spot.name)}
            now={now}
            night={night}
          />

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => onShowSpots(targetId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-sky-200 transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <MapPinned aria-hidden className="size-4" />
              추천 권역 관광지 보기
            </button>
            <button
              type="button"
              onClick={() => onOpenCctv(targetId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-300 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <Cctv aria-hidden className="size-4 text-rose-500" />
              실시간 CCTV로 하늘 확인하기
            </button>
          </div>

          {plan.alternatives.length > 0 && (
            <Alternatives plan={plan} onPick={onShowSpots} />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {plan.primary ? (
            <RouteCard
              current={current}
              currentWeather={currentWeather}
              option={plan.primary}
              now={now}
              night={night}
            />
          ) : (
            <IslandOverview snapshot={snapshot} currentId={currentId} night={night} onPick={onShowSpots} />
          )}
          <IslandCounts snapshot={snapshot} />
        </div>
      </div>
    </section>
  );
}

/* ───────── 메인 문구 ───────── */

function Em({ tone, children }: { tone: WeatherTone; children: ReactNode }) {
  const color = tone === 'sunny' ? 'text-amber-600' : tone === 'rainy' ? 'text-blue-700' : 'text-slate-700';
  return <strong className={cn('font-extrabold', color)}>{children}</strong>;
}

interface HeroMessageProps {
  plan: EscapePlan;
  current: Region;
  currentWeather: DerivedWeather;
  snapshot: WeatherSnapshot;
}

function HeroMessage({ plan, current, currentWeather, snapshot }: HeroMessageProps) {
  const currentPart = (
    <>
      현재 <Em tone={currentWeather.tone}>{current.name}</Em>
      {josa(current.name, '은/는')} {conditionLabel(currentWeather)}({temp(currentWeather)}, {wind(currentWeather)}){' '}
      {conditionEmoji(currentWeather)}
    </>
  );

  if (plan.kind === 'stay') {
    return (
      <>
        {currentPart} — 지금 계신 곳이 바로 <span className="text-amber-600">맑음 대피소</span>예요!
      </>
    );
  }

  if ((plan.kind === 'escape' || plan.kind === 'dry') && plan.primary) {
    const dest = REGION_BY_ID[plan.primary.regionId];
    const destWeather = plan.primary.weather;
    const destLabel = conditionLabel(destWeather);
    const arrow = <span className="mx-1 text-slate-400">→</span>;

    if (plan.kind === 'dry') {
      return (
        <>
          {currentPart}
          {arrow}맑은 곳은 없지만, 차로 약 <span className="text-sky-700">{plan.primary.minutes}분</span> 거리인{' '}
          <Em tone={destWeather.tone}>{dest.name}</Em>
          {josa(dest.name, '은/는')} 비 없이 {destLabel}({temp(destWeather)}) {conditionEmoji(destWeather)}
          {josa(destLabel, '이에요/예요')}. 비를 피해 이동해 보세요!
        </>
      );
    }

    return (
      <>
        {currentPart}
        {arrow}차로 약 <span className="text-sky-700">{plan.primary.minutes}분</span> 거리인{' '}
        <Em tone={destWeather.tone}>{dest.name}</Em>
        {josa(dest.name, '은/는')} {destLabel}({temp(destWeather)}) {conditionEmoji(destWeather)}
        {josa(destLabel, '으로/로')}{' '}
        {currentWeather.tone === 'rainy' ? '지금 바로 떠나보세요!' : '햇살 찾아 떠나보세요!'}
      </>
    );
  }

  // none: 맑은 권역이 없고, 지금 있는 곳이 흐리거나(비는 없음) 섬 전체가 비·강풍
  const allRainy = Object.values(snapshot.regions).every((weather) => weather.tone === 'rainy');
  if (allRainy) {
    return <>지금은 섬 전체에 비·강풍이 이어지고 있어요 🌧️ 실내 관광지 위주로 일정을 잡아보세요.</>;
  }
  return (
    <>
      {currentPart} — 지금 맑은 권역은 없지만 이곳은 비 소식이 없어요. 가까운 관광지부터 둘러보세요.
    </>
  );
}

interface HeroSublineProps {
  plan: EscapePlan;
  target: Region;
  goodSpotNames: string[];
  now: Date;
  night: boolean;
}

function HeroSubline({ plan, target, goodSpotNames, now, night }: HeroSublineProps) {
  return (
    <div className="mt-3 space-y-1.5 text-sm text-slate-600">
      {plan.primary && (
        <p>
          <b className="font-bold text-slate-800">{target.name}</b> · {target.description} · 지금 출발하면{' '}
          <b className="font-bold text-slate-800">{arrivalClock(plan.primary.minutes, now)}</b> 도착 예정
        </p>
      )}
      {goodSpotNames.length > 0 && (
        <p className="flex items-start gap-1.5">
          <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <span>
            지금 가기 좋은 곳: <b className="font-bold text-slate-800">{goodSpotNames.join(' · ')}</b>
          </span>
        </p>
      )}
      {night && (
        <p className="flex items-start gap-1.5 text-slate-500">
          <Moon aria-hidden className="mt-0.5 size-4 shrink-0 text-indigo-400" />
          해가 진 시간이에요 · 야간에는 해안·오름 이동을 줄이고 내일 일정 계획에 참고하세요
        </p>
      )}
    </div>
  );
}

/* ───────── 이동 경로 카드 ───────── */

interface RouteCardProps {
  current: Region;
  currentWeather: DerivedWeather;
  option: EscapeOption;
  now: Date;
  night: boolean;
}

function RouteCard({ current, currentWeather, option, now, night }: RouteCardProps) {
  const dest = REGION_BY_ID[option.regionId];
  return (
    <div className="rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-slate-200 backdrop-blur-sm">
      <p className="text-xs font-bold text-slate-500">맑음 대피 경로</p>
      <div className="mt-3">
        <RouteStop label="지금 여기" region={current} weather={currentWeather} night={night} />
        <div className="flex items-center gap-3 py-1.5 pl-7">
          <span aria-hidden className="h-9 border-l-2 border-dashed border-slate-300" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
            <Car aria-hidden className="size-3.5" />
            차로 약 {option.minutes}분
          </span>
          <span className="text-xs font-medium text-slate-500">{arrivalClock(option.minutes, now)} 도착</span>
        </div>
        <RouteStop label="추천 대피소" region={dest} weather={option.weather} night={night} highlight />
      </div>
    </div>
  );
}

interface RouteStopProps {
  label: string;
  region: Region;
  weather: DerivedWeather;
  night: boolean;
  highlight?: boolean;
}

function RouteStop({ label, region, weather, night, highlight }: RouteStopProps) {
  const tone = TONE_STYLES[weather.tone];
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border px-3 py-2.5',
        tone.surface,
        highlight && 'shadow-md shadow-amber-100',
      )}
    >
      <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold text-slate-500">{label}</p>
        <p className="truncate font-extrabold text-slate-900">{region.name}</p>
      </div>
      <div className="text-right">
        <p className="text-xl font-extrabold tabular-nums text-slate-900">{round1(weather.temp)}°</p>
        <p className={cn('text-xs font-bold', tone.text)}>
          {conditionLabel(weather)} · {round1(weather.windSpeed)}m/s
        </p>
      </div>
    </div>
  );
}

/* ───────── 섬 전체 요약 ───────── */

function IslandCounts({ snapshot }: { snapshot: WeatherSnapshot }) {
  const values = Object.values(snapshot.regions);
  const emoji: Record<WeatherTone, string> = { sunny: '☀️', cloudy: '☁️', rainy: '🌧️' };
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-bold text-slate-500">섬 전체 지금</span>
      {TONE_ORDER.map((tone) => {
        const count = values.filter((weather) => weather.tone === tone).length;
        return (
          <span
            key={tone}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold',
              TONE_STYLES[tone].chip,
              count === 0 && 'opacity-50',
            )}
          >
            {emoji[tone]} {TONE_STYLES[tone].label} {count}곳
          </span>
        );
      })}
    </div>
  );
}

interface IslandOverviewProps {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  night: boolean;
  onPick: (id: RegionId) => void;
}

function IslandOverview({ snapshot, currentId, night, onPick }: IslandOverviewProps) {
  return (
    <div className="rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-slate-200 backdrop-blur-sm">
      <p className="text-xs font-bold text-slate-500">권역별 지금 날씨</p>
      <ul className="mt-2 grid grid-cols-2 gap-1.5">
        {REGIONS.map((region) => {
          const weather = snapshot.regions[region.id];
          return (
            <li key={region.id}>
              <button
                type="button"
                onClick={() => onPick(region.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition hover:brightness-95',
                  TONE_STYLES[weather.tone].surface,
                )}
              >
                <WeatherIcon weather={weather} night={night} className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-800">
                  {region.name}
                  {region.id === currentId && <span className="ml-1 text-blue-600">(현재)</span>}
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-700">{Math.round(weather.temp)}°</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Alternatives({ plan, onPick }: { plan: EscapePlan; onPick: (id: RegionId) => void }) {
  const title = plan.kind === 'stay' ? '가까운 다른 맑은 곳' : plan.kind === 'dry' ? '다른 후보' : '다른 맑은 곳';
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
      <span className="font-bold text-slate-500">{title}</span>
      {plan.alternatives.map((option) => (
        <button
          key={option.regionId}
          type="button"
          onClick={() => onPick(option.regionId)}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-bold transition hover:brightness-95',
            TONE_STYLES[option.weather.tone].surface,
            TONE_STYLES[option.weather.tone].text,
          )}
        >
          {conditionEmoji(option.weather)} {REGION_BY_ID[option.regionId].name}
          <span className="font-semibold opacity-80">
            {Math.round(option.weather.temp)}° · {option.minutes}분
          </span>
        </button>
      ))}
    </div>
  );
}
