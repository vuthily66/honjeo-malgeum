import { useSyncExternalStore } from 'react';
import type { RegionId } from '../types/weather';
import { REGION_BY_ID } from '../data/jeju';
import { daySpot, nightSpot, type SearchHit } from './search';
import type { PlaceRecord } from './weatherAlerts';

/** 찜한 곳과 날씨 알림 설정 — 이 기기(localStorage)에 저장. ‘앱을 닫아도 알림 받기’를 켠 사람만 서버에도 저장 (push.ts) */

/** 'region:jeju-city' · 'day:yongduam' · 'night:olle-market' */
export type FavoriteKey = `${SearchHit['kind']}:${string}`;

/** 10분마다 한 곳씩 날씨를 확인하므로 너무 많아지지 않게 */
export const MAX_FAVORITES = 20;

export interface AlertSettings {
  on: boolean;
  /** 비가 그치거나 맑아지거나 바람이 잦아들 때 */
  better: boolean;
  /** 비가 오거나 바람이 세질 때 */
  worse: boolean;
  /** 앱이 화면에 없을 때 휴대폰·PC 알림으로 */
  system: boolean;
  /** 앱을 닫아도 서버가 보내는 알림으로 (push.ts) */
  push: boolean;
}

function createStore<T>(key: string, parse: (value: unknown) => T) {
  const listeners = new Set<() => void>();
  let cache: { value: T } | null = null;
  const read = (): T => {
    if (!cache) {
      let raw: unknown = null;
      try {
        raw = JSON.parse(localStorage.getItem(key) ?? 'null');
      } catch {
        // 저장소를 못 쓰거나 내용이 깨졌으면 처음 상태로
      }
      cache = { value: parse(raw) };
    }
    return cache.value;
  };
  const write = (value: T) => {
    cache = { value };
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 저장 공간이 없거나 막힌 경우: 이번 화면에서만 유지
    }
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      cache = null;
      listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  };
  return { read, write, use: () => useSyncExternalStore(subscribe, read, read) };
}

/** 저장된 열쇠가 지금도 있는 곳인지 확인하며 읽음 */
export function parseFavorite(key: string): SearchHit | null {
  const [kind, id] = key.split(':');
  if (kind === 'region' && id in REGION_BY_ID) return { kind, id: id as RegionId, regionId: id as RegionId };
  const spot = kind === 'day' ? daySpot(id) : kind === 'night' ? nightSpot(id) : undefined;
  return spot ? { kind: kind as 'day' | 'night', id, regionId: spot.regionId } : null;
}

const favorites = createStore<readonly FavoriteKey[]>('jeju-weather-escape:favorites', (value) =>
  Array.isArray(value) ? value.filter((key): key is FavoriteKey => typeof key === 'string' && parseFavorite(key) !== null) : [],
);
const settings = createStore<AlertSettings>('jeju-weather-escape:alerts', (value) => {
  const saved = (value ?? {}) as Partial<AlertSettings>;
  return { on: saved.on === true, better: saved.better !== false, worse: saved.worse !== false, system: saved.system === true, push: saved.push === true };
});
const records = createStore<Readonly<Record<string, PlaceRecord>>>('jeju-weather-escape:alert-states', (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, PlaceRecord>) : {},
);

export const useFavorites = favorites.use;
export const useAlertSettings = settings.use;
export const useAlertRecords = records.use;
export const readRecords = records.read;
export const writeRecords = records.write;
export const saveAlertSettings = (change: Partial<AlertSettings>) => settings.write({ ...settings.read(), ...change });

/** 찜하기·풀기. 가득 차서 못 넣으면 'full' */
export function toggleFavorite(key: FavoriteKey): 'added' | 'removed' | 'full' {
  const list = favorites.read();
  if (list.includes(key)) {
    favorites.write(list.filter((item) => item !== key));
    const { [key]: _removed, ...rest } = records.read();
    records.write(rest);
    return 'removed';
  }
  if (list.length >= MAX_FAVORITES) return 'full';
  favorites.write([key, ...list]);
  return 'added';
}
