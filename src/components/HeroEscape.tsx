import type { ReactNode } from 'react';
import { ArrowUpRight, Cctv, ChevronDown, LoaderCircle, MapPin, MapPinned, Moon } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS } from '../data/jeju';
import { conditionEmoji } from '../lib/weatherLogic';
import type { Recommendation } from '../lib/recommend';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipSummary } from '../i18n/labels';
import { fill } from '../i18n/rich';
import { WeatherIcon } from './WeatherIcon';
import { DataTimes } from './DataTimes';
import { RecommendationList } from './RecommendationList';
import { PhotoImg } from './PhotoImg';
import { regionPhoto } from '../data/photos';

interface HeroEscapeProps {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  onCurrentChange: (id: RegionId) => void;
  plan: Recommendation;
  now: Date;
  night: boolean;
  locating: boolean;
  onLocate: () => void;
  onShowSpots: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
  /** ③ 권역 목록: 휴대폰은 추천 아래, 넓은 화면은 지금 날씨 아래(왼쪽 칸) */
  children: ReactNode;
}

const CARD = 'min-w-0 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-100 sm:p-5';

/** 홈 ① 지금 계신 곳의 날씨 · ② 추천 3가지 */
export function HeroEscape({ snapshot, currentId, onCurrentChange, plan, now, night, locating, onLocate, onShowSpots, onOpenCctv, children }: HeroEscapeProps) {
  const { t } = useI18n();
  const targetId = plan.primary?.regionId ?? currentId;

  return (
    <div className="grid items-start gap-x-6 gap-y-4 lg:grid-cols-[1fr_1.3fr] lg:grid-rows-[auto_1fr]">
      <CurrentWeather
        snapshot={snapshot}
        currentId={currentId}
        onCurrentChange={onCurrentChange}
        now={now}
        night={night}
        locating={locating}
        onLocate={onLocate}
      />

      <section aria-labelledby="hero-title" className={cn(CARD, 'lg:col-start-2 lg:row-span-2 lg:row-start-1')}>
        <DestinationPhoto
          regionId={targetId}
          weather={snapshot.regions[targetId]}
          minutes={plan.primary?.minutes ?? null}
          night={night}
          onOpen={() => onShowSpots(targetId)}
        />
        <h2 id="hero-title" className="mt-4 text-lg font-extrabold leading-snug tracking-tight text-slate-900 sm:text-xl">
          <HeroMessage plan={plan} currentId={currentId} snapshot={snapshot} />
        </h2>
        {night && (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-500">
            <Moon aria-hidden className="mt-0.5 size-4 shrink-0 text-indigo-400" />
            {t.hero.night}
          </p>
        )}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onShowSpots(targetId)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <MapPinned aria-hidden className="size-4 shrink-0" />
            {t.hero.showSpots}
          </button>
          <button
            type="button"
            onClick={() => onOpenCctv(targetId)}
            className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-sky-500 bg-white px-4 py-2.5 text-center text-sm font-bold text-sky-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
            {t.hero.checkCctv}
          </button>
        </div>
        <RecommendationList rec={plan} now={now} night={night} onPick={onShowSpots} />
      </section>

      <div className="mt-2 min-w-0">{children}</div>
    </div>
  );
}

/* ───────── ① 지금 계신 곳의 날씨 ───────── */

type CurrentWeatherProps = Pick<HeroEscapeProps, 'snapshot' | 'currentId' | 'onCurrentChange' | 'now' | 'night' | 'locating' | 'onLocate'>;

function CurrentWeather({ snapshot, currentId, onCurrentChange, now, night, locating, onLocate }: CurrentWeatherProps) {
  const { t, place } = useI18n();
  const weather = snapshot.regions[currentId];
  return (
    <section aria-label={t.hero.whereAreYou} className={CARD}>
      <label htmlFor="current-region" className="text-sm font-bold text-slate-600">
        {t.hero.whereAreYou}
      </label>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-40">
          <select
            id="current-region"
            value={currentId}
            onChange={(event) => onCurrentChange(event.target.value as RegionId)}
            className="w-full appearance-none truncate rounded-full border-[1.5px] border-sky-300 bg-white py-2 pl-4 pr-9 text-sm font-bold text-slate-800 transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            {REGIONS.map((region) => (
              <option key={region.id} value={region.id}>
                {place.regionName(region.id)}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        </div>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-busy={locating}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-2 text-sm font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-70"
        >
          {locating && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {locating ? t.dashboard.locating : t.hero.locate}
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <WeatherIcon weather={weather} night={night} className="size-12 shrink-0" />
        <p className="text-4xl font-extrabold leading-none tabular-nums text-slate-900">{round1(weather.temp)}°</p>
        <div className="min-w-0 text-sm">
          <p className={cn('font-extrabold leading-snug', TONE_STYLES[weather.tone].text)}>{conditionLabel(weather, t)}</p>
          <p className="leading-snug text-slate-600">{precipSummary(weather, t)}</p>
          <p className="leading-snug text-slate-600">{t.weather.windSpeed(round1(weather.windSpeed))}</p>
        </div>
      </div>
      <DataTimes snapshot={snapshot} now={now} className="mt-3" />
    </section>
  );
}

/* ───────── ② 추천 문구 ───────── */

function Em({ tone, children }: { tone: WeatherTone; children: ReactNode }) {
  const color = tone === 'sunny' ? 'text-amber-600' : tone === 'rainy' ? 'text-blue-700' : 'text-slate-700';
  return <strong className={cn('font-extrabold', color)}>{children}</strong>;
}

function HeroMessage({ plan, currentId, snapshot }: { plan: Recommendation; currentId: RegionId; snapshot: WeatherSnapshot }) {
  const { t, place } = useI18n();
  const currentWeather = snapshot.regions[currentId];
  // 지금 날씨는 바로 위 카드에 있으므로 여기서는 권역 이름만 씁니다
  const currentPart = <Em tone={currentWeather.tone}>{place.regionName(currentId)}</Em>;

  if (plan.kind === 'stay') {
    return fill(t.hero.stay, {
      current: currentPart,
      shelter: <span className="text-amber-600">{t.hero.shelterWord}</span>,
    });
  }

  if (plan.primary) {
    const destName = place.regionName(plan.primary.regionId);
    const destWeather = plan.primary.weather;
    const destCond = conditionLabel(destWeather, t);
    const template =
      plan.kind === 'dry'
        ? t.hero.dry({ destName, destCond })
        : plan.kind === 'better'
          ? t.rec.better
          : t.hero.escape({ destName, destCond, urgent: currentWeather.tone === 'rainy' });

    return fill(template, {
      current: currentPart,
      arrow: <span className="mx-1 text-slate-400">→</span>,
      minutes: <span className="text-sky-700">{t.common.minutes(plan.primary.minutes)}</span>,
      dest: <Em tone={destWeather.tone}>{destName}</Em>,
      cond: destCond,
      temp: `${Math.round(destWeather.temp)}°C`,
      emoji: conditionEmoji(destWeather),
    });
  }

  if (plan.kind === 'none') return <>{plan.allRainy ? t.hero.allRainy : t.rec.noneVisitable}</>;
  // here: ‘비 소식이 없다’는 앞으로 3시간 예보로 확인했을 때만 말합니다
  const dryAhead = plan.overall?.reasons.some((reason) => reason.code === 'dryLater');
  return fill(plan.noneClear && dryAhead ? t.hero.noneHere : t.rec.hereBest, { current: currentPart });
}

/* ───────── 추천 권역 사진 ───────── */

interface DestinationPhotoProps {
  regionId: RegionId;
  weather: DerivedWeather;
  minutes: number | null;
  night: boolean;
  onOpen: () => void;
}

function DestinationPhoto({ regionId, weather, minutes, night, onOpen }: DestinationPhotoProps) {
  const { t, place } = useI18n();
  const region = place.region(regionId);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${region.name} · ${t.hero.showSpots}`}
      className="group relative block h-40 w-full overflow-hidden rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:h-48"
    >
      <PhotoImg photo={regionPhoto(regionId)} className="absolute inset-0 size-full transition duration-700 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/75 via-black/30 to-transparent" />
      <span className="absolute left-3 top-3 max-w-[calc(100%-4.25rem)] truncate rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-sky-700 backdrop-blur-sm">
        {t.home.destTitle}
      </span>
      <ArrowUpRight aria-hidden className="absolute right-3 top-3 size-8 rounded-full bg-white/85 p-1.5 text-slate-800" />
      <span className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-[#ffffff]">
        <span className="min-w-0">
          <span className="block truncate text-xl font-extrabold">{region.name}</span>
          <span className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium opacity-90">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            {region.direction}
            {minutes ? <> · {t.common.byCar(minutes)}</> : null}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <WeatherIcon weather={weather} night={night} className="size-7" colored={false} />
          <span className="text-2xl font-extrabold tabular-nums">{Math.round(weather.temp)}°</span>
        </span>
      </span>
    </button>
  );
}
