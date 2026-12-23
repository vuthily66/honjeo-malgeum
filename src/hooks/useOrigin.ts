import { createContext, useContext } from 'react';
import { AIRPORT, type Origin, type OriginChoice } from '../lib/directions';

export interface OriginState {
  origin: Origin;
  choice: OriginChoice;
  choose: (choice: OriginChoice) => void;
  /** 현재 위치를 확인하는 중 */
  locating: boolean;
}

export const OriginContext = createContext<OriginState>({
  origin: { kind: 'airport', ...AIRPORT },
  choice: { mode: 'auto' },
  choose: () => undefined,
  locating: false,
});

export const useOrigin = () => useContext(OriginContext);
