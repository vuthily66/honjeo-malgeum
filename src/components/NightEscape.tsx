import { OriginBar } from './OriginBar';
import { RegionLabel } from './PlaceName';
import { useId, useMemo, useState } from 'react';
import { ChevronDown, Crosshair, Info, Lightbulb, MoonStar, Store, Telescope, type LucideIcon } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import type { NightCategory } from '../data/nightSpots';
import { REGIONS } from '../data/jeju';
import { PriceTag, SpotActions, SpotFacts } from './SpotActions';
import { spotInfo } from '../data/spotInfo';
import { nightTarget } from '../lib/booking';
import { CardArrival } from './ArrivalInfo';
import { DirectionsMenu } from './DirectionsMenu';
import { rankNightSpots, type NightPick, type NightTag, type OpenStatus } from '../lib/nightLogic';
import { hoursText, openStatusText } from '../lib/nightText';
import { formatKstClock, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { WeatherIcon } from './WeatherIcon';
import { Swipe } from './Swipe';
import { SpotCardFrame, SpotWeather } from './SpotCardFrame';
import { PHOTOS, nightPhoto } from '../data/photos';

/* Tailwind가 찾을 수 있게 클래스는 통째로 적습니다 */
export const NIGHT_CATEGORY_STYLES: Record<NightCategory, { icon: LucideIcon; chip: string }> = {
  market: { icon: Store, chip: 'bg-orange-50 text-orange-700 ring-orange-200' },
  nightView: { icon: MoonStar, chip: 'bg-sky-50 text-sky-700 ring-sky-200' },
  lightPark: { icon: Lightbulb, chip: 'bg-violet-50 text-violet-700 ring-violet-200' },
  stars: { icon: Telescope, chip: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
};

const STATUS_STYLES: Record<OpenStatus, string> = {
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closingSoon: 'bg-amber-50 text-amber-800 ring-amber-300',
  beforeOpen: 'bg-slate-100 text-slate-600 ring-slate-200',
  closed: 'bg-slate-100 text-slate-500 ring-slate-200',
  always: 'bg-sky-50 text-sky-700 ring-sky-200',
};

const TAG_STYLES: Record<NightTag, string> = {
  rainPick: 'bg-blue-50 text-blue-700 ring-blue-200',
  rainIndoor: 'bg-rose-50 text-rose-700 ring-rose-200',
  starGood: 'bg-amber-50 text-amber-800 ring-amber-200',
  starPoor: 'bg-slate-100 text-slate-600 ring-slate-200',
  windWarn: 'bg-orange-50 text-orange-800 ring-orange-200',
  freezeWarn: 'bg-cyan-50 text-cyan-800 ring-cyan-200',
};

const CATEGORIES: readonly NightCategory[] = ['market', 'nightView', 'lightPark', 'stars'];

const HOME_TOP = 3;

interface NightEscapeProps {
  snapshot: WeatherSnapshot;
  currentId: RegionId;
  now: Date;
  /** 주면 그 권역만 보여 줌 (지도에서 고른 권역) — 없으면 섬 전체를 지금 가기 좋은 순으로 */
  regionId?: RegionId;
  /** 권역 버튼으로 바꿀 때 (지도 선택과 같은 상태를 바꿈) */
  onSelectRegion?: (id: RegionId) => void;
}

/** 🌙 밤 여행 모드: 영업 상태 + 밤 날씨로 정렬한 야간 관광지 카드 (섬 전체 또는 고른 권역) */
export function NightEscape({ snapshot, currentId, now, regionId, onSelectRegion }: NightEscapeProps) {
  const { t, place } = useI18n();
  const titleId = useId();
  const [filter, setFilter] = useState<NightCategory | 'all'>('all');
  // 영업 상태는 분 단위로 바뀌므로 now(1분마다 갱신)에 맞춰 다시 계산
  const picks = useMemo(
    () => rankNightSpots(snapshot.regions, now, { currentId, regionId }),
    [snapshot.regions, now, currentId, regionId],
  );
  const matched = filter === 'all' ? picks : picks.filter((pick) => pick.spot.category === filter);
  // 섬 전체(홈)에서는 3곳만 먼저 보여 주고 ‘더 보기’로 펼침
  const [expanded, setExpanded] = useState(false);
  const foldable = !regionId && matched.length > HOME_TOP;
  const shown = foldable && !expanded ? matched.slice(0, HOME_TOP) : matched;
  const regionWeather = regionId ? snapshot.regions[regionId] : null;

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      {/* 밤 색상표에서도 그대로 보이도록 고정 색(hex)을 씁니다 */}
      <div
        className="overflow-hidden rounded-3xl p-5 text-white shadow-soft ring-1 ring-[#312e81] sm:p-6"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 55%, #082f49 100%)' }}
      >
        <div className="flex items-start gap-3">
          <MoonStar aria-hidden className="mt-0.5 size-7 shrink-0 fill-[#fde68a]/40 text-[#fde68a]" />
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-xl font-extrabold tracking-tight sm:text-2xl">
              {regionId ? t.night.regionTitle(place.regionName(regionId)) : t.night.title}
            </h2>
            <p className="mt-1 text-sm text-white">{regionId ? t.night.regionHint : t.night.subtitle(formatKstClock(now))}</p>
          </div>
          {regionWeather && (
            <p className="shrink-0 text-right text-sm font-bold tabular-nums">
              <WeatherIcon weather={regionWeather} night colored={false} className="ml-auto block size-6 text-[#fde68a]" />
              {round1(regionWeather.temp)}°
              <span className="block text-2xs font-medium text-white/80">{t.night.feelsLike(round1(regionWeather.feelsLike))}</span>
            </p>
          )}
        </div>

        {/* 권역 바꾸기: 지도에서 고른 권역과 같은 상태 */}
        {regionId && onSelectRegion && (
          <div role="group" aria-label={t.night.regionHint} className="mt-4 flex gap-1.5 overflow-x-auto scrollbar-none">
            {REGIONS.map((region) => {
              const active = region.id === regionId;
              return (
                <button
                  key={region.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectRegion(region.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]',
                    active ? 'bg-[#ffffff] text-[#1e1b4b]' : 'bg-white/10 text-white hover:bg-white/20',
                  )}
                >
                  {region.id === currentId && <Crosshair aria-hidden className="size-3" />}
                  <RegionLabel id={region.id} className="text-2xs text-inherit! opacity-80" />
                </button>
              );
            })}
          </div>
        )}

        <div role="group" aria-label={t.night.title} className="mt-3 flex gap-1.5 overflow-x-auto scrollbar-none">
          {(['all', ...CATEGORIES] as const).map((id) => {
            const active = id === filter;
            const Icon = id === 'all' ? null : NIGHT_CATEGORY_STYLES[id].icon;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde68a]',
                  active ? 'bg-[#fcd34d] text-[#1e1b4b]' : 'bg-white/10 text-white hover:bg-white/20',
                )}
              >
                {Icon && <Icon aria-hidden className="size-3.5" />}
                {id === 'all' ? t.night.filterAll : t.night.categories[id]}
              </button>
            );
          })}
        </div>
      </div>

      <OriginBar />

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-500 ring-1 ring-slate-200">
          {picks.length === 0 ? t.night.regionEmpty : t.night.empty}
        </p>
      ) : (
        <Swipe
          key={`${regionId}-${filter}-${expanded}`}
          label={regionId ? t.night.regionTitle(place.regionName(regionId)) : t.night.title}
          itemClass="w-[88%]"
          bleed="-mx-4 px-4 scroll-px-4"
          gridClass={cn('sm:grid-cols-2 sm:gap-4', regionId ? 'xl:grid-cols-3' : 'lg:grid-cols-1')}
        >
          {shown.map((pick) => (
            <NightSpotCard key={pick.spot.id} pick={pick} />
          ))}
        </Swipe>
      )}

      {foldable && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-sky-300 bg-white px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:mx-auto sm:w-auto sm:px-8"
        >
          {expanded ? t.home.showLess : t.home.showMore}
          <ChevronDown aria-hidden className={cn('size-4 transition', expanded && 'rotate-180')} />
        </button>
      )}

      <p className="flex gap-2 text-xs leading-relaxed text-slate-500">
        <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        <span>
          {t.night.hoursNote} {(!regionId || regionId === 'hallasan') && t.night.hallasanNote}
        </span>
      </p>
    </section>
  );
}

function NightSpotCard({ pick }: { pick: NightPick }) {
  const { t, lang, place } = useI18n();
  const { spot, weather, open, tags } = pick;
  const category = NIGHT_CATEGORY_STYLES[spot.category];
  const target = nightTarget(spot, weather);
  const info = spotInfo(spot.id);

  return (
    <SpotCardFrame
      photo={nightPhoto(spot.id, spot.regionId)}
      // 밤 사진이 없으면 권역 낮 사진을 더 어둡게 덮어 씀
      photoShade={cn(
        'bg-linear-to-t from-[#0b1224]/85',
        PHOTOS[`night:${spot.id}`] ? 'to-[#0b1224]/10' : 'to-[#0b1224]/55 mix-blend-multiply',
      )}
      category={{ icon: category.icon, label: t.night.categories[spot.category], chip: category.chip }}
      badge={{ label: openStatusText(open, t), chip: STATUS_STYLES[open.status] }}
      favorite={`night:${spot.id}`}
      name={spot.name[lang]}
      korean={place.korean.night(spot.id)}
      subtitle={
        <>
          {place.regionName(spot.regionId)} · <span className="tabular-nums">{hoursText(spot.hours, t)}</span>
        </>
      }
      description={spot.note[lang]}
      dimmed={open.status === 'closed'}
      // 카카오맵·네이버는 한국어 이름으로
      actions={
        <SpotActions target={target}>
          <DirectionsMenu name={spot.name.ko} position={spot.position} compact />
        </SpotActions>
      }
    >
      <SpotFacts target={target} info={info} />
      <PriceTag target={target} info={info} />
      <SpotWeather weather={weather} night nightTrip />
      <CardArrival target={target} />

      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li key={tag} className={cn('rounded-full px-2.5 py-1 text-xs font-bold ring-1', TAG_STYLES[tag])}>
              {t.night.tags[tag]}
            </li>
          ))}
        </ul>
      )}
    </SpotCardFrame>
  );
}
