import type { Lang } from './types';

interface SpeechUnits {
  celsius: string;
  degree: string;
  ms: string;
  mm: string;
  km: string;
  /** 숫자와 단위 사이 띄어쓰기 (중국어·일본어는 붙여 읽습니다) */
  gap: string;
}

/** TTS가 기호를 그대로 읽거나 건너뛰지 않도록 언어별로 풀어 쓴 단위 */
const UNITS: Record<Lang, SpeechUnits> = {
  ko: { celsius: '도', degree: '도', ms: '미터 퍼 세컨드', mm: '밀리미터', km: '킬로미터', gap: ' ' },
  en: { celsius: 'degrees Celsius', degree: 'degrees', ms: 'meters per second', mm: 'millimeters', km: 'kilometers', gap: ' ' },
  vi: { celsius: 'độ C', degree: 'độ', ms: 'mét trên giây', mm: 'mi-li-mét', km: 'ki-lô-mét', gap: ' ' },
  zh: { celsius: '摄氏度', degree: '度', ms: '米每秒', mm: '毫米', km: '公里', gap: '' },
  ja: { celsius: '度', degree: '度', ms: 'メートル毎秒', mm: 'ミリ', km: 'キロ', gap: '' },
  ru: { celsius: 'градусов Цельсия', degree: 'градусов', ms: 'метров в секунду', mm: 'миллиметров', km: 'километров', gap: ' ' },
};

const NUMBER = String.raw`(-?\d+(?:[.,]\d+)?)`;

/**
 * 음성 합성 전에 화면용 문장을 읽기 좋은 문장으로 바꿉니다.
 * - `°C` → 섭씨 표현, 남은 `°` → 각도 표현, `m/s` → 초속 표현 (언어별)
 * - 이모지·장식 기호는 지워서 TTS가 "태양 이모지" 같은 말을 하지 않게 합니다
 */
export function formatTextForSpeech(text: string, lang: Lang): string {
  const unit = UNITS[lang];
  const withUnit = (word: string) => (_match: string, value: string) => `${value}${unit.gap}${word}`;

  return (
    text
      // 순서 중요: °C를 먼저 바꿔야 남은 °가 '도/degrees'로 잘못 읽히지 않습니다
      .replace(new RegExp(`${NUMBER}\\s*(?:°\\s*C|℃)`, 'g'), withUnit(unit.celsius))
      .replace(/°\s*C|℃/g, unit.celsius)
      .replace(new RegExp(`${NUMBER}\\s*°`, 'g'), withUnit(unit.degree))
      .replace(/°/g, unit.degree)
      .replace(new RegExp(`${NUMBER}\\s*m\\s*/\\s*s\\b`, 'gi'), withUnit(unit.ms))
      .replace(/\bm\s*\/\s*s\b/gi, unit.ms)
      .replace(new RegExp(`${NUMBER}\\s*mm\\b`, 'g'), withUnit(unit.mm))
      .replace(new RegExp(`${NUMBER}\\s*km\\b`, 'g'), withUnit(unit.km))
      // 이모지 (변형 선택자·ZWJ·피부색 포함)는 지우고, 문장 사이에 있던 자리는 쉼표(쉬어 읽기)로
      .replace(/\s*[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]+\s*/gu, ', ')
      .replace(/\s*[→·・•|]\s*/g, ', ')
      .replace(/\s*,\s*(,\s*)+/g, ', ')
      // 문장부호·괄호 바로 앞·뒤나 문장 끝에 남은 쉼표 정리
      .replace(/\s*,\s*(?=[.!?。！？，、,:;：）)（(]|$)/g, ' ')
      .replace(/(^|[.!?。！？，、:：(（])\s*,\s*/g, '$1 ')
      .replace(/\s{2,}/g, ' ')
      .trim()
  );
}
