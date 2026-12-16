import { useSyncExternalStore } from 'react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { STRONG_WIND_MS } from './weatherLogic';
import { kstDateKey } from './booking';

/**
 * 💬 커뮤니티 날씨 제보 · ☀️ 맑음 포인트 (DEMO)
 * 내 제보·포인트·쿠폰은 이 기기(localStorage)에 저장합니다. 로그인한 사람의 제보는 lib/share.ts가 서버에도 올립니다.
 * 다른 여행자 제보는 지금 날씨로 만든 예시(sampleReports)이고, 화면에 ‘예시’로 표시합니다.
 */

export type ReportKind = 'sunny' | 'cloudy' | 'rain' | 'wind';
export const REPORT_KINDS: readonly ReportKind[] = ['sunny', 'cloudy', 'rain', 'wind'];

/** 포인트 규칙 */
export const POINTS = {
  report: 10,
  /** 하루에 포인트를 받는 제보 횟수 */
  reportDailyCap: 5,
  helpful: 1,
  /** 하루에 ‘도움돼요’로 받는 포인트 한도 */
  helpfulDailyCap: 10,
  /** 쿠폰 1장 값 */
  redeemCost: 100,
} as const;
/** 같은 권역 다시 제보까지 (분) */
export const REPORT_COOLDOWN_MIN = 10;
export const NOTE_MAX = 80;

export interface Report {
  id: string;
  regionId: RegionId;
  kind: ReportKind;
  note: string;
  createdAt: string;
  /** 다른 여행자의 ‘도움돼요’ 수 (내 표 제외) */
  helpful: number;
  mine: boolean;
  /** 지금 날씨로 만든 예시 제보 */
  sample: boolean;
  /** 예시 제보의 별명 번호 */
  nick?: number;
  /** 다른 여행자와 나눈 제보 (lib/share.ts). 없으면 이 기기에만 있음 */
  shared?: boolean;
  /** 나눈 제보의 작성자 닉네임 */
  author?: string;
}

type PointReason = 'report' | 'helpful' | 'redeem';
interface PointEntry {
  reason: PointReason;
  points: number;
  at: string;
  regionId?: RegionId;
}

export interface Voucher {
  id: string;
  createdAt: string;
  usedAt: string | null;
  ticketId: string | null;
}

interface Store {
  reports: Report[];
  /** 내가 ‘도움돼요’를 누른 제보 id */
  helped: string[];
  ledger: PointEntry[];
  vouchers: Voucher[];
}

const KEY = 'jeju-weather-escape:community';
const EMPTY: Store = { reports: [], helped: [], ledger: [], vouchers: [] };
const listeners = new Set<() => void>();
let cache: Store | null = null;

const isRegion = (value: unknown): value is RegionId =>
  ['jeju-city', 'aewol-hallim', 'seongsan-gujwa', 'seogwipo-jungmun', 'pyoseon-namwon', 'hallasan'].includes(value as string);
export const isReportKind = (value: unknown): value is ReportKind => REPORT_KINDS.includes(value as ReportKind);

function sanitize(raw: unknown): Store {
  const value = (raw ?? {}) as Partial<Store>;
  const reports = Array.isArray(value.reports)
    ? value.reports.filter(
        (r): r is Report =>
          !!r && typeof r.id === 'string' && isRegion(r.regionId) && isReportKind(r.kind) && typeof r.note === 'string' && typeof r.createdAt === 'string',
      )
    : [];
  return {
    reports: reports.map((r) => ({ ...r, note: r.note.slice(0, NOTE_MAX), helpful: 0, mine: true, sample: false })),
    helped: Array.isArray(value.helped) ? value.helped.filter((id): id is string => typeof id === 'string') : [],
    ledger: Array.isArray(value.ledger)
      ? value.ledger.filter((e): e is PointEntry => !!e && typeof e.points === 'number' && Number.isFinite(e.points) && typeof e.at === 'string')
      : [],
    vouchers: Array.isArray(value.vouchers)
      ? value.vouchers.filter((v): v is Voucher => !!v && typeof v.id === 'string' && (v.usedAt === null || typeof v.usedAt === 'string'))
      : [],
  };
}

function read(): Store {
  if (cache) return cache;
  try {
    cache = sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: Store) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 저장 공간이 없거나 막힌 경우: 이번 화면에서만 유지
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 다른 탭·폰 목업 창에서 바뀐 경우
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useCommunity(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/* ── 포인트 ── */

export const balanceOf = (store: Store) => Math.max(0, store.ledger.reduce((sum, entry) => sum + entry.points, 0));
export const unusedVouchers = (store: Store) => store.vouchers.filter((voucher) => !voucher.usedAt);

const today = (iso: string, now: Date) => kstDateKey(new Date(iso)) === kstDateKey(now);
const earnedToday = (store: Store, reason: PointReason, now: Date) =>
  store.ledger.filter((entry) => entry.reason === reason && today(entry.at, now));

/** 오늘 제보로 더 받을 수 있는 포인트 (0이면 한도) */
export function reportPointsLeft(store: Store, now = new Date()): number {
  return earnedToday(store, 'report', now).filter((entry) => entry.points > 0).length < POINTS.reportDailyCap ? POINTS.report : 0;
}

/** 같은 권역을 다시 제보할 수 있을 때까지 남은 분 (0이면 지금 가능) */
export function cooldownLeft(store: Store, regionId: RegionId, now = new Date()): number {
  const last = store.ledger
    .filter((entry) => entry.reason === 'report' && entry.regionId === regionId)
    .reduce((latest, entry) => Math.max(latest, Date.parse(entry.at)), 0);
  const left = REPORT_COOLDOWN_MIN - (now.getTime() - last) / 60_000;
  return left > 0 ? Math.ceil(left) : 0;
}

const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export type PostResult = { ok: true; points: number } | { ok: false; cooldown: number };

/** sharedId: 서버에도 올린 제보면 그 id */
export function postReport(input: { regionId: RegionId; kind: ReportKind; note: string }, sharedId?: string): PostResult {
  const store = read();
  const now = new Date();
  const wait = cooldownLeft(store, input.regionId, now);
  if (wait > 0) return { ok: false, cooldown: wait };
  const points = reportPointsLeft(store, now);
  const at = now.toISOString();
  const report: Report = {
    id: sharedId ?? newId(),
    regionId: input.regionId,
    kind: input.kind,
    note: input.note.trim().slice(0, NOTE_MAX),
    createdAt: at,
    helpful: 0,
    mine: true,
    sample: false,
    ...(sharedId ? { shared: true } : {}),
  };
  write({
    ...store,
    reports: [report, ...store.reports].slice(0, 100),
    ledger: [...store.ledger, { reason: 'report', points, at, regionId: input.regionId }],
  });
  return { ok: true, points };
}

/** 내 제보 지우기 (받은 포인트는 그대로) */
export function removeReport(id: string) {
  const store = read();
  write({ ...store, reports: store.reports.filter((report) => report.id !== id) });
}

/** ‘도움돼요’ 누르기·취소. 누를 때 오늘 한도 안이면 포인트를 받습니다. 받은 포인트를 돌려줍니다 */
export function toggleHelpful(id: string): number {
  const store = read();
  const now = new Date();
  if (store.helped.includes(id)) {
    write({ ...store, helped: store.helped.filter((helped) => helped !== id) });
    return 0;
  }
  const got = earnedToday(store, 'helpful', now).reduce((sum, entry) => sum + entry.points, 0);
  const points = got + POINTS.helpful <= POINTS.helpfulDailyCap ? POINTS.helpful : 0;
  write({
    ...store,
    helped: [...store.helped, id].slice(-300),
    ledger: points ? [...store.ledger, { reason: 'helpful', points, at: now.toISOString() }] : store.ledger,
  });
  return points;
}

/** 포인트 → 할인 티켓 쿠폰 1장 */
export function redeemVoucher(): boolean {
  const store = read();
  if (balanceOf(store) < POINTS.redeemCost) return false;
  const at = new Date().toISOString();
  write({
    ...store,
    ledger: [...store.ledger, { reason: 'redeem', points: -POINTS.redeemCost, at }],
    vouchers: [...store.vouchers, { id: newId(), createdAt: at, usedAt: null, ticketId: null }],
  });
  return true;
}

/** 티켓 발급에 쿠폰 1장 쓰기 */
export function spendVoucher(ticketId: string) {
  const store = read();
  const voucher = unusedVouchers(store)[0];
  if (!voucher) return;
  const at = new Date().toISOString();
  write({ ...store, vouchers: store.vouchers.map((v) => (v.id === voucher.id ? { ...v, usedAt: at, ticketId } : v)) });
}

/** 예매 화면용: 쓸 수 있는 맑음 포인트 쿠폰이 있는지 */
export function useHasVoucher(): boolean {
  return useSyncExternalStore(subscribe, () => unusedVouchers(read()).length > 0, () => false);
}

/* ── 날씨 → 제보 종류 · 예시 제보 ── */

export function kindOf(weather: DerivedWeather): ReportKind {
  if (weather.precipType !== 'none') return 'rain';
  if (weather.windSpeed >= STRONG_WIND_MS) return 'wind';
  return weather.sky === 'clear' ? 'sunny' : 'cloudy';
}

/** 문자열 → 0 이상 정수 (예시 제보를 매번 같게) */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 다른 여행자 제보 예시 — 권역마다 지금 날씨에 맞춘 1~2건을 30분 단위로 바꿔 만듭니다.
 * note는 비워 두고 화면에서 고른 언어의 예시 문장(noteIndex)으로 채웁니다.
 */
export function sampleReports(regions: Record<RegionId, DerivedWeather>, now: Date): Array<Report & { noteIndex: number }> {
  const slot = Math.floor(now.getTime() / 1_800_000);
  const result: Array<Report & { noteIndex: number }> = [];
  for (const regionId of Object.keys(regions) as RegionId[]) {
    const weather = regions[regionId];
    const count = 1 + (hash(`${regionId}:${slot}`) % 2);
    for (let i = 0; i < count; i += 1) {
      const h = hash(`${regionId}:${slot}:${i}`);
      // 바람 권역이라도 비가 함께 오면 비, 흐린 권역에서 가끔 ‘구름 사이로 해’ 같은 엇갈린 제보도
      const base = kindOf(weather);
      const kind: ReportKind = base === 'cloudy' && h % 5 === 0 ? 'sunny' : base;
      // 30분 구간 시작보다 0~40분 앞선 시각 → 시간이 지나면 ‘N분 전’이 자연스럽게 늘어남
      const minutesBefore = h % 41;
      result.push({
        id: `sample:${regionId}:${slot}:${i}`,
        regionId,
        kind,
        note: '',
        noteIndex: (h >>> 3) % 3,
        createdAt: new Date(slot * 1_800_000 - minutesBefore * 60_000).toISOString(),
        helpful: (h >>> 5) % 9,
        mine: false,
        sample: true,
        nick: (h >>> 7) % 7,
      });
    }
  }
  return result;
}
