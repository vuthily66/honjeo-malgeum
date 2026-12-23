import { useState, type ReactNode } from 'react';
import { ArrowUpRight, Cctv, ChevronDown, Clock3, LoaderCircle, MapPin, MapPinned, Moon } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS } from '../data/jeju';
import type { RecommendReason, Recommendation } from '../lib/recommend';
import { PICK_ROLES, arrivalText, tagText, type PickRole } from '../lib/recommendText';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { fill } from '../i18n/rich';
import { WeatherIcon } from './WeatherIcon';
import { WeatherChips } from './WeatherChips';
import { DataTimes } from './DataTimes';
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
  /** ③ 지역 목록: 휴대폰은 추천 아래, 넓은 화면은 지금 날씨 아래(왼쪽 칸) */
  children: ReactNode;
}

const CARD = 'min-w-0 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-100 sm:p-5';

/** 홈 ① 지금 계신 곳의 날씨 · ② 추천 3가지 */
export function HeroEscape({ snapshot, currentId, onCurrentChange, plan, now, night, locating, onLocate, onShowSpots, onOpenCctv, children }: HeroEscapeProps) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<PickRole>('overall');
  const roles = PICK_ROLES.filter((item) => plan[item]);
  const role = roles.includes(picked) ? picked : roles[0];
  const pick = role ? plan[role] : null;
  const targetId = pick?.regionId ?? currentId;
  const arrival = pick && arrivalText(pick, t, now);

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
        <h2 id="hero-title" className="text-lg font-extrabold leading-snug tracking-tight text-slate-900 sm:text-xl">
          <HeroMessage plan={plan} currentId={currentId} />
        </h2>

        {/* 추천 3가지: 탭을 누르면 아래 카드 하나만 바뀜 */}
        {roles.length > 1 && (
          <div role="group" aria-label={t.rec.title} className="mt-3 flex gap-1 rounded-2xl bg-slate-100 p-1">
            {roles.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === role}
                onClick={() => setPicked(item)}
                className={cn(
                  'min-h-10 min-w-0 flex-1 rounded-xl px-1 py-1.5 text-xs font-bold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:text-sm',
                  item === role ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {t.rec.tabs[item]}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3">
          <DestinationPhoto
            regionId={targetId}
            weather={snapshot.regions[targetId]}
            minutes={pick?.minutes || null}
            night={night}
            onOpen={() => onShowSpots(targetId)}
          />
        </div>

        <ul className="mt-3 flex flex-wrap gap-1.5">
          {plan.noneClear && <Tag>☁️ {t.rec.noneClear}</Tag>}
          {pick?.reasons.map((reason) => (
            <Tag key={reason.code} warn={WARN.has(reason.code)}>
              {REASON_EMOJI[reason.code]} {tagText(reason, t)}
            </Tag>
          ))}
        </ul>
        {arrival && (
          <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold leading-snug text-slate-700">
            <Clock3 aria-hidden className="mt-px size-3.5 shrink-0 text-sky-600" />
            {arrival}
          </p>
        )}
        {night && (
          <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold leading-snug text-slate-600">
            <Moon aria-hidden className="mt-px size-3.5 shrink-0 text-indigo-400" />
            {t.hero.night}
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onShowSpots(targetId)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-sky-600 px-3 py-2 text-center text-sm font-bold leading-tight text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <MapPinned aria-hidden className="size-4 shrink-0" />
            {t.hero.showSpots}
          </button>
          <button
            type="button"
            onClick={() => onOpenCctv(targetId)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-500 bg-white px-3 py-2 text-center text-sm font-bold leading-tight text-sky-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
            {t.hero.checkCctv}
          </button>
        </div>
        {role === 'overall' && <p className="mt-2 text-2xs text-slate-500">{t.rec.basis}</p>}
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
      <label htmlFor="current-region" className="sr-only">
        {t.hero.whereAreYou}
      </label>
      {place.korean.region(currentId) && (
        <p lang="ko" className="-mt-1 mb-1 text-xs font-medium text-slate-500">
          {place.korean.region(currentId)}
        </p>
      )}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <select
            id="current-region"
            value={currentId}
            onChange={(event) => onCurrentChange(event.target.value as RegionId)}
            className="w-full appearance-none truncate rounded-full border-[1.5px] border-sky-300 bg-white py-2 pl-4 pr-9 text-sm font-bold text-slate-800 transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            {REGIONS.map((region) => (
              <option key={region.id} value={region.id}>
                {place.region(region.id).name}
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
          className="inline-flex min-h-10 max-w-[50%] shrink-0 items-center gap-1.5 rounded-full bg-sky-50 px-3 py-2 leading-tight text-sm font-bold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-70"
        >
          {locating && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {locating ? t.dashboard.locating : t.hero.locate}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <WeatherIcon weather={weather} night={night} className="size-11 shrink-0" />
        <p className="text-3xl font-extrabold leading-none tabular-nums text-slate-900">{round1(weather.temp)}°</p>
        <p className={cn('min-w-0 flex-1 text-lg font-extrabold leading-snug', TONE_STYLES[weather.tone].text)}>{conditionLabel(weather, t)}</p>
      </div>
      <WeatherChips weather={weather} className="mt-3" />
      <DataTimes snapshot={snapshot} now={now} className="mt-2" />
    </section>
  );
}

/* ───────── ② 추천 제목과 이유 뱃지 ───────── */

const REASON_EMOJI: Record<RecommendReason['code'], string> = {
  clearNow: '☀️',
  clearestNow: '⛅',
  clearAtArrival: '☀️',
  dryAtArrival: '✅',
  dryLater: '✅',
  closest: '🚗',
  hereOk: '✅',
  cold: '🧥',
  noForecast: 'ℹ️',
  badAtArrival: '⚠️',
  calm: '🍃',
  breezy: '💨',
  rainLater: '☔',
  popLater: '☔',
};
const WARN: ReadonlySet<RecommendReason['code']> = new Set(['cold', 'noForecast', 'badAtArrival', 'rainLater', 'popLater']);

function Tag({ warn = false, children }: { warn?: boolean; children: ReactNode }) {
  return (
    <li
      className={cn(
        'rounded-full px-2.5 py-1 text-xs font-bold leading-snug ring-1',
        warn ? 'bg-orange-50 text-orange-800 ring-orange-200' : 'bg-slate-50 text-slate-700 ring-slate-200',
      )}
    >
      {children}
    </li>
  );
}

function Em({ tone, children }: { tone: WeatherTone; children: ReactNode }) {
  const color = tone === 'sunny' ? 'text-amber-600' : tone === 'rainy' ? 'text-blue-700' : 'text-sky-700';
  return <strong className={cn('font-extrabold', color)}>{children}</strong>;
}

/** 종합 추천을 한 줄로. 날씨·이동 시간·이유는 아래 사진과 뱃지에 있음 */
function HeroMessage({ plan, currentId }: { plan: Recommendation; currentId: RegionId }) {
  const { t, place } = useI18n();
  if (plan.kind === 'none') return <>{plan.allRainy ? t.hero.allRainy : t.rec.noneVisitable}</>;
  const target = plan.primary ?? plan.current;
  const name = place.regionName(plan.primary?.regionId ?? currentId);
  return fill(t.hero.title[plan.kind](name), { dest: <Em tone={target.weather.tone}>{name}</Em> });
}

/* ───────── 추천 지역 사진 ───────── */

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
      className="group relative block h-36 w-full overflow-hidden rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:h-48"
    >
      <PhotoImg photo={regionPhoto(regionId)} className="absolute inset-0 size-full transition duration-700 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/75 via-black/30 to-transparent" />
      <span className={cn('absolute left-3 top-3 max-w-[calc(100%-4.25rem)] truncate rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold', TONE_STYLES[weather.tone].text)}>
        {conditionLabel(weather, t)}
      </span>
      <ArrowUpRight aria-hidden className="absolute right-3 top-3 size-8 rounded-full bg-white/85 p-1.5 text-slate-800" />
      <span className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-[#ffffff]">
        <span className="min-w-0">
          <span className="block truncate text-xl font-extrabold">{region.name}</span>
          {place.korean.region(regionId) && <span lang="ko" className="block text-xs font-semibold opacity-90">{place.korean.region(regionId)}</span>}
          <span className="mt-0.5 flex items-center gap-1 text-xs font-medium leading-tight opacity-90">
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
