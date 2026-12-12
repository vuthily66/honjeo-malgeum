import { useEffect, useState } from 'react';
import type { DerivedWeather, RegionId, WeatherSnapshot } from '../types/weather';
import { fetchSpotsWeather } from '../services/weatherApi';

interface SpotWeatherState {
  spots: Record<string, DerivedWeather> | null;
  loading: boolean;
}

/**
 * 선택한 권역의 관광지별 날씨.
 * 시뮬레이션은 스냅샷에 이미 들어 있고, 실시간은 권역을 고를 때 관광지 격자를 불러옵니다.
 */
export function useSpotWeather(regionId: RegionId, snapshot: WeatherSnapshot): SpotWeatherState {
  const [live, setLive] = useState<{ key: string; spots: Record<string, DerivedWeather> } | null>(null);
  const isLive = snapshot.source === 'kma';
  const key = `${snapshot.fetchedAt}|${regionId}`;

  useEffect(() => {
    if (!isLive) return;
    let cancelled = false;
    fetchSpotsWeather(regionId, snapshot)
      .then((spots) => {
        if (!cancelled) setLive({ key, spots });
      })
      .catch(() => {
        // fetchSpotsWeather는 실패 시에도 권역 값으로 채워 돌려주므로 여기까지 오지 않지만, 방어적으로 둡니다.
        if (!cancelled) setLive({ key, spots: {} });
      });
    return () => {
      cancelled = true;
    };
  }, [isLive, key, regionId, snapshot]);

  if (!isLive) return { spots: snapshot.spots, loading: false };
  if (live?.key === key) return { spots: live.spots, loading: false };
  return { spots: null, loading: true };
}
