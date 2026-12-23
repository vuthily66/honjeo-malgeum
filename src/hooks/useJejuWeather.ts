import { useCallback, useEffect, useRef, useState } from 'react';
import type { WeatherLoadError, WeatherSnapshot } from '../types/weather';
import { getJejuWeatherSnapshot } from '../services/weatherApi';

const REFRESH_INTERVAL_MS = 10 * 60_000;

/**
 * 6개 권역의 기상청 날씨를 불러옵니다. 10분마다 자동으로 다시 불러옵니다.
 * - 예시(시뮬레이션) 날씨로 바꾸지 않습니다. 불러오지 못하면 error에 이유가 담깁니다.
 * - 한 번이라도 받아 둔 날씨가 있으면, 다시 불러오다 실패해도 그 날씨(관측 시각 표시)를 계속 보여 줍니다.
 */
export function useJejuWeather() {
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null);
  const [error, setError] = useState<WeatherLoadError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const requestRef = useRef(0);
  const loadedAtRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setIsLoading(true);
    loadedAtRef.current = Date.now();
    const result = await getJejuWeatherSnapshot();
    if (requestId !== requestRef.current) return; // 더 최근 요청이 있으면 버림
    if (result.ok) {
      setSnapshot(result.snapshot);
      setError(null);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_INTERVAL_MS);
    // 휴대폰은 숨은 화면의 타이머를 멈추므로, 다시 보일 때 오래됐으면 바로 새로 받음
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - loadedAtRef.current >= REFRESH_INTERVAL_MS) void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const refresh = useCallback(() => void load(), [load]);

  return { snapshot, error, isLoading, refresh };
}
