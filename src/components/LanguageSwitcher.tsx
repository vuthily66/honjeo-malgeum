import { ChevronDown, Languages } from 'lucide-react';
import { LANGUAGES, isLang } from '../i18n/types';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';

/**
 * 전체 화면 언어 전환기.
 * 넓은 화면: `한국어 | EN | Tiếng Việt | 中文 | 日本語 | Русский` 버튼 줄 · 좁은 화면: 같은 목록의 드롭다운
 */
interface LanguageSwitcherProps {
  className?: string;
  /** 휴대폰에서는 아이콘만 (누르면 같은 목록) */
  iconOnMobile?: boolean;
}

export function LanguageSwitcher({ className, iconOnMobile }: LanguageSwitcherProps) {
  const { lang, setLang, t } = useI18n();

  return (
    <div className={cn('shrink-0', className)}>
      <div
        role="group"
        aria-label={t.common.language}
        className="hidden items-center divide-x divide-slate-200 rounded-full bg-white py-1 shadow-xs ring-1 ring-slate-200 lg:flex"
      >
        {LANGUAGES.map((language) => {
          const active = language.code === lang;
          return (
            <button
              key={language.code}
              type="button"
              lang={language.code}
              aria-pressed={active}
              onClick={() => setLang(language.code)}
              className={cn(
                'mx-0 px-2.5 text-xs font-bold whitespace-nowrap transition first:pl-3 last:pr-3 focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                active ? 'text-sky-700' : 'text-slate-500 hover:text-slate-900',
              )}
            >
              <span className={cn('rounded-full px-1.5 py-0.5', active && 'bg-sky-100')}>{language.label}</span>
            </button>
          );
        })}
      </div>

      <label className="relative flex items-center lg:hidden">
        <span className="sr-only">{t.common.language}</span>
        <Languages aria-hidden className={cn('pointer-events-none absolute left-2.5 size-4 text-sky-600', iconOnMobile && 'max-md:left-3.5')} />
        <select
          value={lang}
          onChange={(event) => {
            if (isLang(event.target.value)) setLang(event.target.value);
          }}
          className={cn(
            'appearance-none rounded-full border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-bold text-slate-700 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
            iconOnMobile && 'max-md:size-11 max-md:p-0 max-md:text-transparent',
          )}
        >
          {LANGUAGES.map((language) => (
            <option key={language.code} value={language.code} lang={language.code} className="text-slate-700">
              {language.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className={cn('pointer-events-none absolute right-2 size-3.5 text-slate-400', iconOnMobile && 'max-md:hidden')} />
      </label>
    </div>
  );
}
