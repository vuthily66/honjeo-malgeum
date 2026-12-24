import { OriginBar } from './OriginBar';
import { useState, type ReactNode } from 'react';
import { LoaderCircle, LocateFixed, MapPin, Minimize2, PartyPopper, Star } from 'lucide-react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { CCTV_GROUPS, type CctvGroup, type JejuCctv } from '../data/jejuCctv';
import { locateRegion } from '../data/jejuGeo';
import { useI18n } from '../i18n/context';
import { TONE_ORDER, mapToneGradient } from '../lib/styles';

/** 지도 위 유리 단추 (밤 여행 색상표 전환을 받지 않도록 고정 색) */
const MAP_GLASS_DAY =
  'bg-linear-to-b from-[#ffffff]/90 to-[#e6f2ff]/65 text-[#1e293b] ring-1 ring-[#ffffff]/90 shadow-[0_6px_16px_-4px_rgba(6,47,79,0.55),inset_0_1px_0_rgba(255,255,255,0.95)]';
const MAP_GLASS_NIGHT =
  'bg-linear-to-b from-[#1e293b]/90 to-[#0f172a]/75 text-[#f1f5f9] ring-1 ring-[#ffffff]/25 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { ROUGH_M, type SunnyRoute } from '../lib/userLocation';
import { installPlatform } from '../lib/pwa';
import type { LocationProblem, UserLocation } from '../hooks/useUserLocation';
import { JejuMap, type JejuMapProps, type MapRoute } from './JejuMap';
import { SatelliteMap } from './SatelliteMap';
import { useKakaoMaps } from '../lib/kakaoMap';
import { DirectionsMenu } from './DirectionsMenu';
import { KakaoRoute } from './KakaoRoute';
import { REGIONS, SPOT_BY_ID, type Spot } from '../data/jeju';
import { DataTimes } from './DataTimes';
import type { RegionOption } from '../lib/recommend';
import { RegionMapCard } from './RegionMapCard';
import { NIGHT_CATEGORY_LIGHT } from '../lib/nightColors';
import {
  FESTIVAL_DAYS_AHEAD,
  FESTIVAL_PIN_DAYS,
  daysBetween,
  useFestivals,
  type Festival,
  type FestivalState,
} from '../services/festivals';
import { useFormat } from '../i18n/formatters';

interface MapSectionProps {
  /** 날씨를 받지 못했으면 null */
  snapshot: WeatherSnapshot | null;
  now: Date;
  selectedId: RegionId;
  currentId: RegionId;
  recommendedId: RegionId | null;
  route: MapRoute | null;
  night: boolean;
  onSelect: (id: RegionId) => void;
  onShowDetail: () => void;
  /** 지도에서 권역을 눌렀을 때: 그 권역 관광지 목록을 보여 줌 */
  onRegionPicked: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
  onOpenCamera: (cam: JejuCctv) => void;
  /** 고른 권역에 도착할 때의 날씨 */
  regionOutlook: RegionOption | null;
  spotWeather: (spot: Spot) => DerivedWeather | null;
  userLocation: UserLocation | null;
  locationProblem: LocationProblem | null;
  locating: boolean;
  sunnyRoute: SunnyRoute | null;
  /** 위치를 새로 확인 (지도 ⌖ 버튼). 내 위치를 찾았으면 true */
  onLocate: () => Promise<boolean>;
  /** 🌙 밤 여행 모드 */
  nightTrip?: boolean;
}

export function MapSection({
  snapshot,
  now,
  selectedId,
  currentId,
  recommendedId,
  route,
  night,
  onSelect,
  onShowDetail,
  onRegionPicked,
  onOpenCctv,
  onOpenCamera,
  regionOutlook,
  spotWeather,
  userLocation,
  locationProblem,
  locating,
  sunnyRoute,
  onLocate,
  nightTrip = false,
}: MapSectionProps) {
  const { t } = useI18n();
  // 지도에서 권역을 누르면 아래 카드가 펼쳐짐
  const [cardOpen, setCardOpen] = useState(false);
  const pickRegion = (id: RegionId) => {
    onSelect(id);
    setCardOpen(true);
    onRegionPicked(id);
  };
  const [zoomed, setZoomed] = useState(false);
  // CCTV 점은 지도가 복잡해지지 않게 켰을 때만
  const [cameraGroup, setCameraGroup] = useState<CctvGroup | 'all' | null>(null);
  const festivalState = useFestivals();
  const [festivalId, setFestivalId] = useState<string | null>(null);
  // 지도 핀: 진행 중이거나 2주 안에 시작하는 행사 (목록에서 고른 행사는 늘 표시)
  const festivalPins =
    festivalState.status === 'ready'
      ? festivalState.festivals.filter(
          (f) => f.position && (f.id === festivalId || daysBetween(festivalState.today, f.start) <= FESTIVAL_PIN_DAYS),
        )
      : [];
  const pickFestival = (festival: Festival) => {
    setFestivalId(festival.id);
    if (festival.region) onSelect(festival.region);
    // 지도 핀을 눌렀으면 아래 목록의 그 행사가 보이게
    window.setTimeout(
      () => document.getElementById(`festival-${festival.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      50,
    );
  };

  /** ⌖ 최신 GPS로 다시 찾고, 그 권역을 골라 내 위치를 가운데로 확대 */
  const recenter = async () => {
    setZoomed(await onLocate());
  };

  return (
    <div className="space-y-6">
    <section
      aria-labelledby="map-title"
      className="rounded-[2rem] bg-white p-4 shadow-soft ring-1 ring-slate-100 sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="map-title" className="text-lg font-extrabold text-slate-900">
            {t.map.title}
          </h2>
          <p className="text-sm text-slate-500">{t.map.hint}</p>
        </div>
        {snapshot ? (
          <DataTimes snapshot={snapshot} now={now} />
        ) : (
          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-800 ring-1 ring-orange-200">{t.data.none}</span>
        )}
      </header>

      {/* 지도 위 조작 버튼은 잘리지 않게 지도(overflow-hidden) 바깥 틀에 얹습니다 */}
      <div className="@container relative mt-4">
        <div className="overflow-hidden rounded-3xl shadow-[0_10px_30px_-12px_rgba(6,47,79,0.55)] ring-1 ring-[#0d5aa6]/20">
          <WeatherMap
            regions={snapshot?.regions ?? null}
            selectedId={selectedId}
            currentId={currentId}
            recommendedId={recommendedId}
            route={route}
            night={night}
            onSelect={pickRegion}
            userLocation={userLocation}
            sunnyRoute={sunnyRoute}
            zoomed={zoomed && userLocation !== null}
            nightTrip={nightTrip}
            festivals={festivalPins}
            selectedFestivalId={festivalId}
            onFestivalSelect={pickFestival}
            onOpenCamera={onOpenCamera}
            cameraGroup={cameraGroup}
            onToggleCameras={() => setCameraGroup(cameraGroup ? null : 'all')}
          />
        </div>

        <div className="absolute bottom-[6.2%] right-[1.3%] z-50 flex flex-col items-center gap-2">
          {zoomed && userLocation && (
            <MapButton nightTrip={nightTrip} label={t.map.zoomOut} onClick={() => setZoomed(false)}>
              <Minimize2 aria-hidden className="size-5" />
            </MapButton>
          )}
          <MapButton
            nightTrip={nightTrip}
            label={t.map.recenter}
            onClick={recenter}
            busy={locating}
            active={userLocation !== null}
          >
            {locating ? (
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
            ) : (
              <LocateFixed aria-hidden className="size-5" />
            )}
          </MapButton>
        </div>
      </div>

      {cameraGroup && (
        <div role="group" aria-label={t.cctvTab.regions} className="mt-3 flex flex-wrap gap-1.5">
          {(['all', ...CCTV_GROUPS] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === cameraGroup}
              onClick={() => setCameraGroup(id)}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-bold ring-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                id === cameraGroup ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200',
              )}
            >
              {id === 'all' ? t.cctvTab.all : t.cctvTab.groups[id]}
            </button>
          ))}
        </div>
      )}

      {/* 낮 여행은 아래 지역 목록과 내용이 겹쳐서 빼고, 야간 관광지를 추천하는 밤 여행에서만 보여 줌 */}
      {nightTrip && (
        <RegionMapCard
          snapshot={snapshot}
          regionId={selectedId}
          currentId={currentId}
          now={now}
          night={night}
          nightTrip={nightTrip}
          open={cardOpen}
          onToggle={() => setCardOpen(!cardOpen)}
          outlook={regionOutlook}
          spotWeather={spotWeather}
          onShowDetail={onShowDetail}
          onOpenCctv={onOpenCctv}
        />
      )}

      <MyLocationPanel hasWeather={snapshot !== null} location={userLocation} problem={locationProblem} sunnyRoute={sunnyRoute} locating={locating} onLocate={recenter} />

      <MapLegend showMe={userLocation !== null} showRoute={route !== null} nightTrip={nightTrip} showFestivals={festivalPins.length > 0} />
    </section>

      {/* 행사·축제: 지도와 따로 */}
      <FestivalList
        state={festivalState}
        regionId={selectedId}
        selectedId={festivalId}
        onPick={pickFestival}
        onSelectRegion={onSelect}
      />
    </div>
  );
}

/** 카카오맵(위성·일반). 키가 없거나 불러오지 못하면 그림 지도 */
function WeatherMap(props: JejuMapProps) {
  const kakao = useKakaoMaps();
  if (kakao === 'ready') return <SatelliteMap {...props} />;
  if (kakao !== 'loading') return <JejuMap {...props} />;
  return (
    <div className="grid aspect-[6/5] min-h-68 w-full place-items-center bg-[#16324a] text-[#ffffff]/80 sm:aspect-[1635/962]">
      <LoaderCircle aria-hidden className="size-6 animate-spin" />
    </div>
  );
}

/* ───────── 지도 모서리 둥근 버튼 ───────── */

function MapButton({
  label,
  onClick,
  busy = false,
  active = false,
  nightTrip = false,
  children,
}: {
  nightTrip?: boolean;
  label: string;
  onClick: () => void;
  busy?: boolean;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={label}
      title={label}
      aria-busy={busy}
      className={cn(
        'grid size-[max(40px,11.2cqw)] place-items-center rounded-full backdrop-blur-md transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-80 [&>svg]:size-[max(20px,4.8cqw)]',
        nightTrip ? MAP_GLASS_NIGHT : MAP_GLASS_DAY,
        active && 'text-[#2563EB]!',
      )}
    >
      {children}
    </button>
  );
}


/* ───────── 지도 아래: 내 위치 → 가장 가까운 맑은 곳 ───────── */

function MyLocationPanel({
  location,
  problem,
  sunnyRoute,
  hasWeather,
  locating,
  onLocate,
}: {
  hasWeather: boolean;
  location: UserLocation | null;
  problem: LocationProblem | null;
  sunnyRoute: SunnyRoute | null;
  locating: boolean;
  onLocate: () => void;
}) {
  const { t, place } = useI18n();

  if (!location) {
    return (
      <div
        className={cn(
          'mt-3 flex flex-col gap-2 rounded-2xl px-4 py-3 ring-1 sm:flex-row sm:items-center',
          problem ? 'bg-amber-50 ring-amber-200' : 'bg-blue-50 ring-blue-100',
        )}
      >
        <div className="flex-1 text-sm text-slate-600" aria-live="polite">
          {problem ? (
            <>
              <p className="font-bold text-amber-900">{t.dashboard.gpsProblem[problem]}</p>
              {(problem === 'denied' || problem === 'rough') && (
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{t.map.permissionSteps[installPlatform()]}</p>
              )}
            </>
          ) : (
            t.map.idle
          )}
        </div>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-busy={locating}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-70"
        >
          {locating && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {locating ? t.dashboard.locating : problem ? t.map.retry : t.map.showMe}
        </button>
      </div>
    );
  }

  const region = locateRegion(location.position);
  const rough = location.accuracy > ROUGH_M;

  return (
    <div className="mt-3 rounded-2xl bg-blue-50 px-4 py-3 ring-1 ring-blue-100" aria-live="polite">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[#ef4444] ring-2 ring-red-200" />
        <span className="font-extrabold text-slate-900">{t.map.me}</span>
        {region && <span className="font-semibold text-slate-700">{place.regionName(region)}</span>}
        {!rough && (
          <span className="text-xs text-slate-500">{t.map.accuracy(Math.round(location.accuracy))}</span>
        )}
      </p>
      {rough && <p className="mt-1 text-xs text-amber-700">{t.map.roughHint(Math.round(location.accuracy / 1000))}</p>}

      <div className="mt-2 flex flex-col gap-2 border-t border-blue-100 pt-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-500">{t.map.nearestTitle}</p>
          <p className="font-extrabold text-slate-900">
            {sunnyRoute
              ? t.map.nearestLine({
                  spot: place.spotName(sunnyRoute.spot.id),
                  km: round1(sunnyRoute.km),
                  minutes: sunnyRoute.minutes,
                })
              : hasWeather
                ? t.map.noSunny
                : t.data.none}
          </p>
          {sunnyRoute?.dark && (
            <p className="mt-0.5 text-xs font-semibold text-indigo-800">
              🌙 {t.suitability.dark} · {t.assess.afterDark()}
            </p>
          )}
        </div>
        {sunnyRoute && (
          <div className="flex flex-wrap items-center gap-2">
            {/* 카카오·네이버 검색은 한국어 이름이 정확함 */}
            <KakaoRoute name={SPOT_BY_ID[sunnyRoute.spot.id].name} position={sunnyRoute.spot.position} from={location} />
            <DirectionsMenu name={SPOT_BY_ID[sunnyRoute.spot.id].name} position={sunnyRoute.spot.position} />
            <OriginBar className="w-full" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────── 지도 아래: 고른 권역의 행사·축제 ───────── */

function FestivalList({
  state,
  regionId,
  selectedId,
  onPick,
  onSelectRegion,
}: {
  state: FestivalState;
  regionId: RegionId;
  selectedId: string | null;
  onPick: (festival: Festival) => void;
  onSelectRegion: (id: RegionId) => void;
}) {
  const { t, lang, place } = useI18n();
  const fmt = useFormat();
  // 자료를 못 받았으면(키 없음·활용신청 전) 칸을 숨기고, 받았는데 한 달 안에 제주 행사가 없으면 없다고 알려 줌
  if (state.status !== 'ready') return null;
  const none = state.festivals.length === 0;

  const here = state.festivals.filter((f) => f.region === regionId);
  const others = REGIONS.map((region) => ({
    id: region.id,
    count: state.festivals.filter((f) => f.region === region.id).length,
  })).filter((entry) => entry.id !== regionId && entry.count > 0);

  const badge = (festival: Festival) => {
    if (festival.start <= state.today) return festival.end === state.today ? t.festival.endsToday : t.festival.ongoing;
    return t.festival.startsIn(daysBetween(state.today, festival.start));
  };
  const dates = (festival: Festival) =>
    festival.start === festival.end ? fmt.day(festival.start) : `${fmt.day(festival.start)} – ${fmt.day(festival.end)}`;

  return (
    <section aria-labelledby="festival-title" className="rounded-3xl bg-pink-50/70 px-4 py-4 ring-1 ring-pink-100 sm:px-5">
      <h3 id="festival-title" className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
        <span aria-hidden className="grid size-5 place-items-center rounded-full bg-[#db2777] text-[#ffffff]">
          <PartyPopper className="size-3" strokeWidth={2.6} />
        </span>
        {none ? t.festival.legend : t.festival.title(place.regionName(regionId))}
        {here.length > 0 && <span className="font-bold text-pink-700">{here.length}</span>}
      </h3>

      {here.length === 0 ? (
        <p className="mt-1.5 text-sm text-slate-600">
          {none ? t.festival.noneAnywhere(FESTIVAL_DAYS_AHEAD) : t.festival.noneHere(FESTIVAL_DAYS_AHEAD)}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {here.map((festival) => {
            const active = festival.id === selectedId;
            const ongoing = festival.start <= state.today;
            return (
              <li
                key={festival.id}
                id={`festival-${festival.id}`}
                className={cn(
                  'scroll-mt-24 rounded-xl bg-white px-3 py-2 ring-1 transition',
                  active ? 'ring-2 ring-pink-400' : 'ring-pink-100',
                )}
              >
                <button
                  type="button"
                  onClick={() => onPick(festival)}
                  aria-pressed={active}
                  className="flex w-full items-start gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug text-slate-900">{festival.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {dates(festival)}
                      {festival.address && <> · {festival.address}</>}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-xs font-bold',
                      ongoing ? 'bg-pink-600 text-white' : 'bg-pink-100 text-pink-700',
                    )}
                  >
                    {badge(festival)}
                  </span>
                </button>
                {active && festival.position && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <DirectionsMenu name={festival.title} position={festival.position} compact />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {others.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500">{t.festival.elsewhere}</span>
          {others.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectRegion(entry.id)}
              className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-pink-200 transition hover:bg-pink-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
            >
              {place.regionName(entry.id)} <span className="text-pink-700">{entry.count}</span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-2 text-2xs leading-snug text-slate-500">
        {t.festival.source}
        {lang !== 'ko' && !none && <> {t.festival.koreanNames}</>}
      </p>
    </section>
  );
}

function MapLegend({
  showMe = false,
  showRoute = false,
  nightTrip = false,
  showFestivals = false,
}: {
  showMe?: boolean;
  showRoute?: boolean;
  nightTrip?: boolean;
  showFestivals?: boolean;
}) {
  const { t } = useI18n();
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {TONE_ORDER.map((tone) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-sm ring-1 ring-slate-900/10" style={{ background: mapToneGradient(tone) }} />
          {t.weather.tone[tone]}
        </li>
      ))}
      {showMe ? (
        <>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-full border-2 border-[#ffffff] bg-[#ef4444] shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
            {t.map.legendMe}
          </li>
          <li className="flex items-center gap-1.5">
            <svg aria-hidden width="28" height="8" viewBox="0 0 28 8">
              <line x1="2" y1="4" x2="26" y2="4" stroke="#0f172a" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
              <line x1="3" y1="4" x2="25" y2="4" stroke="#ffffff" strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round" />
            </svg>
            {t.map.legendMyRoute}
          </li>
        </>
      ) : (
        <>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="grid size-4 place-items-center rounded-full bg-[#2563eb] text-[#ffffff]">
            <MapPin className="size-2.5" strokeWidth={3} />
          </span>
          {t.map.pinCurrent}
        </li>
        {showRoute && (<>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="grid size-4 place-items-center rounded-full bg-[#d97706] text-[#ffffff]">
            <Star className="size-2.5 fill-current" />
          </span>
          {t.map.pinRecommended}
        </li>
        <li className="flex items-center gap-1.5">
          <svg aria-hidden width="28" height="8" viewBox="0 0 28 8">
            <line x1="2" y1="4" x2="26" y2="4" stroke="#0f172a" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
            <line x1="3" y1="4" x2="25" y2="4" stroke="#ffffff" strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round" />
          </svg>
          {t.map.legendRoute}
        </li>
        </>)}
        </>
      )}
      {showFestivals && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="grid size-4 place-items-center rounded-full bg-[#db2777] text-[#ffffff] ring-1 ring-[#ffffff]">
            <PartyPopper className="size-2.5" strokeWidth={2.6} />
          </span>
          {t.festival.legend}
        </li>
      )}
      {nightTrip && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="flex -space-x-1">
            {Object.values(NIGHT_CATEGORY_LIGHT).map((color) => (
              <span key={color} className="size-2.5 rounded-full ring-1 ring-slate-900/40" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
            ))}
          </span>
          {t.night.mapLegend}
        </li>
      )}
    </ul>
  );
}
