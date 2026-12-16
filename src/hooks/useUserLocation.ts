import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LatLng } from '../data/jeju';
import { TOO_ROUGH_M, isInsideJeju } from '../lib/userLocation';

/** 내 위치를 보여 줄 수 없는 이유. 이때는 지도에 점을 찍지 않습니다 (다른 곳을 내 위치처럼 보이게 하지 않음) */
export type LocationProblem = 'outside' | 'denied' | 'unsupported' | 'failed' | 'rough';

export interface UserLocation {
  position: LatLng;
  /** GPS 오차(m) */
  accuracy: number;
}

export interface LocateResult {
  location: UserLocation | null;
  problem: LocationProblem | null;
}

interface GpsFix extends UserLocation {
  at: number;
}

function resolveLocation(fix: GpsFix | null, error: LocationProblem | null): LocateResult {
  if (error) return { location: null, problem: error };
  if (!fix) return { location: null, problem: null }; // 아직 켜지 않았거나 첫 위치를 기다리는 중
  if (fix.accuracy > TOO_ROUGH_M) return { location: null, problem: 'rough' };
  if (!isInsideJeju(fix.position)) return { location: null, problem: 'outside' };
  return { location: fix, problem: null };
}

/** 정확한 위치를 받은 직후에 들어온 훨씬 부정확한 위치(와이파이·기지국)는 이 시간 동안 무시합니다 */
const KEEP_BETTER_MS = 20_000;

function betterFix(previous: GpsFix | null, p: GeolocationPosition): GpsFix {
  const next: GpsFix = { position: [p.coords.latitude, p.coords.longitude], accuracy: p.coords.accuracy, at: Date.now() };
  const muchWorse = previous && next.accuracy > Math.max(100, previous.accuracy * 2);
  return muchWorse && next.at - previous.at < KEEP_BETTER_MS ? previous : next;
}

/**
 * 사용자 위치. navigator.geolocation.watchPosition으로 계속 따라갑니다.
 * - 위치 권한을 이미 허락한 사이트면 열자마자 조용히 시작합니다 (권한 창은 버튼을 눌렀을 때만).
 * - 제주도 밖이거나 권한이 없거나 오차가 너무 크면 위치 없이(null) 이유만 알려 줍니다.
 */
export function useUserLocation() {
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [error, setError] = useState<LocationProblem | null>(null);
  const [locating, setLocating] = useState(false);
  const watchId = useRef<number | null>(null);
  const lastFix = useRef<GpsFix | null>(null);

  const stopWatch = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
  }, []);

  const accept = useCallback((position: GeolocationPosition) => {
    lastFix.current = betterFix(lastFix.current, position);
    setFix(lastFix.current);
    setError(null);
    return lastFix.current;
  }, []);

  const deny = useCallback(() => {
    stopWatch();
    lastFix.current = null;
    setFix(null);
    setError('denied');
  }, [stopWatch]);

  const startWatch = useCallback(() => {
    if (watchId.current !== null) return;
    watchId.current = navigator.geolocation.watchPosition(
      accept,
      (failure) => {
        // 시간 초과 등은 무시하고 마지막 위치를 유지, 권한 거부만 멈춤
        if (failure.code === failure.PERMISSION_DENIED) deny();
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
  }, [accept, deny]);

  useEffect(() => stopWatch, [stopWatch]);

  // 이미 위치 권한을 허락했거나 설정에서 나중에 켜면 바로 따라가기 시작 (권한 창 없이)
  useEffect(() => {
    let cancelled = false;
    let status: PermissionStatus | null = null;
    const follow = () => {
      if (!cancelled && status?.state === 'granted') startWatch();
    };
    if (!('geolocation' in navigator) || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (cancelled) return;
        status = result;
        status.addEventListener('change', follow);
        follow();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      status?.removeEventListener('change', follow);
    };
  }, [startWatch]);

  /** 최신 GPS를 한 번 더 받아 오고 따라가기도 시작합니다. 위치 또는 위치를 쓸 수 없는 이유를 돌려줍니다 */
  const locate = useCallback((): Promise<LocateResult> => {
    if (!('geolocation' in navigator)) {
      setError('unsupported');
      return Promise.resolve(resolveLocation(null, 'unsupported'));
    }
    setLocating(true);
    startWatch();
    return new Promise((done) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocating(false);
          done(resolveLocation(accept(position), null));
        },
        (failure) => {
          setLocating(false);
          if (failure.code === failure.PERMISSION_DENIED) {
            deny();
            done(resolveLocation(null, 'denied'));
          } else if (lastFix.current) {
            done(resolveLocation(lastFix.current, null)); // 새 위치는 못 받았지만 직전 위치가 있음
          } else {
            setError('failed'); // 따라가기는 계속: 나중에 위치가 잡히면 바로 보여 줌
            done(resolveLocation(null, 'failed'));
          }
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
      );
    });
  }, [accept, deny, startWatch]);

  const { location, problem } = useMemo(() => resolveLocation(fix, error), [fix, error]);

  return { location, problem, locating, locate };
}
