import { useEffect, useSyncExternalStore } from 'react';

/**
 * 카카오맵 JavaScript SDK 불러오기.
 * VITE_KAKAO_MAP_KEY(JavaScript 키)가 없거나 불러오지 못하면(도메인 미등록·오프라인) 그림 지도(JejuMap)를 씁니다.
 * JavaScript 키는 브라우저에 공개되는 키이고, 카카오에 등록한 도메인에서만 동작합니다. REST API 키·Admin 키는 넣지 마세요.
 */
const KEY = import.meta.env.VITE_KAKAO_MAP_KEY?.trim() ?? '';
const TIMEOUT_MS = 12_000;

/* SDK에서 쓰는 부분만 적은 타입 */
export interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}
export interface KakaoShape {
  setMap(map: KakaoMap | null): void;
}
export interface KakaoOverlay extends KakaoShape {
  setPosition(position: KakaoLatLng): void;
  setZIndex(zIndex: number): void;
}
export interface KakaoMap {
  setMapTypeId(id: number): void;
  setCenter(position: KakaoLatLng): void;
  getLevel(): number;
  setLevel(level: number): void;
  relayout(): void;
  /** 좌표 → 지도 칸 안의 픽셀 자리 */
  getProjection(): { containerPointFromCoords(position: KakaoLatLng): { x: number; y: number } };
}
export interface KakaoMaps {
  load(callback: () => void): void;
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level: number; scrollwheel?: boolean }) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: HTMLElement;
    xAnchor: number;
    yAnchor: number;
    zIndex: number;
    clickable: boolean;
  }) => KakaoOverlay;
  Polyline: new (options: Record<string, unknown>) => KakaoShape;
  Circle: new (options: Record<string, unknown>) => KakaoShape;
  MapTypeId: { ROADMAP: number; HYBRID: number };
  /** 장소 검색 (libraries=services) */
  services?: {
    Places: new () => {
      keywordSearch(keyword: string, callback: (data: Record<string, unknown>[], status: string) => void, options?: { rect?: string; size?: number; location?: KakaoLatLng; radius?: number }): void;
      categorySearch(code: string, callback: (data: Record<string, unknown>[], status: string) => void, options: { location: KakaoLatLng; radius: number; sort?: string }): void;
    };
    Status: { OK: string; ZERO_RESULT: string };
    SortBy: { DISTANCE: string };
  };
  event: {
    addListener(target: KakaoMap, type: string, handler: (event: { latLng: KakaoLatLng }) => void): void;
    removeListener(target: KakaoMap, type: string, handler: (event: { latLng: KakaoLatLng }) => void): void;
  };
}

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

type Status = 'off' | 'loading' | 'ready' | 'failed';
let status: Status = KEY ? 'loading' : 'off';
let started = false;
const listeners = new Set<() => void>();

function finish(next: Status) {
  if (status !== 'loading') return;
  status = next;
  listeners.forEach((listener) => listener());
}

function load() {
  if (started || !KEY) return;
  started = true;
  const script = document.createElement('script');
  script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(KEY)}&autoload=false&libraries=services`;
  script.async = true;
  script.onload = () => {
    if (window.kakao?.maps) window.kakao.maps.load(() => finish('ready'));
    else finish('failed');
  };
  script.onerror = () => {
    console.warn('카카오맵을 불러오지 못했어요. JavaScript 키와 등록한 도메인을 확인하세요. 그림 지도를 대신 보여 줍니다.');
    finish('failed');
  };
  document.head.append(script);
  window.setTimeout(() => finish('failed'), TIMEOUT_MS);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** 지도를 안 띄운 화면(검색)에서도 SDK를 쓰도록 */
export function loadKakaoMaps(): Promise<KakaoMaps> {
  load();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (status === 'loading') return false;
      if (status === 'ready' && window.kakao) resolve(window.kakao.maps);
      else reject(new Error('KAKAO'));
      return true;
    };
    if (check()) return;
    const stop = subscribe(() => check() && stop());
  });
}

export function useKakaoMaps(): Status {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, () => status);
}
