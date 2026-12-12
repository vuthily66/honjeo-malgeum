import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LatLng } from '../data/jeju';
import { JEJU_AIRPORT, JUNGMUN, isInsideJeju } from '../lib/userLocation';

/** 위치를 어디서 가져올지: 실제 GPS 또는 테스트용 고정 위치 */
export type LocationSource = 'gps' | 'airport' | 'jungmun';
export const LOCATION_SOURCES: readonly LocationSource[] = ['gps', 'airport', 'jungmun'];

/** 실제 GPS를 쓰지 못해 기본 위치(제주공항)를 보여 주는 이유 */
export type LocationFallback = 'outside' | 'denied' | 'unsupported' | 'failed';

export interface UserLocation {
  /** 지도에 그릴 좌표 (GPS를 못 쓰면 제주국제공항) */
  position: LatLng;
  source: LocationSource;
  fallback: LocationFallback | null;
  /** GPS 정확도(m). 테스트 위치·기본 위치는 null */
  accuracy: number | null;
}

interface GpsFix {
  position: LatLng;
  accuracy: number;
}

const TEST_POSITIONS: Record<Exclude<LocationSource, 'gps'>, LatLng> = { airport: JEJU_AIRPORT, jungmun: JUNGMUN };

function resolveLocation(source: LocationSource, fix: GpsFix | null, error: LocationFallback | null): UserLocation | null {
  if (source !== 'gps') return { position: TEST_POSITIONS[source], source, fallback: null, accuracy: null };
  if (error) return { position: JEJU_AIRPORT, source, fallback: error, accuracy: null };
  if (!fix) return null; // 첫 위치를 기다리는 중
  if (!isInsideJeju(fix.position)) return { position: JEJU_AIRPORT, source, fallback: 'outside', accuracy: null };
  return { position: fix.position, source, fallback: null, accuracy: fix.accuracy };
}

const toFix = (p: GeolocationPosition): GpsFix => ({
  position: [p.coords.latitude, p.coords.longitude],
  accuracy: p.coords.accuracy,
});

/**
 * 사용자 위치. ‘GPS’를 고르면 navigator.geolocation.watchPosition으로 계속 따라갑니다.
 * - 위치 권한을 이미 허락한 사이트면 열자마자 조용히 시작합니다 (권한 창은 버튼을 눌렀을 때만).
 * - 제주도 밖이거나 권한이 없으면 제주국제공항(제주시권)을 기본 위치로 씁니다.
 */
export function useUserLocation() {
  const [source, setSource] = useState<LocationSource | null>(null);
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [error, setError] = useState<LocationFallback | null>(null);
  const [locating, setLocating] = useState(false);
  const watchId = useRef<number | null>(null);
  const lastFix = useRef<GpsFix | null>(null);

  const stopWatch = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
  }, []);

  const startWatch = useCallback(() => {
    if (watchId.current !== null) return;
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        lastFix.current = toFix(position);
        setFix(lastFix.current);
        setError(null);
      },
      (failure) => {
        // 시간 초과 등은 무시하고 마지막 위치를 유지, 권한 거부만 멈춤
        if (failure.code !== failure.PERMISSION_DENIED) return;
        stopWatch();
        lastFix.current = null;
        setFix(null);
        setError('denied');
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
  }, [stopWatch]);

  useEffect(() => stopWatch, [stopWatch]);

  // 이미 위치 권한을 허락했다면 바로 따라가기 시작 (권한 창 없이)
  useEffect(() => {
    let cancelled = false;
    if (!('geolocation' in navigator) || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (cancelled || status.state !== 'granted') return;
        setSource((current) => current ?? 'gps');
        startWatch();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [startWatch]);

  /**
   * 위치를 새로 확인합니다. 'gps'면 최신 GPS를 한 번 더 받아 오고(따라가기도 시작),
   * 테스트 위치면 바로 그 자리로 옮깁니다. 결과(기본 위치로 바뀐 이유 포함)를 돌려줍니다.
   */
  const locate = useCallback(
    (next: LocationSource = 'gps'): Promise<UserLocation> => {
      setSource(next);
      if (next !== 'gps') {
        stopWatch(); // 테스트 중에는 GPS를 쉬어 배터리 절약
        return Promise.resolve(resolveLocation(next, null, null)!);
      }
      if (!('geolocation' in navigator)) {
        setError('unsupported');
        return Promise.resolve(resolveLocation('gps', null, 'unsupported')!);
      }
      setLocating(true);
      startWatch();
      return new Promise((done) => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            lastFix.current = toFix(position);
            setFix(lastFix.current);
            setError(null);
            setLocating(false);
            done(resolveLocation('gps', lastFix.current, null)!);
          },
          (failure) => {
            setLocating(false);
            if (failure.code === failure.PERMISSION_DENIED) {
              stopWatch();
              lastFix.current = null;
              setFix(null);
              setError('denied');
              done(resolveLocation('gps', null, 'denied')!);
            } else if (lastFix.current) {
              done(resolveLocation('gps', lastFix.current, null)!); // 새 위치는 못 받았지만 직전 위치가 있음
            } else {
              setError('failed'); // 따라가기는 계속: 나중에 위치가 잡히면 공항 대신 실제 위치로
              done(resolveLocation('gps', null, 'failed')!);
            }
          },
          { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
        );
      });
    },
    [startWatch, stopWatch],
  );

  const location = useMemo(() => (source ? resolveLocation(source, fix, error) : null), [source, fix, error]);

  return { location, source, locating, locate };
}
