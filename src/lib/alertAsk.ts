/** ‘날씨가 바뀌면 알려 드릴까요?’를 언제 물어볼지 — 거절한 사람을 귀찮게 하지 않게 이 기기에 기억 */

/** 앱을 이만큼 보고 있었으면 물어봄. 찜을 하면 기다리지 않고 바로 */
export const ASK_AFTER_SECONDS = 30;
const REST_DAYS = 7;
const MAX_ASKS = 2;
const KEY = 'jeju-weather-escape:alert-ask';

export interface AskRecord {
  /** 마지막으로 답한 때 (ms) */
  at: number;
  /** 지금까지 답한 횟수 */
  count: number;
}

export function mayAsk(record: AskRecord | null, now: number): boolean {
  if (!record) return true;
  return record.count < MAX_ASKS && now - record.at >= REST_DAYS * 86_400_000;
}

export function readAsk(): AskRecord | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<AskRecord> | null;
    return saved && Number.isFinite(saved.at) && Number.isFinite(saved.count) ? (saved as AskRecord) : null;
  } catch {
    return null;
  }
}

function write(record: AskRecord) {
  try {
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch {
    // 저장소를 못 쓰면 이번 화면에서만 다시 묻지 않음
  }
}

/** 카드에 답함: 며칠 쉬었다가 한 번만 더 물어봄 */
export const recordAnswer = () => write({ at: Date.now(), count: (readAsk()?.count ?? 0) + 1 });

/** 설정에서 직접 끈 사람에게는 다시 묻지 않음 */
export const stopAsking = () => write({ at: Date.now(), count: MAX_ASKS });
