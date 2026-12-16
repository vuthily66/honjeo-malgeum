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
  setBounds(bounds: unknown, top?: number, right?: number, bottom?: number, left?: number): void;
  setCenter(position: KakaoLatLng): void;
  getLevel(): number;
  setLevel(level: number): void;
  relayout(): void;
}
export interface KakaoMaps {
  load(callback: () => void): void;
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level: number; scrollwheel?: boolean }) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new (southWest: KakaoLatLng, northEast: KakaoLatLng) => unknown;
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
  MapTypeId: { HYBRID: number };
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
  script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(KEY)}&autoload=false`;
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

export function useKakaoMaps(): Status {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, () => status);
}
