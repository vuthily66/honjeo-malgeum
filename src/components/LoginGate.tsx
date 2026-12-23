import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { ArrowRight, Check, CloudRain, Globe, LoaderCircle, Sun } from 'lucide-react';
import { useI18n } from '../i18n/context';
import type { RegionId } from '../types/weather';
import { cn } from '../lib/cn';
import { withBase } from '../lib/basePath';
import { onConsoleCommand, postToConsole } from '../lib/consoleBridge';
import { LOGIN_ENABLED, continueAsGuest, startKakaoLogin, useLogin } from '../lib/share';
import { markIntroSeen, needsIntro } from '../lib/intro';
import { setStartRegion } from '../lib/startRegion';
import { LANGUAGES } from '../i18n/types';
import { PuzzleScreen } from './PuzzleScreen';
// 저녁 바다 그림: 앱 주인의 다른 앱(숨비해안로) 로그인 화면 그림에서 왼쪽 위 별만 지운 것
import background from '../assets/login-evening-sea.webp';

/** 마우스가 있는 쪽 테두리가 빛나게 (터치에서는 빛이 천천히 돎, index.css의 glow-button) */
function trackGlow(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse') return;
  const button = event.currentTarget;
  const box = button.getBoundingClientRect();
  button.dataset.tracking = '';
  button.style.setProperty('--gx', `${((event.clientX - box.left) / box.width) * 100}%`);
  button.style.setProperty('--gy', `${((event.clientY - box.top) / box.height) * 100}%`);
}

function releaseGlow(event: PointerEvent<HTMLButtonElement>) {
  const button = event.currentTarget;
  delete button.dataset.tracking;
  button.style.removeProperty('--gx');
  button.style.removeProperty('--gy');
}

/**
 * 언어를 먼저 고르고, 다음 화면에서 카카오로 로그인하거나 로그인 없이 둘러볼 수 있습니다. 고르기 전에는 앱을 그리지 않아 날씨·위치·CCTV 요청도 시작하지 않습니다.
 * Supabase 설정이 없는 곳(로컬 개발 · GitHub Pages 사본)에서는 로그인할 방법이 없으므로 바로 엽니다.
 */
export function LoginGate({ children }: { children: ReactNode }) {
  return LOGIN_ENABLED ? <Gate>{children}</Gate> : <>{children}</>;
}

function Gate({ children }: { children: ReactNode }) {
  const { status, notice } = useLogin();
  const [intro, setIntro] = useState(needsIntro);
  const known = status === 'in' || status === 'guest';
  if (known && !intro) return <>{children}</>;
  return (
    <Welcome
      checking={status === 'checking'}
      notice={notice}
      onIntroDone={() => {
        markIntroSeen();
        setIntro(false); // 이미 로그인했거나 둘러보던 사람은 로그인 화면 없이 바로 앱으로
      }}
    />
  );
}

/** 언어 선택 → 제주 지도 퍼즐(건너뛸 수 있음) → 로그인. 카카오에서 돌아오는 중이거나 알릴 말이 있을 때만 로그인 화면부터 */
function Welcome({ checking, notice, onIntroDone }: { checking: boolean; notice: 'failed' | 'left' | null; onIntroDone: () => void }) {
  const [step, setStep] = useState<'language' | 'puzzle' | 'login'>(checking || notice ? 'login' : 'language');
  // 로그인 화면에서 언어만 바꾸러 돌아온 경우에는 퍼즐을 다시 보여 주지 않음
  const [puzzleSeen, setPuzzleSeen] = useState(false);
  if (step === 'language') return <LanguageScreen onDone={() => setStep(puzzleSeen ? 'login' : 'puzzle')} />;
  if (step === 'puzzle') {
    const leave = (region: RegionId | null) => {
      setStartRegion(region);
      setPuzzleSeen(true);
      setStep('login');
      onIntroDone();
    };
    return <PuzzleStep onLeave={leave} />;
  }
  return <LoginScreen checking={checking} notice={notice} onChangeLang={() => setStep('language')} />;
}

function PuzzleStep({ onLeave }: { onLeave: (region: RegionId | null) => void }) {
  const { t } = useI18n();
  return (
    <GateShell
      bright
      corner={
        <button
          type="button"
          onClick={() => onLeave(null)}
          className="h-11 rounded-full bg-[#ffffff]/85 px-4 text-sm font-bold text-[#075985] shadow-sm ring-1 ring-[#7dd3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369a1]"
        >
          {t.puzzle.skip}
        </button>
      }
    >
      <PuzzleScreen onDone={onLeave} />
    </GateShell>
  );
}

function BrandMark() {
  return (
    <span aria-hidden className="relative mb-6 grid size-14 place-items-center rounded-2xl bg-linear-to-br from-[#38bdf8] via-[#7dd3fc] to-[#fcd34d] shadow-[0_8px_28px_rgba(252,211,77,0.35)]">
      <Sun className="size-8 fill-[#ffffff]/30 text-[#ffffff]" strokeWidth={2.5} />
      <span className="absolute -bottom-1.5 -left-1.5 grid size-7 place-items-center rounded-full bg-[#ffffff] shadow">
        <CloudRain className="size-4 text-[#3b82f6]" />
      </span>
    </span>
  );
}

/** 첫 화면들이 함께 쓰는 틀: 저녁 바다 그림 + 어두운 그늘(퍼즐은 밝은 하늘) + 가운데 한 줄 칸. 색은 밤 색상표와 상관없이 고정(hex) */
function GateShell({ corner, bright = false, children }: { corner?: ReactNode; bright?: boolean; children: ReactNode }) {
  const { lang, setLang } = useI18n();

  // PC 폰 목업과 언어를 맞춤 (앱이 열리면 App이 이어받음)
  useEffect(() => {
    const stop = onConsoleCommand((command) => {
      if (command.type === 'lang') setLang(command.value);
    });
    postToConsole({ type: 'theme', night: !bright });
    return stop;
  }, [setLang, bright]);
  useEffect(() => postToConsole({ type: 'lang', value: lang }), [lang]);

  return (
    <div className={cn('relative isolate flex min-h-dvh flex-col', bright ? 'bg-[#e0f2fe]' : 'bg-[#2a2535] text-[#ffffff]')}>
      {bright ? (
        <span aria-hidden className="fixed inset-0 -z-10 bg-[linear-gradient(180deg,#a5e0fd_0%,#e0f5ff_45%,#fff3c9_100%)]" />
      ) : (
        <>
          <img src={background} alt="" className="fixed inset-0 -z-10 size-full object-cover" />
          <span
            aria-hidden
            className="fixed inset-0 -z-10 bg-[linear-gradient(180deg,rgba(20,14,40,0.3)_0%,rgba(20,14,40,0.12)_14%,rgba(30,16,56,0.58)_40%,rgba(24,12,44,0.82)_70%,rgba(18,10,34,0.94)_100%)]"
          />
        </>
      )}
      <div className="flex min-h-11 justify-end px-5 pt-[calc(var(--safe-top)+0.625rem)]">{corner}</div>
      <main className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col px-6 pb-[calc(var(--safe-bottom)+1rem)]">{children}</main>
    </div>
  );
}

/** 로고 · 큰 제목 두 줄 · 설명 */
function GateHeading({ title, accent, lead }: { title: string; accent?: string; lead: string }) {
  return (
    <div className="flex flex-1 flex-col justify-center px-1 py-6">
      <BrandMark />
      <h1 className="text-3xl leading-tight font-extrabold tracking-tight">
        <span className="block [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]">{title}</span>
        {accent && (
          <span className="block w-fit bg-linear-to-r from-[#fde68a] via-[#ffb3ea] to-[#c4b5fd] bg-clip-text pb-1 text-transparent">{accent}</span>
        )}
      </h1>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-[#ffffff]/90">{lead}</p>
    </div>
  );
}

function LanguageScreen({ onDone }: { onDone: () => void }) {
  const { t, lang, setLang } = useI18n();
  return (
    <GateShell>
      <GateHeading title={t.share.langTitle} lead={t.share.langLead} />
      <div role="group" aria-label={t.common.language} className="grid grid-cols-2 gap-2.5">
        {LANGUAGES.map(({ code, label }) => {
          const active = code === lang;
          return (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={active}
              onClick={() => setLang(code)}
              className={cn(
                'flex min-h-[3.375rem] items-center justify-center gap-1.5 rounded-full px-3 text-[0.9375rem] font-bold transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c9a8ff]',
                active ? 'bg-[#ffffff] text-[#2e1065]' : 'bg-[#1e1038]/55 text-[#ffffff] ring-1 ring-[#ffffff]/30 backdrop-blur-md hover:bg-[#1e1038]/75',
              )}
            >
              {active && <Check aria-hidden className="size-4 shrink-0" strokeWidth={3} />}
              {code === 'en' ? 'English' : label}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onDone}
        onPointerMove={trackGlow}
        onPointerLeave={releaseGlow}
        className="glow-button mt-6 mb-2 flex min-h-[3.375rem] w-full items-center justify-center gap-2 rounded-full px-5 text-[0.9375rem] font-bold"
      >
        {t.share.langNext}
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </GateShell>
  );
}

function LoginScreen({
  checking,
  notice,
  onChangeLang,
}: {
  checking: boolean;
  notice: 'failed' | 'left' | null;
  onChangeLang: () => void;
}) {
  const { t, lang } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const docHash = lang === 'ko' ? '' : '#en';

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
    'rounded text-[#ffffff] underline decoration-[#ffffff]/50 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a8ff]';

  return (
    <GateShell
      corner={
        <button
          type="button"
          onClick={onChangeLang}
          aria-label={`${t.common.language}: ${LANGUAGES.find((language) => language.code === lang)?.label}`}
          className="flex h-11 items-center gap-1.5 rounded-full bg-[#1e1038]/45 px-3.5 text-sm font-semibold ring-1 ring-[#ffffff]/30 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a8ff]"
        >
          <Globe aria-hidden className="size-4" />
          {LANGUAGES.find((language) => language.code === lang)?.label}
        </button>
      }
    >
      <GateHeading title={t.share.gateTitle} accent={t.common.appName} lead={t.share.gateLead} />

      {checking ? (
        <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm font-semibold">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {t.share.gateChecking}
        </p>
      ) : (
        <div>
          {message && (
            <p role="alert" className="mb-3 rounded-2xl bg-[#ffffff]/95 p-3 text-sm font-semibold text-[#1e293b]">
              {message}
            </p>
          )}
          {/* 카카오 로그인 버튼 색(#FEE500)은 카카오 디자인 가이드 */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void login()}
            className="flex min-h-[3.375rem] w-full items-center justify-center gap-2.5 rounded-full bg-[#FEE500] px-5 text-[0.9375rem] font-bold text-[#191600] transition active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c9a8ff]"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor">
              <path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.200 5.900L6.300 20.200c-.1.4.3.7.6.5l3.900-2.600c.4 0 .8.1 1.200.1 5 0 9-3.100 9-7.100S17 4 12 4z" />
            </svg>
            {t.share.kakao}
          </button>
          <p className="my-4 flex items-center gap-2.5 text-xs text-[#ffffff]/75 before:h-px before:flex-1 before:bg-[#ffffff]/25 after:h-px after:flex-1 after:bg-[#ffffff]/25">
            {t.share.gateOr}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={continueAsGuest}
            onPointerMove={trackGlow}
            onPointerLeave={releaseGlow}
            className="glow-button min-h-[3.375rem] w-full rounded-full px-5 text-[0.9375rem] font-bold disabled:opacity-60"
          >
            {t.share.gateSkip}
          </button>
          <p className="mt-4 text-center text-xs leading-relaxed text-[#ffffff]/80">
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
    </GateShell>
  );
}
