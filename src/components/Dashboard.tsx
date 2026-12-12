import { useCallback, useMemo, useRef, useState } from 'react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS, REGION_BY_ID, SPOT_BY_ID, driveMinutes, type Spot } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import { isNightAt, pickDefaultCurrentRegion, planEscape } from '../lib/weatherLogic';
import { kstMonth, withJosa } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { useSpotWeather } from '../hooks/useSpotWeather';
import { HeroEscape } from './HeroEscape';
import { MapSection } from './MapSection';
import { RegionCard } from './RegionCard';
import { SpotDetailPanel } from './SpotDetailPanel';
import { CctvModal, type CctvTarget } from './CctvModal';
import { Toast } from './StatusPanels';

function toCctvTarget(spot: Spot, weather: DerivedWeather): CctvTarget {
  const region = REGION_BY_ID[spot.regionId];
  return {
    key: `${spot.id}-${weather.observedAt}`,
    title: spot.name,
    subtitle: `${region.name} · ${spot.category}`,
    regionId: spot.regionId,
    category: spot.category,
    lat: spot.position[0],
    lng: spot.position[1],
    weather,
  };
}

/** 스냅샷 한 벌로 그리는 메인 화면 (데이터 모드가 바뀌면 key로 새로 마운트되어 선택 상태가 초기화됩니다) */
export function Dashboard({ snapshot }: { snapshot: WeatherSnapshot }) {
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

  const showRegion = (id: RegionId) => {
    setPickedSelected(id);
    scrollToDetail();
  };

  const spotWeather = (spot: Spot): DerivedWeather =>
    spots?.[spot.id] ?? snapshot.spots?.[spot.id] ?? { ...snapshot.regions[spot.regionId], approximate: true };

  const openSpotCctv = (spot: Spot, weather: DerivedWeather) => setCctvTarget(toCctvTarget(spot, weather));

  const openRegionCctv = (id: RegionId) => {
    const spot = SPOT_BY_ID[REGION_BY_ID[id].cctvSpotId];
    openSpotCctv(spot, spotWeather(spot));
  };

  const closeCctv = useCallback(() => setCctvTarget(null), []);
  const clearToast = useCallback(() => setToast(null), []);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setToast('이 브라우저는 위치 확인을 지원하지 않아요 · 목록에서 직접 골라 주세요');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const region = locateRegion([position.coords.latitude, position.coords.longitude]);
        if (!region) {
          setToast('제주도 밖에 계신 것 같아요 · 목록에서 직접 골라 주세요');
          return;
        }
        changeCurrent(region);
        setToast(`현재 위치를 ${withJosa(REGION_BY_ID[region].name, '으로/로')} 설정했어요`);
      },
      (error) => {
        setLocating(false);
        setToast(
          error.code === error.PERMISSION_DENIED
            ? '위치 권한이 꺼져 있어요 · 목록에서 직접 골라 주세요'
            : '위치를 확인하지 못했어요 · 목록에서 직접 골라 주세요',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  return (
    <>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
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

        <section aria-labelledby="regions-title" className="lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div>
              <h2 id="regions-title" className="text-lg font-extrabold text-slate-900">
                권역별 실시간 날씨
              </h2>
              <p className="text-sm text-slate-500">카드를 누르면 아래 관광지 날씨가 바뀌어요</p>
            </div>
            <p className="text-xs font-medium text-slate-500">이동 시간은 {REGION_BY_ID[currentId].name} 출발 기준</p>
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

      <div ref={detailRef} className="scroll-mt-4 lg:scroll-mt-36">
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
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
