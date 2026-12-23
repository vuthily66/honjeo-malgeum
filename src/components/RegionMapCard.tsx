import { PlaceName, RegionLabel } from './PlaceName';
import { Car, Cctv, ChevronDown, MapPinned } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotAssessment, WeatherSnapshot } from '../types/weather';
import { driveMinutes, spotsOf, type Spot } from '../data/jeju';
import { SUITABILITY_RANK } from '../lib/weatherLogic';
import { mixKinds, spotKind } from '../lib/variety';
import { dayTarget, nightTarget, type BookTarget } from '../lib/booking';
import { useBooking } from '../hooks/useBooking';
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

const TOP = 6;

interface Item {
  id: string;
  name: string;
  korean: string;
  note: string | null;
  /** 누르면 열 상세 (날씨를 받지 못했으면 null) */
  target: BookTarget | null;
}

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

  const booking = useBooking();

  // 추천 관광지: 낮은 방문 적합도 순(같으면 분류를 번갈아), 밤은 영업·밤 날씨 순. 날씨가 없으면 이름만
  const nightSpots: Item[] =
    nightTrip && snapshot
      ? rankNightSpots(snapshot.regions, now, { currentId, regionId })
          .slice(0, TOP)
          .map(({ spot, weather: own, open: status }) => ({ id: spot.id, name: spot.name[lang], korean: place.korean.night(spot.id), note: openStatusText(status, t), target: nightTarget(spot, own) }))
      : [];
  // 다음 날 낮에 갈 곳은 지금 밤 날씨로 줄 세우지 않음
  const rankOf = (item: { assessment: SpotAssessment | null }) => (item.assessment && nightSpots.length === 0 ? SUITABILITY_RANK[item.assessment.level] : 0);
  // 밤 여행에서는 야간 관광지가 1~2곳뿐인 외곽 권역이 있어, 남는 자리에 낮에 가 볼 곳을 함께 보여 줌
  const daySpots: Item[] = mixKinds(
    spotsOf(regionId)
      .map((spot) => {
        const own = spotWeather(spot);
        return { spot, own, assessment: own && assessVisit(spot, own, now) };
      })
      .sort((a, b) => rankOf(a) - rankOf(b)),
    rankOf,
    ({ spot }) => spotKind(spot),
  )
    .slice(0, TOP - nightSpots.length)
    .map(({ spot, own, assessment }) => ({
      id: spot.id,
      name: place.spot(spot.id).name,
      korean: place.korean.spot(spot.id),
      note: nightSpots.length > 0 ? t.category[spot.category] : assessment && `${SUITABILITY_EMOJI[assessment.level]} ${suitabilityText(assessment, t)}`,
      target: own && dayTarget(spot, own),
    }));
  const groups = [
    { title: t.map.spotsHere, items: nightSpots.length > 0 ? nightSpots : daySpots },
    { title: t.courses.daySpots, items: nightSpots.length > 0 ? daySpots : [] },
  ].filter(({ items }) => items.length > 0);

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
          <span className="block font-extrabold leading-snug text-slate-900">
            <RegionLabel id={regionId} />
          </span>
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

        {groups.map(({ title, items }) => (
          <div key={title}>
            <h3 className="mt-3 text-sm font-extrabold text-slate-900">{title}</h3>
            <ul className="mt-1 divide-y divide-slate-100">
              {items.map(({ id, name: spotName, korean, note, target }) => {
                const line = (
                  <>
                    <span className="min-w-0 flex-1 font-semibold text-slate-800">
                      <PlaceName name={spotName} korean={korean} />
                    </span>
                    {note && <span className="text-xs font-semibold text-slate-600">{note}</span>}
                  </>
                );
                const row = 'flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 py-1.5 text-left text-sm';
                return (
                  <li key={id}>
                    {booking && target ? (
                      <button
                        type="button"
                        onClick={() => booking.open(target, 'info')}
                        className={cn(row, 'rounded-lg hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500')}
                      >
                        {line}
                      </button>
                    ) : (
                      <span className={row}>{line}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onShowDetail}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <MapPinned aria-hidden className="size-4 shrink-0" />
            {snapshot ? t.map.showDetail : t.detail.viewSpots(name)}
            {!nightTrip && ` (${spotsOf(regionId).length})`}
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
