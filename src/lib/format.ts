const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export const pad2 = (value: number) => String(value).padStart(2, '0');
export const round1 = (value: number) => Math.round(value * 10) / 10;

/** KST 시각을 getUTC* 메서드로 읽을 수 있도록 옮긴 Date (브라우저 시간대와 무관하게 KST 표시) */
export function toKst(date: Date): Date {
  return new Date(date.getTime() + KST_OFFSET_MS);
}

/** 2026.12.12 (토) 14:32:05 */
export function formatKstDateTime(date: Date): string {
  const k = toKst(date);
  return `${k.getUTCFullYear()}.${pad2(k.getUTCMonth() + 1)}.${pad2(k.getUTCDate())} (${WEEKDAYS[k.getUTCDay()]}) ${pad2(
    k.getUTCHours(),
  )}:${pad2(k.getUTCMinutes())}:${pad2(k.getUTCSeconds())}`;
}

/** 14:32 */
export function formatKstClock(date: Date): string {
  const k = toKst(date);
  return `${pad2(k.getUTCHours())}:${pad2(k.getUTCMinutes())}`;
}

/** 관측 기준 시각 → 14:00 */
export function formatObservedAt(iso: string): string {
  return formatKstClock(new Date(iso));
}

/** 관측 기준 시각 → 2026-12-12 14:00 */
export function formatObservedFull(iso: string): string {
  const k = toKst(new Date(iso));
  return `${k.getUTCFullYear()}-${pad2(k.getUTCMonth() + 1)}-${pad2(k.getUTCDate())} ${pad2(k.getUTCHours())}:${pad2(
    k.getUTCMinutes(),
  )}`;
}

/** 정시로 내림 (KST는 UTC와 정시 단위로 차이 나므로 UTC 기준 내림과 같음) */
export function floorToHour(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 3_600_000) * 3_600_000);
}

/** KST 기준 월(1~12) */
export function kstMonth(date: Date): number {
  return toKst(date).getUTCMonth() + 1;
}

/** KST 기준 시각(시 + 분/60) */
export function kstHourFloat(date: Date): number {
  const k = toKst(date);
  return k.getUTCHours() + k.getUTCMinutes() / 60;
}

type JosaPair = '은/는' | '이/가' | '을/를' | '과/와' | '으로/로' | '이에요/예요';

/** 받침 유무에 맞는 조사를 고릅니다. (예: 애월·한림 + 은/는 → 은) */
export function josa(word: string, pair: JosaPair): string {
  const [withFinal, withoutFinal] = pair.split('/') as [string, string];
  const trimmed = word.trim();
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) return withFinal;
  const finalConsonant = (code - 0xac00) % 28;
  if (pair === '으로/로') return finalConsonant === 0 || finalConsonant === 8 ? withoutFinal : withFinal;
  return finalConsonant > 0 ? withFinal : withoutFinal;
}

export const withJosa = (word: string, pair: JosaPair) => `${word}${josa(word, pair)}`;

const WIND_DIRECTIONS = [
  '북',
  '북북동',
  '북동',
  '동북동',
  '동',
  '동남동',
  '남동',
  '남남동',
  '남',
  '남남서',
  '남서',
  '서남서',
  '서',
  '서북서',
  '북서',
  '북북서',
] as const;

/** 풍향(°) → 북서풍 */
export function windDirLabel(degree: number): string {
  const index = Math.round((((degree % 360) + 360) % 360) / 22.5) % 16;
  return `${WIND_DIRECTIONS[index]}풍`;
}

/** 75 → 1시간 15분 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}시간 ${rest}분` : `${hours}시간`;
}

/** 지금부터 n분 뒤 KST 시각 → 15:02 */
export function arrivalClock(minutes: number, from: Date = new Date()): string {
  return formatKstClock(new Date(from.getTime() + minutes * 60_000));
}
