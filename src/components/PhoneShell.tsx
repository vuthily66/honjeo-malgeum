import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Bot, Cctv, House, Map as MapIcon, MessagesSquare, Monitor, Smartphone, Ticket, type LucideIcon } from 'lucide-react';
import { Brand } from './Header';
import { useI18n } from '../i18n/context';
import { LANGUAGES, isLang } from '../i18n/types';
import { useNow } from '../hooks/useNow';
import { cn } from '../lib/cn';
import { withBase } from '../lib/basePath';
import { CONSOLE_SCREENS, isConsoleScreen, type AppMessage, type ConsoleCommand, type ConsoleScreen } from '../lib/consoleBridge';
import { PHONE_DEVICES, findDevice, type PhoneDevice } from '../lib/devices';

const DEVICE_KEY = 'jeju-weather-escape:device';
const SCREEN_ICONS: Record<ConsoleScreen, LucideIcon> = { home: House, map: MapIcon, cctv: Cctv, tickets: Ticket, community: MessagesSquare, ai: Bot };

function readDevice(): PhoneDevice {
  try {
    return findDevice(window.localStorage.getItem(DEVICE_KEY));
  } catch {
    return PHONE_DEVICES[0];
  }
}

function initialScreen(): ConsoleScreen {
  const value = new URLSearchParams(window.location.search).get('tab');
  return isConsoleScreen(value) ? value : 'home';
}

/**
 * PC에서 앱 주소를 열면 보이는 화면: 가운데 휴대폰 목업 안에서 앱이 그대로 돌아갑니다.
 * 앱은 iframe(`/?console=1…`)으로 띄우고 consoleBridge로 화면 이동·기기·언어를 주고받습니다.
 */
export function PhoneShell({ onDesktopView }: { onDesktopView: () => void }) {
  const { t, lang, setLang } = useI18n();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState(readDevice);
  const [screen, setScreen] = useState(initialScreen);
  // 처음 주소만 쓰고, 그 뒤 기기·화면 변경은 메시지로 (앱 상태가 그대로 유지되도록)
  const [src] = useState(
    () => `${withBase('')}?console=1&tab=${initialScreen()}&safeTop=${device.safeTop}&safeBottom=${device.safeBottom}`,
  );
  const [scale, setScale] = useState(1);
  const [night, setNight] = useState(false);

  const send = useCallback((command: ConsoleCommand) => {
    frameRef.current?.contentWindow?.postMessage(command, window.location.origin);
  }, []);

  // 앱 → 목업: 지금 화면, 앱 안에서 바꾼 언어
  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as AppMessage | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'screen' && isConsoleScreen(data.id)) setScreen(data.id);
      if (data.type === 'lang' && isLang(data.value)) setLang(data.value);
      if (data.type === 'theme') setNight(data.night === true);
      if (data.type === 'ready' && data.lang !== langRef.current) send({ type: 'lang', value: langRef.current });
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [send, setLang]);

  // 목업 쪽에서 바꾼 언어를 앱에도
  useEffect(() => send({ type: 'lang', value: lang }), [lang, send]);

  // 새로고침해도 같은 화면이 열리게 바깥 주소에도 ?tab
  useEffect(() => {
    const url = new URL(window.location.href);
    if (screen === 'home') url.searchParams.delete('tab');
    else url.searchParams.set('tab', screen);
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, [screen]);

  const chooseDevice = (next: PhoneDevice) => {
    setDevice(next);
    try {
      window.localStorage.setItem(DEVICE_KEY, next.id);
    } catch {
      // 무시
    }
    send({ type: 'device', safeTop: next.safeTop, safeBottom: next.safeBottom });
  };

  // 창 높이에 맞춰 목업 크기 조절
  const outerW = device.w + device.bezel * 2;
  const outerH = device.h + device.bezel * 2;
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const box = stage.getBoundingClientRect();
      setScale(Math.max(0.3, Math.min(1, (box.height - 40) / outerH, (box.width - 40) / outerW)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [outerW, outerH]);

  return (
    <div className="h-dvh overflow-hidden bg-linear-to-br from-sky-100 via-sky-50 to-amber-50">
      <div className="mx-auto flex h-full w-full max-w-[76rem] flex-col lg:flex-row">
        <aside className="hidden w-[22rem] shrink-0 lg:flex flex-col gap-7 overflow-y-auto px-8 py-10 xl:w-[26rem] xl:px-12">
          <Brand />
          <p className="text-sm leading-relaxed text-slate-600">{t.shell.intro}</p>

          <ShellSection title={t.shell.screens}>
            <div className="grid grid-cols-2 gap-2">
              {CONSOLE_SCREENS.map((id) => {
                const Icon = SCREEN_ICONS[id];
                const active = id === screen;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => send({ type: 'go', id })}
                    className={cn(
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                      active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-sky-50',
                    )}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
                    <span className="min-w-0 truncate">{t.nav[id]}</span>
                  </button>
                );
              })}
            </div>
          </ShellSection>

          <ShellSection title={t.shell.device}>
            <div role="radiogroup" aria-label={t.shell.device} className="flex flex-col gap-1.5">
              {PHONE_DEVICES.map((item) => {
                const active = item.id === device.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => chooseDevice(item)}
                    className={cn(
                      'flex items-baseline justify-between rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                      active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
                    )}
                  >
                    {item.name}
                    <span className={cn('text-xs tabular-nums', active ? 'text-slate-300' : 'text-slate-400')}>
                      {item.w}×{item.h}
                    </span>
                  </button>
                );
              })}
            </div>
          </ShellSection>

          <ShellSection title={t.common.language}>
            <div role="group" aria-label={t.common.language} className="grid grid-cols-3 gap-1.5">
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
                      'truncate rounded-lg px-2 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                      active ? 'bg-sky-100 text-sky-800 ring-sky-300' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                    )}
                  >
                    {language.label}
                  </button>
                );
              })}
            </div>
          </ShellSection>

          <div className="mt-auto flex flex-col gap-3 border-t border-slate-200/80 pt-5">
            <button
              type="button"
              onClick={onDesktopView}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              <Monitor aria-hidden className="size-4" />
              {t.shell.pcView}
            </button>
            <p className="flex gap-2 text-xs leading-relaxed text-slate-500">
              <Smartphone aria-hidden className="mt-0.5 size-3.5 shrink-0 text-sky-600" />
              {t.shell.phoneHint}
            </p>
          </div>
        </aside>

        {/* 좁은 PC 창: 왼쪽 패널 대신 위쪽 한 줄 (화면 이동·언어는 휴대폰 속 앱에서) */}
        <div className="flex shrink-0 items-center gap-3 px-5 pt-4 lg:hidden">
          <span className="min-w-0 truncate text-sm font-extrabold text-slate-900">{t.common.appName}</span>
          <label className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <span className="sr-only sm:not-sr-only">{t.shell.device}</span>
            <select
              value={device.id}
              onChange={(event) => chooseDevice(findDevice(event.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              {PHONE_DEVICES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={onDesktopView}
            title={t.shell.pcView}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <Monitor aria-hidden className="size-3.5" />
            <span className="sr-only sm:not-sr-only">{t.shell.pcView}</span>
          </button>
        </div>

        <main ref={stageRef} className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center">
          <div className="relative shrink-0" style={{ width: outerW * scale, height: outerH * scale }}>
            <PhoneFrame device={device} scale={scale} night={night}>
              <iframe
                ref={frameRef}
                src={src}
                title={t.shell.frameTitle(device.name)}
                allow="geolocation; microphone; autoplay; fullscreen"
                className="absolute inset-0 block size-full border-0"
              />
            </PhoneFrame>
          </div>
        </main>
      </div>
    </div>
  );
}

function ShellSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</h2>
      {children}
    </section>
  );
}

const CUTOUT: Record<PhoneDevice['cutout'], CSSProperties> = {
  island: { top: 11, width: 126, height: 37, borderRadius: 20 },
  notch: { top: 0, width: 160, height: 32, borderRadius: '0 0 20px 20px' },
  punch: { top: 10, width: 12, height: 12, borderRadius: '50%' },
};

/** 기기 테두리 · 옆 버튼 · 상태바 · 카메라 · 홈 바 (콘솔 preview.css 와 같은 모양) */
function PhoneFrame({ device, scale, night, children }: { device: PhoneDevice; scale: number; night: boolean; children: ReactNode }) {
  const ios = device.os === 'ios';
  return (
    <div
      className="absolute left-0 top-0 origin-top-left"
      style={{
        width: device.w + device.bezel * 2,
        height: device.h + device.bezel * 2,
        padding: device.bezel,
        borderRadius: device.radius + device.bezel,
        background: device.frame,
        boxShadow: `inset 0 0 0 2px ${device.edge}, inset 0 0 0 5px #111, 0 40px 80px -24px rgb(15 23 42 / 0.45)`,
        transform: `scale(${scale})`,
      }}
    >
      {device.buttons.map(([side, top, height]) => (
        <span
          key={`${side}-${top}`}
          aria-hidden
          className="absolute w-1 rounded-sm"
          style={{ [side]: -3, top, height, background: device.edge }}
        />
      ))}
      <div
        className={cn('relative overflow-hidden', night ? 'bg-[#0b1224]' : 'bg-white')}
        style={{ width: device.w, height: device.h, borderRadius: device.radius }}
      >
        <StatusBar device={device} night={night} />
        <span aria-hidden className="pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 bg-black" style={CUTOUT[device.cutout]} />
        {children}
        <span
          aria-hidden
          className={cn('pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full', night ? 'bg-white' : 'bg-black')}
          style={ios ? { bottom: 8, width: 140, height: 5 } : { bottom: 7, width: 110, height: 4, opacity: 0.8 }}
        />
      </div>
    </div>
  );
}

function StatusBar({ device, night }: { device: PhoneDevice; night: boolean }) {
  const now = useNow(15_000);
  const ios = device.os === 'ios';
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const time = ios ? `${now.getHours() % 12 || 12}:${minutes}` : `${String(now.getHours()).padStart(2, '0')}:${minutes}`;
  const padding = device.cutout === 'notch' ? '0 24px 6px 38px' : ios ? '4px 34px 0 52px' : '2px 20px 0 22px';
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between', night ? 'text-[#ffffff]' : 'text-black')}
      style={{
        height: device.safeTop,
        padding,
        font: ios ? '600 17px -apple-system, "SF Pro Text", system-ui, sans-serif' : '500 13px Roboto, "Segoe UI", system-ui, sans-serif',
      }}
    >
      <span className="tabular-nums">{time}</span>
      <span className="flex items-center" style={{ gap: ios ? 6 : 4 }}>
        {ios ? (
          <>
            <SignalIcon />
            <WifiIcon />
            <svg width="27" height="13" viewBox="0 0 27 13" fill="currentColor">
              <rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4" />
              <rect x="2" y="2" width="20" height="9" rx="2" />
              <rect x="25" y="4.5" width="1.5" height="4" rx=".75" opacity=".4" />
            </svg>
          </>
        ) : (
          <>
            <WifiIcon />
            <SignalIcon />
            <svg width="9" height="14" viewBox="0 0 9 14" fill="currentColor">
              <rect x="2.5" y="0" width="4" height="2" rx=".5" />
              <rect x="0" y="1.5" width="9" height="12.5" rx="1.5" />
            </svg>
            <span className="text-xs">100%</span>
          </>
        )}
      </span>
    </div>
  );
}

const SignalIcon = () => (
  <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
    <rect x="0" y="8" width="3" height="4" rx="1" />
    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
    <rect x="10" y="3" width="3" height="9" rx="1" />
    <rect x="15" y="0" width="3" height="12" rx="1" />
  </svg>
);

const WifiIcon = () => (
  <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
    <path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.3-1.3A10.6 10.6 0 0 0 8 .4 10.6 10.6 0 0 0 .5 3.4l1.3 1.3A8.8 8.8 0 0 1 8 2.2Zm0 3.6c1.4 0 2.7.5 3.6 1.4l1.3-1.3A7 7 0 0 0 8 4a7 7 0 0 0-4.9 1.9l1.3 1.3c.9-.9 2.2-1.4 3.6-1.4Zm0 3.5c-.5 0-1 .2-1.3.5L8 11.2l1.3-1.4c-.3-.3-.8-.5-1.3-.5Z" />
  </svg>
);
