import { useEffect, useState } from 'react';
import type { DerivedWeather } from '../types/weather';
import { fetchJejuWeatherByGrid, latLngToKmaGrid } from '../services/weatherApi';
import { deriveWeather } from '../lib/weatherLogic';

const REFRESH_MS = 10 * 60_000;

export interface CameraWeather {
  status: 'loading' | 'ready' | 'failed';
  weather: DerivedWeather | null;
}

/** 카메라가 있는 기상청 격자(5km)의 실황. 영상을 켜 둔 동안 10분마다 새로 받고, 받는 동안에는 앞의 값을 그대로 둡니다 */
export function useCameraWeather(lat: number, lng: number, now: Date): CameraWeather {
  const { nx, ny } = latLngToKmaGrid(lat, lng);
  const grid = `${nx},${ny}`;
  const slot = Math.floor(now.getTime() / REFRESH_MS);
  const [state, setState] = useState<{ grid: string; result: CameraWeather } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchJejuWeatherByGrid(nx, ny)
      .then((reading) => {
        if (!cancelled) setState({ grid, result: { status: 'ready', weather: deriveWeather(reading) } });
      })
      .catch(() => {
        if (!cancelled) setState({ grid, result: { status: 'failed', weather: null } });
      });
    return () => {
      cancelled = true;
    };
  }, [nx, ny, grid, slot]);

  return state?.grid === grid ? state.result : { status: 'loading', weather: null };
}
