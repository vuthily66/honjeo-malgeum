import { useEffect, useState, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { withBase } from '../lib/basePath';
import { onConsoleCommand, postToConsole } from '../lib/consoleBridge';
import { LOGIN_ENABLED, continueAsGuest, startKakaoLogin, useLogin } from '../lib/share';
import background from '../assets/login-background.webp';
import { LanguageSwitcher } from './LanguageSwitcher';

/**
 * 첫 화면에서 카카오로 로그인하거나 로그인 없이 둘러볼 수 있습니다. 고르기 전에는 앱을 그리지 않아 날씨·위치·CCTV 요청도 시작하지 않습니다.
 * Supabase 설정이 없는 곳(로컬 개발 · GitHub Pages 사본)에서는 로그인할 방법이 없으므로 바로 엽니다.
 */
export function LoginGate({ children }: { children: ReactNode }) {
  return LOGIN_ENABLED ? <Gate>{children}</Gate> : <>{children}</>;
}

function Gate({ children }: { children: ReactNode }) {
  const { status, notice } = useLogin();
  return status === 'in' || status === 'guest' ? <>{children}</> : <LoginScreen checking={status === 'checking'} notice={notice} />;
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
    'rounded font-semibold text-slate-700 underline underline-offset-2 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500';

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#b3def1] via-[#fdf6e3] to-[#cfe8f3]">
      {/*
        그림(9:16) 위쪽 56%는 제목과 풍경, 아래쪽은 빈 곳이라 안내와 버튼을 아래 칸에 놓습니다.
        내용이 길어지면 두 칸이 같은 비율로 함께 늘어나 그림의 풍경을 덮지 않습니다. 넓은 화면에서는 가운데 폭만 씁니다.
      */}
      <div
        className="relative mx-auto grid min-h-[max(100dvh,36rem)] w-full max-w-[30rem] grid-rows-[56fr_44fr] bg-cover bg-top"
        style={{ backgroundImage: `url("${background}")` }}
      >
        <div className="flex items-start justify-end px-5 pt-[calc(var(--safe-top)+0.75rem)]">
          <LanguageSwitcher />
        </div>
        <main className="mx-auto flex w-full max-w-sm flex-col justify-center gap-4 px-5 pt-4 pb-[calc(var(--safe-bottom)+1rem)]">
          {/* 제목은 그림에 한국어로 들어 있어, 다른 언어에서만 이름을 글자로도 보여 줍니다 */}
          <h1 className={lang === 'ko' ? 'sr-only' : 'text-center text-xl font-extrabold text-slate-900'}>{t.common.appName}</h1>
          <p className="text-center text-sm leading-relaxed font-medium text-slate-700">{t.share.gateLead}</p>
          {checking ? (
            <p role="status" className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-600">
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
              <button
                type="button"
                disabled={busy}
                onClick={continueAsGuest}
                className="mt-2.5 w-full rounded-xl bg-white/90 px-5 py-3 text-base font-bold text-slate-800 ring-1 ring-slate-300 transition hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                {t.share.gateSkip}
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-slate-600">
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
    </div>
  );
}
