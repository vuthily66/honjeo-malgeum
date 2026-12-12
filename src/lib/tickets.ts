import { useSyncExternalStore } from 'react';
import type { RegionId } from '../types/weather';
import { TICKET_TYPES, type TicketType } from '../data/spotInfo';
import { COUPON_IDS, type CouponId, type Counts } from './booking';

/**
 * 내 티켓함 — 데모 결제로 받은 모바일 티켓을 이 기기(localStorage)에만 저장합니다.
 * 실제 결제·입장 시스템과 연결되어 있지 않으며, 화면과 QR에 ‘DEMO’를 표시합니다.
 */

export interface Ticket {
  id: string;
  /** 화면에 보여 주는 티켓 번호 (예: JE-7KQ2MX) */
  code: string;
  spotId: string;
  kind: 'day' | 'night';
  regionId: RegionId;
  /** 예매 당시 한국어 이름 (관광지 데이터가 바뀌어도 티켓은 그대로 보이게) */
  koName: string;
  /** 방문일 'YYYY-MM-DD' (KST) */
  date: string;
  counts: Counts;
  regular: number;
  total: number;
  saved: number;
  couponId: CouponId | null;
  createdAt: string;
  usedAt: string | null;
}

const KEY = 'jeju-weather-escape:tickets';
const listeners = new Set<() => void>();
let cache: readonly Ticket[] | null = null;

function isTicket(value: unknown): value is Ticket {
  const t = value as Ticket | null;
  return (
    !!t &&
    typeof t.id === 'string' &&
    typeof t.code === 'string' &&
    typeof t.spotId === 'string' &&
    (t.kind === 'day' || t.kind === 'night') &&
    typeof t.date === 'string' &&
    typeof t.total === 'number' &&
    typeof t.saved === 'number' &&
    !!t.counts &&
    TICKET_TYPES.every((type) => Number.isInteger(t.counts[type])) &&
    (t.couponId === null || COUPON_IDS.includes(t.couponId)) &&
    (t.usedAt === null || typeof t.usedAt === 'string')
  );
}

function read(): readonly Ticket[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(parsed) ? parsed.filter(isTicket) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: readonly Ticket[]) {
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

/** 내 티켓 목록 (최근 예매 순) */
export function useTickets(): readonly Ticket[] {
  return useSyncExternalStore(subscribe, read, () => []);
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('');
}

export type NewTicket = Omit<Ticket, 'id' | 'code' | 'createdAt' | 'usedAt'>;

export function addTicket(input: NewTicket): Ticket {
  const ticket: Ticket = {
    ...input,
    id: crypto.randomUUID?.() ?? `${Date.now()}-${randomCode(8)}`,
    code: `JE-${randomCode(6)}`,
    createdAt: new Date().toISOString(),
    usedAt: null,
  };
  write([ticket, ...read()]);
  return ticket;
}

export function markTicketUsed(id: string) {
  write(read().map((ticket) => (ticket.id === id && !ticket.usedAt ? { ...ticket, usedAt: new Date().toISOString() } : ticket)));
}

export function removeTicket(id: string) {
  write(read().filter((ticket) => ticket.id !== id));
}

/** QR에 담는 내용 — DEMO 표시 + 티켓 번호 · 관광지 · 방문일 · 인원 */
export const ticketQrText = (ticket: Ticket) =>
  `JEJU-ESCAPE-DEMO|${ticket.code}|${ticket.spotId}|${ticket.date}|${TICKET_TYPES.map(
    (type: TicketType) => `${type[0].toUpperCase()}${ticket.counts[type]}`,
  ).join('')}`;
