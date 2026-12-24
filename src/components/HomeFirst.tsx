import { Cctv, ChevronDown, Cloud, CloudRain, CloudSnow, Sun } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { SPOTS, driveMinutes, type Spot } from '../data/jeju';
import { spotPhoto } from '../data/photos';
import type { Recommendation } from '../lib/recommend';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import { assessVisit } from '../lib/nightLogic';
import { mixKinds, spotKind } from '../lib/variety';
import { SUITABILITY_EMOJI } from '../lib/styles';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel, suitabilityText } from '../i18n/labels';
import { FavoriteButton } from './FavoriteButton';
import { KakaoLink } from './KakaoRoute';
import { PhotoImg } from './PhotoImg';
import { PlaceName } from './PlaceName';
import { WeatherIcon } from './WeatherIcon';

interface HomeFirstProps {
  snapshot: WeatherSnapshot;
  plan: Recommendation;
  currentId: RegionId;
  night: boolean;
  now: Date;
  spotWeather: (spot: Spot) => DerivedWeather;
  onShowRegion: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
  more: boolean;
  onToggleMore: () => void;
}

const HOURS = 5;
const kstKey = (now: Date) => {
  const kst = new Date(now.getTime() + 9 * 3_600_000).toISOString();
  return `${kst.slice(0, 10).replaceAll('-', '')}${kst.slice(11, 13)}`;
};

/** 휴대폰 첫 화면: 지금 갈 곳 하나 · 다른 곳 3곳 · 시간별 날씨. 추천 점수는 ‘종합 추천’ 그대로 씁니다 */
export function HomeFirst({ snapshot, plan, currentId, night, now, spotWeather, onShowRegion, onOpenCctv, more, onToggleMore }: HomeFirstProps) {
  const { t, place } = useI18n();
  const target = plan.overall?.regionId ?? currentId;

  const rows = SPOTS.map((spot) => {
    const weather = spotWeather(spot);
    return { spot, weather, assessment: assessVisit(spot, weather, now), minutes: driveMinutes(currentId, spot.regionId) };
  });
  const rank = (row: (typeof rows)[number]) => SUITABILITY_RANK[row.assessment.level] * 1000 + row.minutes;
  const ranked = mixKinds([...rows].sort((a, b) => rank(a) - rank(b)), rank, (row) => spotKind(row.spot));
  const main = ranked.find((row) => row.spot.regionId === target) ?? ranked[0];
  if (!main) return null;
  // 사진이 없는 곳은 권역 사진을 같이 써서, 같은 그림이 겹치지 않는 곳만 고름
  const seen = new Set([spotPhoto(main.spot.id, main.spot.regionId).src]);
  const others = ranked
    .filter((row) => {
      if (row === main) return false;
      const { src } = spotPhoto(row.spot.id, row.spot.regionId);
      return !seen.has(src) && Boolean(seen.add(src));
    })
    .slice(0, 3);

  const regionId = main.spot.regionId;
  const from = kstKey(now);
  const hours = (snapshot.regions[regionId].hourly ?? [])
    .filter((h) => `${h.date}${String(h.hour).padStart(2, '0')}` > from)
    .slice(0, HOURS);

  return (
    <div className="space-y-4 md:hidden">
      <section className="relative overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-slate-100">
        <button
          type="button"
          onClick={() => onShowRegion(regionId)}
          aria-label={`${place.spotName(main.spot.id)} · ${t.hero.showSpots}`}
          className="relative block h-44 w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sky-500"
        >
          <PhotoImg photo={spotPhoto(main.spot.id, regionId)} className="absolute inset-0 size-full" />
        </button>
        <FavoriteButton id={`day:${main.spot.id}`} name={place.spotName(main.spot.id)} className="absolute right-2 top-2 size-11" />
        <div className="p-4">
          <p className="text-xs font-bold text-slate-500">
            {t.home.goNow} · {place.regionName(regionId)}
          </p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h2 className="min-w-0 text-xl font-extrabold leading-snug text-slate-900">
              <PlaceName name={place.spot(main.spot.id).name} korean={place.korean.spot(main.spot.id)} />
            </h2>
            <p className="flex shrink-0 items-center gap-1.5 text-3xl font-extrabold tabular-nums text-slate-900">
              <WeatherIcon weather={main.weather} night={night} className="size-9" />
              <span className="sr-only">{conditionLabel(main.weather, t)} </span>
              {Math.round(main.weather.temp)}°
            </p>
          </div>
          <p className="mt-1 text-xs font-bold text-slate-700">
            <span aria-hidden>{SUITABILITY_EMOJI[main.assessment.level]}</span> {suitabilityText(main.assessment, t)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <KakaoLink name={main.spot.name} position={main.spot.position} className="min-h-12" />
            <button
              type="button"
              onClick={() => onOpenCctv(regionId)}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-500 bg-white px-3 text-sm font-bold text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
              {t.hero.checkCctv}
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="others-title">
        <h2 id="others-title" className="text-base font-extrabold text-slate-900">
          {t.home.others}
        </h2>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {others.map(({ spot, weather }) => (
            <li key={spot.id}>
              <button
                type="button"
                onClick={() => onShowRegion(spot.regionId)}
                className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <span className="relative block h-20 w-full overflow-hidden rounded-2xl">
                  <PhotoImg photo={spotPhoto(spot.id, spot.regionId)} className="absolute inset-0 size-full" />
                  <span className="absolute bottom-1 right-1 rounded-full bg-white/90 px-1.5 text-xs font-extrabold text-slate-900">{Math.round(weather.temp)}°</span>
                </span>
                <span className="mt-1 line-clamp-2 block text-xs font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{place.spotName(spot.id)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {hours.length > 0 && (
        <ul aria-label={place.regionName(regionId)} className="flex justify-between rounded-3xl bg-white px-4 py-3 shadow-soft ring-1 ring-slate-100">
          {hours.map((h) => {
            const Icon = h.precipType === 'snow' ? CloudSnow : h.precipType !== 'none' ? CloudRain : h.sky === 'clear' ? Sun : Cloud;
            return (
              <li key={`${h.date}-${h.hour}`} className="flex flex-col items-center gap-1 text-xs tabular-nums text-slate-600">
                {h.hour}:00
                <Icon aria-hidden className={cn('size-6', Icon === Sun ? 'text-amber-500' : Icon === Cloud ? 'text-slate-500' : 'text-blue-600')} />
                <span className="font-extrabold text-slate-900">{h.temp === null ? '–' : `${Math.round(h.temp)}°`}</span>
                <span className="text-2xs text-blue-700">{h.pop === null || h.pop === undefined ? '' : `${h.pop}%`}</span>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        aria-expanded={more}
        onClick={onToggleMore}
        className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-300 bg-white text-sm font-bold text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        {more ? t.home.showLess : t.home.showMore}
        <ChevronDown aria-hidden className={cn('size-4 transition', more && 'rotate-180')} />
      </button>
    </div>
  );
}
