import { useEffect, useState, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { withBase } from '../lib/basePath';
import { onConsoleCommand, postToConsole } from '../lib/consoleBridge';
import { LOGIN_REQUIRED, startKakaoLogin, useLogin } from '../lib/share';
import { Brand } from './Header';
import { LanguageSwitcher } from './LanguageSwitcher';

/**
 * 카카오로 로그인해야 앱을 엽니다. 로그인 전에는 앱을 그리지 않아 날씨·위치·CCTV 요청도 시작하지 않습니다.
 * Supabase 설정이 없는 곳(로컬 개발 · GitHub Pages 사본)에서는 로그인할 방법이 없으므로 바로 엽니다.
 */
export function LoginGate({ children }: { children: ReactNode }) {
  return LOGIN_REQUIRED ? <Gate>{children}</Gate> : <>{children}</>;
}

function Gate({ children }: { children: ReactNode }) {
  const { status, notice } = useLogin();
  return status === 'in' ? <>{children}</> : <LoginScreen checking={status === 'checking'} notice={notice} />;
}

function LoginScreen({ checking, notice }: { checking: boolean; notice: 'failed' | 'left' | null }) {
  const { t, lang, setLang } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const docHash = lang === 'ko' ? '' : '#en';

  // PC 폰 목업과 언어를 맞춤 (앱이 열리면 App이 이어받음)
  useEffect(() => {
    const stop = onConsoleCommand((command) => {
      if (command.type === 'lang') setLang(command.value);
    });
    postToConsole({ type: 'theme', night: false });
    return stop;
  }, [setLang]);
  useEffect(() => postToConsole({ type: 'lang', value: lang }), [lang]);

  // 카카오 화면에서 뒤로 돌아오면(bfcache) 버튼을 다시 누를 수 있게
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const login = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await startKakaoLogin();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const message = failed || notice === 'failed' ? t.share.gateFailed : notice === 'left' ? t.share.left : null;
  const link =
    'rounded font-semibold text-slate-600 underline underline-offset-2 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500';

  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-b from-sky-100 via-sky-50 to-amber-50 px-5 pt-[calc(var(--safe-top)+1rem)] pb-[calc(var(--safe-bottom)+1.5rem)]">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-8">
        <Brand />
        <p className="text-sm leading-relaxed text-slate-600">{t.share.gateLead}</p>
        {checking ? (
          <p role="status" className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-500">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            {t.share.gateChecking}
          </p>
        ) : (
          <div>
            {message && (
              <p role="alert" className="mb-3 rounded-2xl bg-white p-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">
                {message}
              </p>
            )}
            {/* 카카오 로그인 버튼 색(#FEE500)은 카카오 디자인 가이드 */}
            <button
              type="button"
              disabled={busy}
              onClick={() => void login()}
              className="w-full rounded-xl bg-[#FEE500] px-5 py-3.5 text-base font-extrabold text-[#191919] transition hover:brightness-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              {t.share.kakao}
            </button>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {t.share.consent}{' '}
              <a className={link} href={`${withBase('terms.html')}${docHash}`} target="_blank" rel="noopener">
                {t.share.terms}
              </a>
              {' · '}
              <a className={link} href={`${withBase('privacy.html')}${docHash}`} target="_blank" rel="noopener">
                {t.share.privacy}
              </a>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
