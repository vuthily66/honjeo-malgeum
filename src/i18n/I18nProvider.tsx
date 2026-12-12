import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BCP47, LANGUAGES, isLang, type Lang } from './types';
import { MESSAGES } from './messages';
import { I18nContext, placeNames, type I18nValue } from './context';

const STORAGE_KEY = 'jeju-weather-escape:lang';

/** 저장된 선택 → 브라우저 언어 → 한국어 순으로 첫 언어를 고릅니다 */
function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // 저장소를 못 쓰는 환경(사생활 보호 모드 등)은 무시
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag?.toLowerCase().split('-')[0];
    const match = LANGUAGES.find((language) => language.code === base);
    if (match) return match.code;
  }
  return 'ko';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 무시
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const t = MESSAGES[lang];
    return { lang, setLang, t, bcp47: BCP47[lang], place: placeNames(t, lang) };
  }, [lang, setLang]);

  // 문서 언어(lang)를 맞춰야 화면 읽기 프로그램 발음 · 한자 글꼴 · 하이픈 줄바꿈이 올바르게 동작합니다
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = value.t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', value.t.meta.description);
  }, [lang, value.t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
