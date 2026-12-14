import { useEffect, useState } from 'react';
import type { LatLng } from '../data/jeju';
import { locateRegion } from '../data/jejuGeo';
import { withBase } from '../lib/basePath';
import type { RegionId } from '../types/weather';

/**
 * 제주 행사·축제 — 한국관광공사 TourAPI(국문 관광정보 서비스) searchFestival2
 * 인증키는 서버에만 있고(/api/tour → server/apiProxy.mjs), 여기서는 목록만 받습니다.
 * 키가 없거나 활용신청이 아직이면 조용히 숨깁니다 (지도·목록 모두 표시 안 함).
 */
export interface Festival {
  id: string;
  /** 행사 이름 (TourAPI 국문 자료라 한국어) */
  title: string;
  /** YYYY-MM-DD */
  start: string;
  end: string;
  position: LatLng | null;
  region: RegionId | null;
  address: string;
}

export type FestivalState =
  | { status: 'loading' }
  | { status: 'ready'; festivals: Festival[]; today: string }
  | { status: 'unavailable' };

/** 오늘부터 며칠 안에 시작하는 행사까지 보여 줄지 */
export const FESTIVAL_DAYS_AHEAD = 30;
/** 지도 핀은 진행 중이거나 이 날수 안에 시작하는 행사만 (너무 붐비지 않게) */
export const FESTIVAL_PIN_DAYS = 14;

const CACHE_KEY = 'jeju-weather-escape:festivals';
const CACHE_MS = 60 * 60 * 1000;
const JEJU_REGION_CODE = '50'; // 법정동 시도 코드: 제주특별자치도

const kstDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(date); // YYYY-MM-DD
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);
const dashed = (yyyymmdd: string) => `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;

/** 두 YYYY-MM-DD 사이 날수 (b − a) */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

interface TourItem {
  contentid?: string | number;
  title?: string;
  eventstartdate?: string | number;
  eventenddate?: string | number;
  mapx?: string | number;
  mapy?: string | number;
  addr1?: string;
  addr2?: string;
}

function toFestival(item: TourItem): Festival | null {
  const start = String(item.eventstartdate ?? '');
  const end = String(item.eventenddate ?? '') || start;
  const title = (item.title ?? '').trim();
  if (!/^\d{8}$/.test(start) || !/^\d{8}$/.test(end) || !title || item.contentid === undefined) return null;
  const lng = Number(item.mapx);
  const lat = Number(item.mapy);
  const position: LatLng | null = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? [lat, lng] : null;
  return {
    id: String(item.contentid),
    title,
    start: dashed(start),
    end: dashed(end),
    position,
    region: position ? locateRegion(position) : null,
    address: [item.addr1, item.addr2].filter(Boolean).join(' ').trim(),
  };
}

async function download(now: Date): Promise<Festival[]> {
  // 이미 시작해 진행 중인 행사도 받으려고 시작일 기준을 넉넉히 앞당겨 묻고, 아래에서 날짜로 거릅니다
  const from = kstDate(addDays(now, -120)).replaceAll('-', '');
  const params = new URLSearchParams({
    MobileOS: 'ETC',
    MobileApp: 'HonjeoMalgeum',
    _type: 'json',
    numOfRows: '300',
    pageNo: '1',
    arrange: 'A',
    lDongRegnCd: JEJU_REGION_CODE,
    eventStartDate: from,
  });
  const response = await fetch(withBase(`api/tour/B551011/KorService2/searchFestival2?${params}`), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as {
    response?: { header?: { resultCode?: string }; body?: { items?: { item?: TourItem | TourItem[] } | '' } };
  };
  if (body.response?.header?.resultCode !== '0000') throw new Error('TOUR_API');
  const items = body.response.body?.items;
  const list = items && typeof items === 'object' ? items.item ?? [] : [];
  return (Array.isArray(list) ? list : [list]).map(toFestival).filter((f): f is Festival => f !== null);
}

/** 진행 중이거나 곧 시작하는 행사만, 진행 중 → 가까운 시작일 순 */
export function upcomingFestivals(all: readonly Festival[], today: string): Festival[] {
  const limit = kstDate(addDays(new Date(`${today}T12:00:00+09:00`), FESTIVAL_DAYS_AHEAD));
  const seen = new Set<string>();
  return all
    .filter((f) => f.end >= today && f.start <= limit && !seen.has(f.id) && seen.add(f.id))
    .sort((a, b) => Number(b.start <= today) - Number(a.start <= today) || a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

let shared: Promise<Festival[]> | null = null;

function loadFestivals(now: Date): Promise<Festival[]> {
  const today = kstDate(now);
  try {
    const cached = JSON.parse(window.sessionStorage.getItem(CACHE_KEY) ?? 'null') as {
      at: number;
      today: string;
      festivals: Festival[];
    } | null;
    if (cached && cached.today === today && now.getTime() - cached.at < CACHE_MS) return Promise.resolve(cached.festivals);
  } catch {
    // 무시
  }
  shared ??= download(now).then((festivals) => {
    try {
      window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: now.getTime(), today, festivals }));
    } catch {
      // 무시
    }
    return festivals;
  });
  shared.catch(() => {
    shared = null;
  });
  return shared;
}

export function useFestivals(): FestivalState {
  const [state, setState] = useState<FestivalState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    const now = new Date();
    const today = kstDate(now);
    loadFestivals(now)
      .then((all) => alive && setState({ status: 'ready', festivals: upcomingFestivals(all, today), today }))
      .catch(() => alive && setState({ status: 'unavailable' }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
