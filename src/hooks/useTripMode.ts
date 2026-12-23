import { useCallback, useEffect, useState } from 'react';
import { isEveningOnDevice } from '../lib/nightLogic';

export type TripMode = 'day' | 'night';

const MODE_KEY = 'jeju-weather-escape:trip-mode';
const THEME_COLOR: Record<TripMode, string> = { day: '#0EA5E9', night: '#0B1224' };

/**
 * 지금이 어느 ‘시간대 묶음’인지: 같은 날 낮 / 그날 저녁(다음 날 새벽 5시까지).
 * 고른 모드는 이 묶음 안에서만 유지됩니다 → 어젯밤 켠 밤 모드가 아침까지 남지 않게.
 */
function periodKey(date: Date): string {
  const evening = isEveningOnDevice(date);
  // 새벽(0~5시)은 전날 저녁에 이어지는 시간
  const base = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getHours() < 5 ? 1 : 0));
  return `${base.getFullYear()}-${base.getMonth() + 1}-${base.getDate()}-${evening ? 'evening' : 'day'}`;
}

function readStored<T>(key: string): T | null {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function writeStored(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장소를 못 쓰면 이번 방문 동안만 기억
  }
}

function initialMode(): TripMode {
  const stored = readStored<{ mode: TripMode; period: string }>(MODE_KEY);
  return stored && stored.period === periodKey(new Date()) && stored.mode === 'night' ? 'night' : 'day';
}

/**
 * ☀️ 낮 여행 / 🌙 밤 여행.
 * - 모드는 사용자가 헤더에서 직접 고릅니다 (자동으로 바꾸지 않음).
 * - 밤 여행이면 <html class="night-trip">으로 Deep Navy 색상표를 켭니다 (src/index.css).
 */
export function useTripMode() {
  const [mode, setModeState] = useState<TripMode>(initialMode);

  const setMode = useCallback((next: TripMode) => {
    setModeState(next);
    writeStored(MODE_KEY, { mode: next, period: periodKey(new Date()) });
  }, []);

  useEffect(() => {
    const night = mode === 'night';
    document.documentElement.classList.toggle('night-trip', night);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode]);
  }, [mode]);

  return { mode, setMode };
}
