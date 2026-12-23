import { useState, type FormEvent } from 'react';
import { Bot, Search } from 'lucide-react';
import { useI18n } from '../i18n/context';

/** 홈 맨 위: 한 줄 인사 */
export function HomeGreeting({ nightTrip }: { nightTrip: boolean }) {
  const { t } = useI18n();
  return (
    <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
      {nightTrip ? t.home.headlineNight1 : t.home.headline1}{' '}
      <span className="text-sunset-ink">{nightTrip ? t.home.headlineNight2 : t.home.headline2}</span>
    </h2>
  );
}

/** 검색창 → AI 도우미에게 질문 */
export function AskBar({ onAsk }: { onAsk: (text: string) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const question = text.trim();
    if (!question) return;
    onAsk(question);
    setText('');
  };

  return (
    <form role="search" onSubmit={submit} className="flex max-w-2xl items-center gap-3">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{t.home.searchLabel}</span>
        <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t.home.searchPlaceholder}
          enterKeyHint="search"
          className="h-12 w-full rounded-full border-[1.5px] border-sky-400 bg-white pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 sm:text-sm"
        />
      </label>
      {/* 휴대폰은 키보드의 검색 키와 하단 ‘AI 가이드’ 탭이 있어 숨김 */}
      <button
        type="submit"
        aria-label={t.home.askButton}
        title={t.home.searchLabel}
        className="hidden size-12 shrink-0 place-items-center rounded-full bg-white text-sky-600 shadow-soft ring-1 ring-slate-100 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 md:grid"
      >
        <Bot aria-hidden className="size-5" />
      </button>
    </form>
  );
}
