import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS, REGION_BY_ID, SPOTS, SPOT_BY_ID, type Spot } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import type { JejuCctv } from '../data/jejuCctv';
import { haversineKm } from '../services/weatherApi';
import { isNightAt } from '../lib/weatherLogic';
import { getStartRegion } from '../lib/startRegion';
import { pickDefaultCurrentRegion, recommend } from '../lib/recommend';
import { spotOutlook } from '../lib/spotForecast';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useNow } from '../hooks/useNow';
import type { TripMode } from '../hooks/useTripMode';
import { NightEscape } from './NightEscape';
import { HomeGreeting } from './HomeIntro';
import { HomeFirst } from './HomeFirst';
import { PlaceSearch, favoriteName } from './PlaceSearch';
import { AlertAsk } from './AlertAsk';
import { AlertToast, CHANGE_EMOJI, ChangesModal, FavoritesSheet } from './FavoritesSheet';
import { useWeatherAlerts, type PlaceChange } from '../hooks/useWeatherAlerts';
import { usePushSync } from '../hooks/usePushSync';
import { pushAvailable } from '../lib/push';
import { nightSpot, type SearchHit } from '../lib/search';
import { useAlertSettings, useFavorites } from '../lib/favorites';
import { showNotification } from '../lib/notify';
import { SpotShowcase } from './SpotShowcase';
import { useSpotWeather } from '../hooks/useSpotWeather';
import { HeroEscape } from './HeroEscape';
import { MapSection } from './MapSection';
import { RegionList } from './RegionList';
import { SpotPlainList } from './SpotPlainList';
import { SpotDetailPanel } from './SpotDetailPanel';
import { CctvModal, type CctvTarget } from './CctvModal';
import { CourseSection } from './CourseSection';
import { CctvTab } from './CctvTab';
import { InstallCard } from './InstallCard';
import { Toast } from './StatusPanels';
import { ChatAssistant } from './ChatAssistant';
import type { AppTab } from './BottomNav';
import type { UserLocation, useUserLocation } from '../hooks/useUserLocation';
import { nearestSunnySpot } from '../lib/userLocation';
import { BookingContext, type BookingApi, type BookingTab } from '../hooks/useBooking';
import { dayTarget, nightTarget, type BookTarget } from '../lib/booking';
import { useTickets } from '../lib/tickets';
import { BookingSheet } from './BookingSheet';
import { TicketWallet } from './TicketWallet';
import { CommunityTab } from './CommunityTab';
import { DEMO } from '../lib/demo';
import { useCommunity } from '../lib/community';
import { adjustSnapshot, adjustSpot, myActiveReports } from '../lib/weatherAdjust';
import { useHereWeather } from '../hooks/useHereWeather';
import { AccuracyBar } from './WeatherAccuracy';

function toCctvTarget(spot: Spot, weather: DerivedWeather | null, preferCctvId?: string): CctvTarget {
  return {
    key: `${spot.id}-${weather?.observedAt ?? 'none'}-${preferCctvId ?? ''}`,
    spotId: spot.id,
    regionId: spot.regionId,
    category: spot.category,
    lat: spot.position[0],
    lng: spot.position[1],
    weather,
    preferCctvId,
  };
}

/** 카메라에서 가장 가까운 관광지 (CCTV 창의 수치·판정 기준점) */
function nearestSpot(cam: JejuCctv): Spot {
  const [lat, lng] = cam.position;
  return SPOTS.reduce((best, spot) =>
    haversineKm(lat, lng, spot.position[0], spot.position[1]) < haversineKm(lat, lng, best.position[0], best.position[1])
      ? spot
      : best,
  );
}

interface DashboardProps {
  /** 아직 받지 못했거나 실패했으면 null: 지도·CCTV·커뮤니티는 날씨 없이 열립니다 */
  snapshot: WeatherSnapshot | null;
  /** 날씨가 없을 때 날씨 자리에 보여 줄 안내 */
  weatherFallback: ReactNode;
  /** 모바일 하단 탭 (데스크톱에서는 모든 구역을 한 화면에 보여 줍니다) */
  tab: AppTab;
  onTabChange: (tab: AppTab) => void;
  chatOpen: boolean;
  onChatOpenChange: (open: boolean) => void;
  /** 사용자 GPS 위치 (App에서 한 번만 만들어 넘김) */
  userLocation: ReturnType<typeof useUserLocation>;
  /** ☀️ 낮 여행 / 🌙 밤 여행 */
  tripMode: TripMode;
}

/** 스냅샷 한 벌로 그리는 메인 화면 (데이터 모드가 바뀌면 key로 새로 마운트되어 선택 상태가 초기화됩니다) */
export function Dashboard({ snapshot: baseSnapshot, tab, onTabChange, chatOpen, onChatOpenChange, userLocation, tripMode, weatherFallback }: DashboardProps) {
  const { t, place, lang } = useI18n();
  const now = useNow(60_000);
  const night = isNightAt(now);

  // 직접 고른 ‘현재 위치’는 고를 당시의 GPS 권역(under)과 함께 기억: GPS 권역이 바뀌면 GPS가 우선
  const [pickedCurrent, setPickedCurrent] = useState<{ id: RegionId; under: RegionId | null } | null>(null);
  const [pickedSelected, setPickedSelected] = useState<RegionId | null>(getStartRegion);
  const [cctvTarget, setCctvTarget] = useState<CctvTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // 홈 검색창 → AI 도우미 질문
  const [question, setQuestion] = useState<{ id: number; text: string } | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  // 휴대폰 홈에서 접어 둔 자세한 추천·관광지
  const [homeMore, setHomeMore] = useState(false);
  const walletRef = useRef<HTMLDivElement>(null);
  // 관광지 상세·할인 티켓 예매 시트
  const [booking, setBooking] = useState<{ target: BookTarget; tab: BookingTab; key: number } | null>(null);
  const tickets = useTickets();
  // 찜한 곳과 날씨 변동 알림
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [alertToast, setAlertToast] = useState<{ changes: PlaceChange[]; example: boolean } | null>(null);
  const [alertModal, setAlertModal] = useState<{ changes: PlaceChange[]; example: boolean } | null>(null);
  const favorites = useFavorites();
  const { system: systemAlerts, push: pushAlerts } = useAlertSettings();
  const news = useWeatherAlerts(baseSnapshot);
  usePushSync(lang, (key) => favoriteName(key, place));

  // 날씨 정확도 보정: 내 최근 제보(1시간) > 내 GPS 위치 격자 실황 > 권역 대표값
  const { location, problem, locating, locate: locateUser } = userLocation;
  const gpsRegion = location ? locateRegion(location.position) : null;
  const community = useCommunity();
  const myReports = useMemo(() => myActiveReports(community.reports, now), [community.reports, now]);
  const hereWeather = useHereWeather(location, baseSnapshot !== null, baseSnapshot?.fetchedAt ?? '');
  const snapshot = useMemo(
    () =>
      baseSnapshot && adjustSnapshot(baseSnapshot, {
        reports: myReports,
        here: hereWeather && gpsRegion ? { regionId: gpsRegion, weather: hereWeather } : null,
      }),
    [baseSnapshot, myReports, hereWeather, gpsRegion],
  );

  // 기본 ‘현재 위치’: 비·강풍 권역 중 맑은 곳까지 가장 빨리 빠져나갈 수 있는 곳
  const defaultCurrent = useMemo(
    () => (snapshot ? pickDefaultCurrentRegion(snapshot.regions, now) : REGIONS[0].id),
    // 시간이 흘러 화면 속 ‘현재 위치’가 저절로 바뀌지 않게 날씨를 새로 받을 때만 다시 고릅니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot],
  );
  // GPS 위치가 속한 권역이 자동으로 ‘현재 위치’가 됩니다 (gpsRegion은 위에서 계산)
  const manualCurrent = pickedCurrent && pickedCurrent.under === gpsRegion ? pickedCurrent.id : null;
  const currentId = manualCurrent ?? gpsRegion ?? defaultCurrent;
  // 홈·지도·AI 가이드가 모두 이 추천 하나를 씁니다
  const plan = useMemo(() => (snapshot ? recommend(currentId, snapshot.regions, now) : null), [currentId, snapshot, now]);
  const recommendedId = plan?.primary?.regionId ?? null;
  const selectedId = pickedSelected ?? recommendedId ?? currentId;
  const { spots: rawSpots, loading } = useSpotWeather(selectedId, baseSnapshot);
  // 관광지 날씨에도 그 권역의 내 제보를 적용
  const spots = useMemo(
    () =>
      rawSpots
        ? Object.fromEntries(
            Object.entries(rawSpots).map(([id, weather]) => [id, SPOT_BY_ID[id] ? adjustSpot(weather, SPOT_BY_ID[id].regionId, myReports) : weather]),
          )
        : rawSpots,
    [rawSpots, myReports],
  );

  /** 모바일에서 지금 탭이 아니면 숨김 (md 이상은 항상 보임) */
  const onTab = (target: AppTab) => (tab === target ? '' : 'hidden md:block');

  const scrollToDetail = useCallback(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      detailRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }),
    );
  }, []);

  const changeCurrent = (id: RegionId) => {
    setPickedCurrent({ id, under: gpsRegion });
    setPickedSelected(null); // 새 출발지 기준 추천 권역을 다시 보여줌
  };

  /** 권역 관광지 보기 — 모바일에서는 ‘제주 지도’ 탭으로 넘어가 관광지 목록을 펼칩니다 */
  const showRegion = (id: RegionId) => {
    setPickedSelected(id);
    if (tab !== 'map') onTabChange('map');
    scrollToDetail();
  };

  const spotWeather = (spot: Spot): DerivedWeather | null =>
    spots?.[spot.id] ?? (snapshot ? { ...snapshot.regions[spot.regionId], approximate: true } : null);

  const openSpotCctv = (spot: Spot, weather: DerivedWeather | null) => setCctvTarget(toCctvTarget(spot, weather));

  const openRegionCctv = (id: RegionId) => {
    const spot = SPOT_BY_ID[REGION_BY_ID[id].cctvSpotId];
    openSpotCctv(spot, spotWeather(spot));
  };

  /** CCTV 탭에서 고른 카메라를 첫 화면으로 여는 CCTV 창 */
  const openCamera = (cam: JejuCctv) => {
    const spot = nearestSpot(cam);
    setCctvTarget(toCctvTarget(spot, spotWeather(spot), `jeju:${cam.id}`));
  };

  const askAssistant = (text: string) => {
    setQuestion((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    onChatOpenChange(true);
  };

  const closeCctv = useCallback(() => setCctvTarget(null), []);
  const closeBooking = useCallback(() => setBooking(null), []);

  /** 상세 시트의 ‘실시간 CCTV 바로보기’: 밤 관광지는 같은 권역에서 가장 가까운 낮 관광지 카메라로 */
  const openTargetCctv = (target: BookTarget) => {
    const [lat, lng] = target.position;
    const spot =
      SPOT_BY_ID[target.id] ??
      SPOTS.filter((candidate) => candidate.regionId === target.regionId).reduce((best, candidate) =>
        haversineKm(lat, lng, candidate.position[0], candidate.position[1]) < haversineKm(lat, lng, best.position[0], best.position[1])
          ? candidate
          : best,
      );
    setBooking(null);
    openSpotCctv(spot, spotWeather(spot));
  };

  /** 발급 완료 → 내 티켓함 (휴대폰: 티켓 탭, 넓은 화면: 티켓함으로 스크롤) */
  const showWallet = () => {
    setBooking(null);
    if (tab !== 'tickets') onTabChange('tickets');
    requestAnimationFrame(() => walletRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const bookingApi: BookingApi = {
    open: (target, bookingTab) => setBooking((previous) => ({ target, tab: bookingTab, key: (previous?.key ?? 0) + 1 })),
    notify: setToast,
    currentId,
    currentWeather: snapshot?.regions[currentId] ?? null,
    userLocation: location,
    now,
    outlookOf: (target) => plan && spotOutlook(target, { plan, now, spotWeather: (id) => spotWeather(SPOT_BY_ID[id])! }),
    showRegion: (id) => {
      setBooking(null);
      showRegion(id);
    },
  };
  const clearAlertToast = useCallback(() => setAlertToast(null), []);
  const closeFavorites = useCallback(() => setFavoritesOpen(false), []);
  const closeAlertModal = useCallback(() => setAlertModal(null), []);

  // 찜한 곳의 날씨가 바뀜: 앱을 막 열었으면 창으로, 보고 있던 중이면 위쪽 알림으로, 다른 화면을 보는 중이면 기기 알림도
  useEffect(() => {
    if (!news) return;
    const item = { changes: news.changes, example: false };
    if (news.first && !booking && !cctvTarget && !favoritesOpen) setAlertModal(item);
    else setAlertToast(item);
    // 서버 알림을 켰으면 같은 소식이 두 번 울리지 않게
    if (systemAlerts && document.hidden && !(pushAlerts && pushAvailable())) {
      const lines = news.changes.map(({ key, kind }) => `${CHANGE_EMOJI[kind]} ${favoriteName(key, place)}: ${t.alert.changes[kind]}`);
      void showNotification(t.alert.changedTitle, lines.join('\n'));
    }
    // 새 소식이 왔을 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [news]);

  const hitWeather = (hit: SearchHit): DerivedWeather | null =>
    hit.kind === 'day' ? spotWeather(SPOT_BY_ID[hit.id]) : (snapshot?.regions[hit.regionId] ?? null);

  /** 검색 결과·찜 목록에서 고른 곳: 지역은 지도와 목록으로, 관광지는 상세정보로 */
  const openHit = (hit: SearchHit) => {
    setFavoritesOpen(false);
    setAlertModal(null);
    const weather = hitWeather(hit);
    const night = hit.kind === 'night' ? nightSpot(hit.id) : undefined;
    if (hit.kind === 'region' || !weather) return showRegion(hit.regionId);
    setPickedSelected(hit.regionId); // 그 관광지 격자의 날씨도 불러오게
    bookingApi.open(night ? nightTarget(night, weather) : dayTarget(SPOT_BY_ID[hit.id], weather), 'info');
  };

  /** 예시 알림: 실제 날씨가 아니라는 ‘예시’ 표시를 붙임 */
  const showExample = () =>
    setAlertToast({ changes: [{ key: favorites[0] ?? 'day:yongduam', kind: 'rainStopped', at: new Date().toISOString() }], example: true });

  const clearToast = useCallback(() => setToast(null), []);

  /** 내 위치에서 직선거리로 가장 가까운 맑은 관광지 (지도 위 빨간 점 → ☀️ 점선) */
  const sunnyRoute = location ? nearestSunnySpot(location.position, spotWeather, now) : null;

  /** 위치를 새로 받은 뒤 공통 처리: 직접 고른 출발지는 버리고 GPS 권역을 따릅니다. 권역을 돌려줍니다 */
  const applyLocation = (result: UserLocation): RegionId | null => {
    setPickedCurrent(null);
    setPickedSelected(null);
    return locateRegion(result.position);
  };

  /** 📍 내 위치로 자동 설정 (홈): 권역을 정하고 가장 가까운 맑은 권역까지의 계획을 알려 줌 */
  const locate = async () => {
    const result = await locateUser();
    const region = result.location ? applyLocation(result.location) : null;
    if (result.problem) {
      // 위치를 못 쓰면 고른 출발지는 그대로 두고 이유만 알림
      setToast(t.dashboard.gpsProblem[result.problem]);
      return;
    }
    if (region) {
      const here = place.regionName(region);
      const next = snapshot ? recommend(region, snapshot.regions, new Date()) : null;
      if (next?.kind === 'stay') setToast(t.dashboard.toastLocatedSunny(here));
      else if (next?.primary)
        setToast(
          t.dashboard.toastLocatedPlan({ here, dest: place.regionName(next.primary.regionId), minutes: next.primary.minutes }),
        );
      else setToast(t.dashboard.toastLocated(here));
    }
    // 추천이 바뀐 홈 화면 맨 위로
    if (tab !== 'home') onTabChange('home');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** 지도의 ⌖ 버튼: 그 위치의 권역을 골라 강조하고, 가장 가까운 맑은 관광지를 알려 줌 */
  const locateOnMap = async (): Promise<boolean> => {
    const { location: found, problem: reason } = await locateUser();
    if (!found) {
      if (reason) setToast(t.dashboard.gpsProblem[reason]);
      return false;
    }
    const region = applyLocation(found);
    if (region) setPickedSelected(region);
    const route = nearestSunnySpot(found.position, spotWeather, new Date());
    setToast(
      route
        ? `${t.map.toastHere({ spot: place.spotName(route.spot.id), km: round1(route.km), minutes: route.minutes })}${route.dark ? ` 🌙 ${t.suitability.dark}` : ''}`
        : snapshot
          ? t.map.noSunny
          : t.map.me,
    );
    return true;
  };

  /** 낮 여행의 휴대폰 홈은 짧은 첫 화면, 나머지는 ‘더 보기’ 안에 (넓은 화면은 그대로) */
  const compactHome = tripMode !== 'night' && snapshot !== null && plan !== null;
  const folded = compactHome && !homeMore && 'hidden md:block';

  const regionList = (
    <RegionList
      snapshot={snapshot}
      currentId={currentId}
      recommendedId={recommendedId}
      initialOpenId={pickedSelected}
      night={night}
      onSelect={setPickedSelected}
      onShowSpots={showRegion}
      onOpenCctv={openRegionCctv}
    />
  );

  return (
    <BookingContext value={bookingApi}>
      <div className="flex flex-col gap-6">
      <div className={cn(tab === 'home' || tab === 'map' ? '' : 'hidden md:block')}>
        <PlaceSearch night={night} weatherOf={hitWeather} onOpen={openHit} onAsk={askAssistant} onOpenFavorites={() => setFavoritesOpen(true)} regionWeather={(id) => snapshot?.regions[id] ?? null} onOpenCctv={openRegionCctv} />
      </div>

      {/* 홈 순서: ① 지금 날씨 ② 추천 3가지 ③ 6개 권역 ④ 관광지 3곳 ⑤ 날씨 제보 */}
      <div className={cn(onTab('home'), 'space-y-3')}>
        {compactHome && (
          <HomeFirst
            snapshot={snapshot}
            plan={plan}
            currentId={currentId}
            night={night}
            now={now}
            spotWeather={(spot) => spotWeather(spot)!}
            onShowRegion={showRegion}
            onOpenCctv={openRegionCctv}
            more={homeMore}
            onToggleMore={() => setHomeMore(!homeMore)}
          />
        )}
        <div className={cn(folded, 'space-y-3')}>
        <HomeGreeting nightTrip={tripMode === 'night'} />
        {!snapshot || !plan ? (
          <>
            {weatherFallback}
            {regionList}
          </>
        ) : (
          <HeroEscape
            snapshot={snapshot}
            currentId={currentId}
            onCurrentChange={changeCurrent}
            plan={plan}
            now={now}
            night={night}
            locating={locating}
            onLocate={locate}
            onShowSpots={showRegion}
            onOpenCctv={openRegionCctv}
          >
            {/* 지역 날씨는 휴대폰에서는 '제주 지도' 탭에 */}
            <div className="hidden md:block">{regionList}</div>
          </HeroEscape>
        )}
        </div>
      </div>

      <div className={cn('gap-6 lg:grid-cols-12', tab === 'cctv' || tab === 'tickets' || tab === 'community' ? 'hidden md:grid' : 'grid')}>
        <div className={cn('lg:col-span-7', onTab('map'))}>
          <MapSection
            snapshot={snapshot}
            now={now}
            selectedId={selectedId}
            currentId={currentId}
            recommendedId={recommendedId}
            route={plan?.primary ? { from: currentId, to: plan.primary.regionId, minutes: plan.primary.minutes } : null}
            night={night}
            onSelect={setPickedSelected}
            onRegionPicked={showRegion}
            onShowDetail={() => showRegion(selectedId)}
            onOpenCctv={openRegionCctv}
            regionOutlook={plan?.options.find((option) => option.regionId === selectedId) ?? null}
            spotWeather={spotWeather}
            userLocation={location}
            locationProblem={problem}
            locating={locating}
            sunnyRoute={sunnyRoute}
            onLocate={locateOnMap}
            nightTrip={tripMode === 'night'}
          />
        </div>

        <div className={cn('min-w-0 space-y-6 lg:col-span-5', onTab('home'))}>
          {snapshot &&
            (tripMode === 'night' ? (
              <NightEscape snapshot={snapshot} currentId={currentId} now={now} />
            ) : (
              <div className={cn(folded)}>
                <SpotShowcase currentId={currentId} night={night} now={now} spotWeather={(spot) => spotWeather(spot)!} onShowRegion={showRegion} />
              </div>
            ))}
          {/* 날씨가 실제와 다를 때: 지금 하늘을 제보해 추천을 바로잡기 · 보정 중인 내용 */}
          {snapshot && <AccuracyBar snapshot={snapshot} regionId={currentId} myReports={myReports} now={now} onToast={setToast} />}
          <InstallCard />
        </div>
      </div>
      </div>

      <div ref={detailRef} className={cn('scroll-mt-4 lg:scroll-mt-36', onTab('map'))}>
        <div className="space-y-6">
        {!snapshot || !plan ? (
          <SpotPlainList regionId={selectedId} onSelectRegion={setPickedSelected} onOpenCctv={(spot) => openSpotCctv(spot, null)} />
        ) : tripMode === 'night' ? (
          // 🌙 밤 여행: 지도에서 고른 권역의 야간 관광지
          <NightEscape
            snapshot={snapshot}
            currentId={currentId}
            now={now}
            regionId={selectedId}
            onSelectRegion={setPickedSelected}
          />
        ) : (
          <SpotDetailPanel
            snapshot={snapshot}
            regionId={selectedId}
            currentId={currentId}
            plan={plan}
            spots={spots}
            loading={loading}
            now={now}
            night={night}
            onSelectRegion={setPickedSelected}
            onOpenCctv={openSpotCctv}
            onOpenRegionCctv={openRegionCctv}
          />
        )}
        <CourseSection regionId={selectedId} weather={snapshot?.regions[selectedId] ?? null} now={now} spotWeather={spotWeather} />
        </div>
      </div>

      {/* 모바일 전용 ‘실시간 CCTV’ 탭 (데스크톱은 권역 카드·관광지 카드의 CCTV 버튼으로 엽니다) */}
      <div className={cn('md:hidden', tab !== 'cctv' && 'hidden')}>
        <CctvTab snapshot={snapshot} night={night} currentId={currentId} position={location?.position ?? null} onOpen={openCamera} />
      </div>

      {/* 🎟️ 내 티켓함 — 휴대폰은 ‘내 티켓’ 탭, 넓은 화면은 티켓이 있을 때 맨 아래에 */}
      {DEMO && (
      <div
        ref={walletRef}
        className={cn('scroll-mt-4 lg:scroll-mt-36', tab === 'tickets' ? '' : tickets.length > 0 ? 'hidden md:block' : 'hidden')}
      >
        <TicketWallet onBrowse={() => onTabChange('map')} />
      </div>
      )}

      {/* 💬 커뮤니티 날씨 제보 · ☀️ 맑음 포인트 — 휴대폰은 ‘커뮤니티’ 탭, 넓은 화면은 맨 아래에 */}
      <div className={onTab('community')}>
        <CommunityTab snapshot={snapshot} currentId={currentId} now={now} night={night} onToast={setToast} />
      </div>

      {booking && snapshot && (
        <BookingSheet
          key={booking.key}
          // 상세정보를 연 뒤에 그 관광지 격자의 날씨가 도착하면 바꿔 보여 줌
          target={booking.target.kind === 'day' && SPOT_BY_ID[booking.target.id] ? dayTarget(SPOT_BY_ID[booking.target.id], spotWeather(SPOT_BY_ID[booking.target.id])!) : booking.target}
          initialTab={booking.tab}
          currentId={currentId}
          currentWeather={snapshot.regions[currentId]}
          userLocation={location}
          now={now}
          night={night}
          onClose={closeBooking}
          onOpenCctv={openTargetCctv}
          onShowWallet={showWallet}
        />
      )}
      {cctvTarget && (
        <CctvModal
          key={cctvTarget.key}
          target={cctvTarget}
          onClose={closeCctv}
        />
      )}
      <ChatAssistant
        open={chatOpen}
        onOpenChange={onChatOpenChange}
        snapshot={snapshot}
        currentId={currentId}
        plan={plan}
        spotWeather={(spotId) => spotWeather(SPOT_BY_ID[spotId])}
        onOpenCctv={openRegionCctv}
        onShowSpots={showRegion}
        question={question}
      />
      {favoritesOpen && (
        <FavoritesSheet night={night} weatherOf={hitWeather} onOpen={openHit} onClose={closeFavorites} onExample={showExample} />
      )}
      {alertModal && <ChangesModal {...alertModal} night={night} weatherOf={hitWeather} onOpen={openHit} onClose={closeAlertModal} />}
      <AlertToast
        changes={alertToast?.changes ?? null}
        example={alertToast?.example ?? false}
        onView={() => {
          setBooking(null);
          setCctvTarget(null);
          setFavoritesOpen(false);
          setAlertModal(alertToast);
          setAlertToast(null);
        }}
        onDone={clearAlertToast}
      />
      {/* 다른 창이나 알림이 떠 있는 동안에는 나타나지 않음 */}
      <AlertAsk regionId={currentId} blocked={Boolean(booking || cctvTarget || favoritesOpen || alertModal || alertToast || chatOpen || toast)} />
      <Toast message={toast} onDone={clearToast} />
    </BookingContext>
  );
}
