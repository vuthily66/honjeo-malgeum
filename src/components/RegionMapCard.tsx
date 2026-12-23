import { Car, Cctv, ChevronDown, MapPinned } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { driveMinutes, spotsOf, type Spot } from '../data/jeju';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import { assessVisit, rankNightSpots } from '../lib/nightLogic';
import { openStatusText } from '../lib/nightText';
import { SUITABILITY_EMOJI, TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel, precipSummary, suitabilityText } from '../i18n/labels';
import type { RegionOption } from '../lib/recommend';
import { ArrivalLine } from './ArrivalInfo';
import { WeatherIcon } from './WeatherIcon';

const TOP = 3;

interface RegionMapCardProps {
  snapshot: WeatherSnapshot | null;
  regionId: RegionId;
  currentId: RegionId;
  now: Date;
  night: boolean;
  /** 🌙 밤 여행이면 야간 관광지를 추천 */
  nightTrip: boolean;
  open: boolean;
  onToggle: () => void;
  /** 이 권역에 도착할 때의 날씨 (홈 추천과 같은 계산) */
  outlook: Pick<RegionOption, 'arrival' | 'minutes'> | null;
  spotWeather: (spot: Spot) => DerivedWeather | null;
  onShowDetail: () => void;
  onOpenCctv: (id: RegionId) => void;
}

/** 지도 바로 아래: 고른 권역의 날씨 · 바람 · 이동 시간(추정) · 추천 관광지 · CCTV. 지도에서 권역을 누르면 펼쳐집니다 */
export function RegionMapCard({ snapshot, regionId, currentId, now, night, nightTrip, open, onToggle, outlook, spotWeather, onShowDetail, onOpenCctv }: RegionMapCardProps) {
  const { t, place, lang } = useI18n();
  const weather = snapshot?.regions[regionId] ?? null;
  const name = place.regionName(regionId);

  // 추천 관광지: 낮은 방문 적합도 순, 밤은 영업·밤 날씨 순. 날씨가 없으면 이름만
  const spots: Array<{ id: string; name: string; note: string | null }> =
    nightTrip && snapshot
      ? rankNightSpots(snapshot.regions, now, { currentId, regionId })
          .slice(0, TOP)
          .map(({ spot, open: status }) => ({ id: spot.id, name: spot.name[lang], note: openStatusText(status, t) }))
      : spotsOf(regionId)
          .map((spot) => {
            const own = spotWeather(spot);
            return { spot, assessment: own && assessVisit(spot, own, now) };
          })
          .sort((a, b) => (a.assessment && b.assessment ? SUITABILITY_RANK[a.assessment.level] - SUITABILITY_RANK[b.assessment.level] : 0))
          .slice(0, TOP)
          .map(({ spot, assessment }) => ({
            id: spot.id,
            name: place.spotName(spot.id),
            note: assessment && `${SUITABILITY_EMOJI[assessment.level]} ${suitabilityText(assessment, t)}`,
          }));

  return (
    <section aria-label={name} className="mt-3 rounded-2xl bg-white ring-1 ring-slate-200">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="region-map-card"
        onClick={onToggle}
        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
      >
        {weather && <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />}
        <span className="min-w-0 flex-1" aria-live="polite">
          <span className="block font-extrabold leading-snug text-slate-900">{name}</span>
          {weather ? (
            <span className={cn('block text-sm font-bold', TONE_STYLES[weather.tone].text)}>
              {conditionLabel(weather, t)} {round1(weather.temp)}°C
            </span>
          ) : (
            <span className="block text-sm font-semibold text-slate-500">{t.data.none}</span>
          )}
        </span>
        <ChevronDown aria-hidden className={cn('size-5 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>

      <div id="region-map-card" hidden={!open} className="border-t border-slate-100 px-4 pb-4 pt-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
          {weather && (
            <>
              <span>{t.weather.wind(round1(weather.windSpeed))}</span>
              <span>{precipSummary(weather, t)}</span>
            </>
          )}
          <span className="inline-flex items-center gap-1">
            <Car aria-hidden className="size-4 shrink-0 text-slate-400" />
            {regionId === currentId ? t.rec.here : t.common.byCar(driveMinutes(currentId, regionId))}
          </span>
        </p>
        {outlook && (
          <div className="mt-1.5">
            <ArrivalLine outlook={outlook} now={now} />
          </div>
        )}

        {spots.length > 0 && (
          <>
            <h3 className="mt-3 text-sm font-extrabold text-slate-900">{t.map.spotsHere}</h3>
            <ul className="mt-1 space-y-1">
              {spots.map((spot) => (
                <li key={spot.id} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="font-semibold text-slate-800">{spot.name}</span>
                  {spot.note && <span className="text-xs font-semibold text-slate-600">{spot.note}</span>}
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onShowDetail}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <MapPinned aria-hidden className="size-4 shrink-0" />
            {snapshot ? t.map.showDetail : t.detail.viewSpots(name)}
          </button>
          <button
            type="button"
            onClick={() => onOpenCctv(regionId)}
            className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-sky-500 bg-white px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
            {t.hero.checkCctv}
          </button>
        </div>
      </div>
    </section>
  );
}
