import { useEffect, useRef, useState } from 'react';
import type { DerivedWeather, WeatherSnapshot } from '../types/weather';
import { daySpot, nightSpot } from '../lib/search';
import { parseFavorite, readRecords, useAlertSettings, useFavorites, writeRecords, type FavoriteKey } from '../lib/favorites';
import { BETTER_CHANGES, updateRecord, type ChangeKind } from '../lib/weatherAlerts';
import { deriveWeather } from '../lib/weatherLogic';
import { fetchJejuWeatherByGrid, latLngToKmaGrid } from '../services/weatherApi';

export interface PlaceChange {
  key: FavoriteKey;
  kind: ChangeKind;
  /** 관측 시각 (ISO) */
  at: string;
}

export interface WeatherNews {
  id: number;
  changes: PlaceChange[];
  /** 앱을 열고 처음 확인한 것 (닫아 둔 사이의 변화): 창으로 한꺼번에 보여 줌 */
  first: boolean;
}

/** 관광지는 그곳 격자의 기상청 실황. 받지 못하면 null (지역 값으로 대신하면 엉뚱한 변화를 알릴 수 있음) */
async function weatherOf(key: FavoriteKey, snapshot: WeatherSnapshot): Promise<DerivedWeather | null> {
  const hit = parseFavorite(key);
  if (!hit) return null;
  if (hit.kind === 'region') return snapshot.regions[hit.id];
  const position = (hit.kind === 'day' ? daySpot(hit.id) : nightSpot(hit.id))?.position;
  if (!position) return null;
  const { nx, ny } = latLngToKmaGrid(position[0], position[1]);
  return fetchJejuWeatherByGrid(nx, ny).then(deriveWeather, () => null);
}

/** 날씨를 새로 받을 때마다 찜한 곳을 지난 관측과 비교합니다. 알릴 것이 생기면 새 값을 돌려줍니다 */
export function useWeatherAlerts(snapshot: WeatherSnapshot | null): WeatherNews | null {
  const favorites = useFavorites();
  const { on, better, worse } = useAlertSettings();
  const [news, setNews] = useState<WeatherNews | null>(null);
  const firstRef = useRef(true);

  useEffect(() => {
    if (!snapshot || !on || favorites.length === 0) return;
    let cancelled = false;
    void Promise.all(favorites.map(async (key) => [key, await weatherOf(key, snapshot)] as const)).then((list) => {
      if (cancelled) return;
      const before = readRecords();
      const records = { ...before };
      const changes: PlaceChange[] = [];
      for (const [key, weather] of list) {
        if (!weather) continue;
        const { record, change } = updateRecord(before[key], weather);
        records[key] = record;
        if (change && (BETTER_CHANGES.has(change) ? better : worse)) changes.push({ key, kind: change, at: record.observedAt });
      }
      writeRecords(records);
      const first = firstRef.current;
      firstRef.current = false;
      if (changes.length > 0) setNews((previous) => ({ id: (previous?.id ?? 0) + 1, changes, first }));
    });
    return () => {
      cancelled = true;
    };
  }, [snapshot, favorites, on, better, worse]);

  return news;
}
