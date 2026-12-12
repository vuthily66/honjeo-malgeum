import { useCallback, useMemo, useRef, useState } from 'react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS, REGION_BY_ID, SPOTS, SPOT_BY_ID, driveMinutes, type Spot } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import type { JejuCctv } from '../data/jejuCctv';
import { haversineKm } from '../services/weatherApi';
import { isNightAt, pickDefaultCurrentRegion, planEscape } from '../lib/weatherLogic';
import { kstMonth } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useNow } from '../hooks/useNow';
import { useSpotWeather } from '../hooks/useSpotWeather';
import { HeroEscape } from './HeroEscape';
import { MapSection } from './MapSection';
import { RegionCard } from './RegionCard';
import { SpotDetailPanel } from './SpotDetailPanel';
import { CctvModal, type CctvTarget } from './CctvModal';
import { CctvTab } from './CctvTab';
import { InstallCard } from './InstallCard';
import { Toast } from './StatusPanels';
import { ChatAssistant } from './ChatAssistant';
import type { AppTab } from './BottomNav';

function toCctvTarget(spot: Spot, weather: DerivedWeather, preferCctvId?: string): CctvTarget {
  return {
    key: `${spot.id}-${weather.observedAt}-${preferCctvId ?? ''}`,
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
  snapshot: WeatherSnapshot;
  /** 모바일 하단 탭 (데스크톱에서는 모든 구역을 한 화면에 보여 줍니다) */
  tab: AppTab;
  onTabChange: (tab: AppTab) => void;
  chatOpen: boolean;
  onChatOpenChange: (open: boolean) => void;
}

/** 스냅샷 한 벌로 그리는 메인 화면 (데이터 모드가 바뀌면 key로 새로 마운트되어 선택 상태가 초기화됩니다) */
export function Dashboard({ snapshot, tab, onTabChange, chatOpen, onChatOpenChange }: DashboardProps) {
  const { t, place } = useI18n();
  const now = useNow(60_000);
  const night = isNightAt(now);
  const month = kstMonth(now);

  const [pickedCurrent, setPickedCurrent] = useState<RegionId | null>(null);
  const [pickedSelected, setPickedSelected] = useState<RegionId | null>(null);
  const [cctvTarget, setCctvTarget] = useState<CctvTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);

  // 기본 ‘현재 위치’: 비·강풍 권역 중 맑은 곳까지 가장 빨리 빠져나갈 수 있는 곳
  const defaultCurrent = useMemo(() => pickDefaultCurrentRegion(snapshot.regions), [snapshot.regions]);
  const currentId = pickedCurrent ?? defaultCurrent;
  const plan = useMemo(() => planEscape(currentId, snapshot.regions), [currentId, snapshot.regions]);
  const recommendedId = plan.primary?.regionId ?? null;
  const selectedId = pickedSelected ?? recommendedId ?? currentId;
  const { spots, loading } = useSpotWeather(selectedId, snapshot);

  /** 모바일에서 지금 탭이 아니면 숨김 (md 이상은 항상 보임) */
  const onTab = (target: AppTab) => (tab === target ? '' : 'hidden md:block');

  const scrollToDetail = useCallback(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      detailRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }),
    );
  }, []);

  const changeCurrent = (id: RegionId) => {
    setPickedCurrent(id);
    setPickedSelected(null); // 새 출발지 기준 추천 권역을 다시 보여줌
  };

  /** 권역 관광지 보기 — 모바일에서는 ‘제주 지도’ 탭으로 넘어가 관광지 목록을 펼칩니다 */
  const showRegion = (id: RegionId) => {
    setPickedSelected(id);
    if (tab !== 'map') onTabChange('map');
    scrollToDetail();
  };

  const spotWeather = (spot: Spot): DerivedWeather =>
    spots?.[spot.id] ?? snapshot.spots?.[spot.id] ?? { ...snapshot.regions[spot.regionId], approximate: true };

  const openSpotCctv = (spot: Spot, weather: DerivedWeather) => setCctvTarget(toCctvTarget(spot, weather));

  const openRegionCctv = (id: RegionId) => {
    const spot = SPOT_BY_ID[REGION_BY_ID[id].cctvSpotId];
    openSpotCctv(spot, spotWeather(spot));
  };

  /** CCTV 탭에서 고른 카메라를 첫 화면으로 여는 CCTV 창 */
  const openCamera = (cam: JejuCctv) => {
    const spot = nearestSpot(cam);
    setCctvTarget(toCctvTarget(spot, spotWeather(spot), `jeju:${cam.id}`));
  };

  const closeCctv = useCallback(() => setCctvTarget(null), []);
  const clearToast = useCallback(() => setToast(null), []);

  /** 📍 GPS로 지금 있는 권역을 찾고, 그 자리에서 가장 가까운 맑은 곳을 바로 알려 줍니다 */
  const locate = () => {
    if (!('geolocation' in navigator)) {
      setToast(t.dashboard.toastNoGeo);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const region = locateRegion([position.coords.latitude, position.coords.longitude]);
        if (!region) {
          setToast(t.dashboard.toastOutside);
          return;
        }
        changeCurrent(region);
        const here = place.regionName(region);
        const next = planEscape(region, snapshot.regions);
        if (next.kind === 'stay') setToast(t.dashboard.toastLocatedSunny(here));
        else if (next.kind === 'escape' && next.primary)
          setToast(
            t.dashboard.toastLocatedPlan({ here, dest: place.regionName(next.primary.regionId), minutes: next.primary.minutes }),
          );
        else setToast(t.dashboard.toastLocated(here));
        // 추천이 바뀐 홈 화면 맨 위로
        if (tab !== 'home') onTabChange('home');
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      (error) => {
        setLocating(false);
        setToast(error.code === error.PERMISSION_DENIED ? t.dashboard.toastDenied : t.dashboard.toastFailed);
      },
      // 휴대폰에서는 GPS로 정확하게 (권역 판별에는 1분 이내 위치면 충분)
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  };

  return (
    <>
      <InstallCard hiddenOnMobile={tab !== 'home'} />

      <div className={onTab('home')}>
        <HeroEscape
          snapshot={snapshot}
          currentId={currentId}
          onCurrentChange={changeCurrent}
          plan={plan}
          spots={spots}
          now={now}
          night={night}
          locating={locating}
          onLocate={locate}
          onShowSpots={showRegion}
          onOpenCctv={openRegionCctv}
        />
      </div>

      <div className={cn('gap-6 lg:grid-cols-12', tab === 'cctv' ? 'hidden md:grid' : 'grid')}>
        <div className={cn('lg:col-span-7', onTab('map'))}>
          <MapSection
            snapshot={snapshot}
            selectedId={selectedId}
            currentId={currentId}
            recommendedId={recommendedId}
            route={plan.primary ? { from: currentId, to: plan.primary.regionId, minutes: plan.primary.minutes } : null}
            night={night}
            onSelect={setPickedSelected}
            onShowDetail={scrollToDetail}
          />
        </div>

        <section aria-labelledby="regions-title" className={cn('lg:col-span-5', onTab('home'))}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div>
              <h2 id="regions-title" className="text-lg font-extrabold text-slate-900">
                {t.dashboard.regionsTitle}
              </h2>
              <p className="text-sm text-slate-500">{t.dashboard.regionsHint}</p>
            </div>
            <p className="text-xs font-medium text-slate-500">{t.dashboard.travelFrom(place.regionName(currentId))}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {REGIONS.map((region) => (
              <RegionCard
                key={region.id}
                region={region}
                weather={snapshot.regions[region.id]}
                selected={region.id === selectedId}
                isCurrent={region.id === currentId}
                isRecommended={region.id === recommendedId}
                minutes={driveMinutes(currentId, region.id)}
                night={night}
                onSelect={() => setPickedSelected(region.id)}
                onOpenCctv={() => openRegionCctv(region.id)}
              />
            ))}
          </div>
        </section>
      </div>

      <div ref={detailRef} className={cn('scroll-mt-4 lg:scroll-mt-36', onTab('map'))}>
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
        />
      </div>

      {/* 모바일 전용 ‘실시간 CCTV’ 탭 (데스크톱은 권역 카드·관광지 카드의 CCTV 버튼으로 엽니다) */}
      <div className={cn('md:hidden', tab !== 'cctv' && 'hidden')}>
        <CctvTab snapshot={snapshot} night={night} onOpen={openCamera} />
      </div>

      {cctvTarget && (
        <CctvModal
          key={cctvTarget.key}
          target={cctvTarget}
          source={snapshot.source}
          month={month}
          night={night}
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
      />
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
