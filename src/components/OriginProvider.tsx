import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { OriginContext } from '../hooks/useOrigin';
import type { useUserLocation } from '../hooks/useUserLocation';
import { resolveOrigin, type OriginChoice, type Stop } from '../lib/directions';
import { daySpot, nightSpot } from '../lib/search';

const KEY = 'jeju-weather-escape:origin';

function savedChoice(): OriginChoice {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as OriginChoice | null;
    if (value && ['airport', 'gps', 'place'].includes(value.mode)) return value;
  } catch {
    /* 저장소를 못 쓰면 고르지 않은 상태 */
  }
  return { mode: 'auto' };
}

function pickedStop(choice: OriginChoice): Stop | null {
  if (choice.mode !== 'place') return null;
  if (choice.kind === 'day') {
    const spot = daySpot(choice.id);
    return spot ? { name: spot.name, position: spot.position } : null;
  }
  const spot = nightSpot(choice.id);
  return spot?.position ? { name: spot.name.ko, position: spot.position } : null;
}

export function OriginProvider({ userLocation, children }: { userLocation: ReturnType<typeof useUserLocation>; children: ReactNode }) {
  const [choice, setChoice] = useState(savedChoice);
  const { location, locating, locate } = userLocation;

  const choose = useCallback(
    (next: OriginChoice) => {
      setChoice(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* 저장하지 못해도 이번에는 적용 */
      }
      if (next.mode === 'gps') void locate();
    },
    [locate],
  );

  const value = useMemo(
    () => ({ origin: resolveOrigin(choice, location?.position ?? null, pickedStop(choice)), choice, choose, locating }),
    [choice, choose, location, locating],
  );
  return <OriginContext value={value}>{children}</OriginContext>;
}
