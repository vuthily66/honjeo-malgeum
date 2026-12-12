import type { ReactNode } from 'react';
import { Car, Cctv, ChevronDown, LoaderCircle, LocateFixed, MapPinned, Moon, Sparkles } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS, spotsOf } from '../data/jeju';
import { assessSpot, conditionEmoji, type EscapeOption, type EscapePlan } from '../lib/weatherLogic';
import { TONE_ORDER, TONE_STYLES } from '../lib/styles';
import { arrivalClock, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { fill } from '../i18n/rich';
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
  const { t, place } = useI18n();
  const targetId = plan.primary?.regionId ?? currentId;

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
              {t.hero.whereAreYou}
            </label>
            <div className="relative min-w-0 max-w-full">
              <select
                id="current-region"
                value={currentId}
                onChange={(event) => onCurrentChange(event.target.value as RegionId)}
                className="w-full max-w-full appearance-none truncate rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm font-bold text-slate-800 shadow-xs transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                {REGIONS.map((region) => {
                  const weather = snapshot.regions[region.id];
                  const text = place.region(region.id);
                  return (
                    <option key={region.id} value={region.id}>
                      {conditionEmoji(weather)}{' '}
                      {t.hero.regionOption({
                        name: text.name,
                        direction: text.direction,
                        cond: conditionLabel(weather, t),
                        temp: Math.round(weather.temp),
                      })}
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
              {t.hero.locate}
            </button>
          </div>

          <h2
            id="hero-title"
            className="mt-5 text-xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-2xl lg:text-[1.75rem] lg:leading-snug"
          >
            <HeroMessage plan={plan} currentId={currentId} snapshot={snapshot} />
          </h2>

          <HeroSubline
            plan={plan}
            targetId={targetId}
            goodSpotNames={goodSpots.map((spot) => place.spotName(spot.id))}
            now={now}
            night={night}
          />

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => onShowSpots(targetId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-center text-sm font-bold text-white shadow-md shadow-sky-200 transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <MapPinned aria-hidden className="size-4 shrink-0" />
              {t.hero.showSpots}
            </button>
            <button
              type="button"
              onClick={() => onOpenCctv(targetId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-center text-sm font-bold text-slate-800 ring-1 ring-slate-300 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
              {t.hero.checkCctv}
            </button>
          </div>

          {plan.alternatives.length > 0 && <Alternatives plan={plan} onPick={onShowSpots} />}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {plan.primary ? (
            <RouteCard currentId={currentId} currentWeather={snapshot.regions[currentId]} option={plan.primary} now={now} night={night} />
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
  currentId: RegionId;
  snapshot: WeatherSnapshot;
}

function HeroMessage({ plan, currentId, snapshot }: HeroMessageProps) {
  const { t, place } = useI18n();
  const currentWeather = snapshot.regions[currentId];
  const currentName = place.regionName(currentId);

  const currentPart = fill(t.hero.currentPart(currentName), {
    name: <Em tone={currentWeather.tone}>{currentName}</Em>,
    cond: conditionLabel(currentWeather, t),
    temp: temp(currentWeather),
    wind: t.weather.windSpeed(round1(currentWeather.windSpeed)),
    emoji: conditionEmoji(currentWeather),
  });

  if (plan.kind === 'stay') {
    return fill(t.hero.stay, {
      current: currentPart,
      shelter: <span className="text-amber-600">{t.hero.shelterWord}</span>,
    });
  }

  if ((plan.kind === 'escape' || plan.kind === 'dry') && plan.primary) {
    const destName = place.regionName(plan.primary.regionId);
    const destWeather = plan.primary.weather;
    const destCond = conditionLabel(destWeather, t);
    const template =
      plan.kind === 'dry'
        ? t.hero.dry({ destName, destCond })
        : t.hero.escape({ destName, destCond, urgent: currentWeather.tone === 'rainy' });

    return fill(template, {
      current: currentPart,
      arrow: <span className="mx-1 text-slate-400">→</span>,
      minutes: <span className="text-sky-700">{t.common.minutes(plan.primary.minutes)}</span>,
      dest: <Em tone={destWeather.tone}>{destName}</Em>,
      cond: destCond,
      temp: temp(destWeather),
      emoji: conditionEmoji(destWeather),
    });
  }

  // none: 맑은 권역이 없고, 지금 있는 곳이 흐리거나(비는 없음) 섬 전체가 비·강풍
  const allRainy = Object.values(snapshot.regions).every((weather) => weather.tone === 'rainy');
  if (allRainy) return <>{t.hero.allRainy}</>;
  return fill(t.hero.noneHere, { current: currentPart });
}

interface HeroSublineProps {
  plan: EscapePlan;
  targetId: RegionId;
  goodSpotNames: string[];
  now: Date;
  night: boolean;
}

function HeroSubline({ plan, targetId, goodSpotNames, now, night }: HeroSublineProps) {
  const { t, place } = useI18n();
  const target = place.region(targetId);
  return (
    <div className="mt-3 space-y-1.5 text-sm text-slate-600">
      {plan.primary && (
        <p>
          {fill(t.hero.subline, {
            name: <b className="font-bold text-slate-800">{target.name}</b>,
            desc: target.description,
            time: <b className="font-bold text-slate-800">{arrivalClock(plan.primary.minutes, now)}</b>,
          })}
        </p>
      )}
      {goodSpotNames.length > 0 && (
        <p className="flex items-start gap-1.5">
          <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <span>
            {fill(t.hero.goodNow, { names: <b className="font-bold text-slate-800">{goodSpotNames.join(' · ')}</b> })}
          </span>
        </p>
      )}
      {night && (
        <p className="flex items-start gap-1.5 text-slate-500">
          <Moon aria-hidden className="mt-0.5 size-4 shrink-0 text-indigo-400" />
          {t.hero.night}
        </p>
      )}
    </div>
  );
}

/* ───────── 이동 경로 카드 ───────── */

interface RouteCardProps {
  currentId: RegionId;
  currentWeather: DerivedWeather;
  option: EscapeOption;
  now: Date;
  night: boolean;
}

function RouteCard({ currentId, currentWeather, option, now, night }: RouteCardProps) {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-slate-200 backdrop-blur-sm">
      <p className="text-xs font-bold text-slate-500">{t.hero.routeTitle}</p>
      <div className="mt-3">
        <RouteStop label={t.hero.here} regionId={currentId} weather={currentWeather} night={night} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 pl-7">
          <span aria-hidden className="h-9 border-l-2 border-dashed border-slate-300" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
            <Car aria-hidden className="size-3.5 shrink-0" />
            {t.common.byCar(option.minutes)}
          </span>
          <span className="text-xs font-medium text-slate-500">{t.common.arriveAt(arrivalClock(option.minutes, now))}</span>
        </div>
        <RouteStop label={t.hero.shelter} regionId={option.regionId} weather={option.weather} night={night} highlight />
      </div>
    </div>
  );
}

interface RouteStopProps {
  label: string;
  regionId: RegionId;
  weather: DerivedWeather;
  night: boolean;
  highlight?: boolean;
}

function RouteStop({ label, regionId, weather, night, highlight }: RouteStopProps) {
  const { t, place } = useI18n();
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
        <p className="truncate text-[11px] font-bold text-slate-500">{label}</p>
        <p className="truncate font-extrabold text-slate-900">{place.regionName(regionId)}</p>
      </div>
      <div className="min-w-0 text-right">
        <p className="text-xl font-extrabold tabular-nums text-slate-900">{round1(weather.temp)}°</p>
        <p className={cn('text-xs font-bold', tone.text)}>
          {conditionLabel(weather, t)} · {round1(weather.windSpeed)}m/s
        </p>
      </div>
    </div>
  );
}

/* ───────── 섬 전체 요약 ───────── */

function IslandCounts({ snapshot }: { snapshot: WeatherSnapshot }) {
  const { t } = useI18n();
  const values = Object.values(snapshot.regions);
  const emoji: Record<WeatherTone, string> = { sunny: '☀️', cloudy: '☁️', rainy: '🌧️' };
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-bold text-slate-500">{t.hero.islandNow}</span>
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
            {emoji[tone]} {t.weather.tone[tone]} {t.common.places(count)}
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
  const { t, place } = useI18n();
  return (
    <div className="rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-slate-200 backdrop-blur-sm">
      <p className="text-xs font-bold text-slate-500">{t.hero.overviewTitle}</p>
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
                  {place.regionName(region.id)}
                  {region.id === currentId && <span className="ml-1 text-blue-600">({t.common.current})</span>}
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
  const { t, place } = useI18n();
  const title = plan.kind === 'stay' ? t.hero.altStay : plan.kind === 'dry' ? t.hero.altDry : t.hero.altEscape;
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
          {conditionEmoji(option.weather)} {place.regionName(option.regionId)}
          <span className="font-semibold opacity-80">
            {Math.round(option.weather.temp)}° · {t.common.minutes(option.minutes)}
          </span>
        </button>
      ))}
    </div>
  );
}
