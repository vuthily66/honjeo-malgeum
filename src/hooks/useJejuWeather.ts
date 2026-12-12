import { useCallback, useEffect, useRef, useState } from 'react';
import type { DataMode, WeatherSnapshot } from '../types/weather';
import { HAS_KMA_KEY, getJejuWeatherSnapshot } from '../services/weatherApi';
import { buildSimulationSnapshot } from '../data/simulation';

const REFRESH_INTERVAL_MS = 10 * 60_000;

/**
 * 데이터 모드(실시간 / 시나리오 A / 시나리오 B)와 6개 권역 스냅샷을 관리합니다.
 * - 키가 있으면 실시간으로 시작하고, 없으면 시나리오 A로 바로 그려 첫 화면이 비지 않게 합니다.
 * - 10분마다 자동으로 다시 불러옵니다.
 */
export function useJejuWeather() {
  const [mode, setMode] = useState<DataMode>(HAS_KMA_KEY ? 'live' : 'scenarioA');
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(() =>
    HAS_KMA_KEY ? null : buildSimulationSnapshot('A'),
  );
  const [isLoading, setIsLoading] = useState(HAS_KMA_KEY);
  const requestRef = useRef(0);

  const load = useCallback(async (target: DataMode) => {
    const requestId = ++requestRef.current;
    if (target !== 'live') {
      setSnapshot(buildSimulationSnapshot(target === 'scenarioA' ? 'A' : 'B'));
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const next = await getJejuWeatherSnapshot('live');
    if (requestId !== requestRef.current) return; // 더 최근 요청이 있으면 버림
    setSnapshot(next);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void load(mode);
    const timer = window.setInterval(() => void load(mode), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [mode, load]);

  const refresh = useCallback(() => void load(mode), [load, mode]);

  return { mode, setMode, snapshot, isLoading, refresh };
}
