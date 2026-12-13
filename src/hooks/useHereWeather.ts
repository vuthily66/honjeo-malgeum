import { useEffect, useState } from 'react';
import type { DerivedWeather } from '../types/weather';
import type { UserLocation } from './useUserLocation';
import { fetchJejuWeatherByGrid, latLngToKmaGrid } from '../services/weatherApi';
import { deriveWeather } from '../lib/weatherLogic';

/**
 * 내 GPS 위치가 속한 기상청 격자(5km)의 실황.
 * 실시간 모드 + 실제 GPS(테스트 위치·기본 위치 제외)일 때만 부르고, 실패하면 null (권역 대표값을 그대로 씀).
 */
export function useHereWeather(location: UserLocation | null, live: boolean, refreshKey: string): DerivedWeather | null {
  const usable = live && !!location && location.source === 'gps' && !location.fallback;
  const grid = usable ? latLngToKmaGrid(location.position[0], location.position[1]) : null;
  const key = grid ? `${grid.nx},${grid.ny}|${refreshKey}` : null;
  const [state, setState] = useState<{ key: string; weather: DerivedWeather | null } | null>(null);

  useEffect(() => {
    if (!grid || !key) return;
    let cancelled = false;
    fetchJejuWeatherByGrid(grid.nx, grid.ny)
      .then((reading) => {
        if (!cancelled) setState({ key, weather: deriveWeather(reading) });
      })
      .catch(() => {
        if (!cancelled) setState({ key, weather: null });
      });
    return () => {
      cancelled = true;
    };
    // grid는 key에 들어 있음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return key && state?.key === key ? state.weather : null;
}
