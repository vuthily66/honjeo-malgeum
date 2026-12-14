import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { BottomNav, type AppTab, type NavItem } from './components/BottomNav';
import { LoadingPanel, NoticeBanner } from './components/StatusPanels';
import { useJejuWeather } from './hooks/useJejuWeather';
import { useUserLocation } from './hooks/useUserLocation';
import { useTripMode } from './hooks/useTripMode';
import { NightSuggestion } from './components/TripModeToggle';
import { useI18n } from './i18n/context';
import { apiErrorText } from './i18n/labels';
import { cn } from './lib/cn';
import { onConsoleCommand, postToConsole, type ConsoleCommand } from './lib/consoleBridge';
import { useApiStatus } from './services/apiStatus';
import { SimulationBanner } from './components/WeatherAccuracy';
import { DEMO } from './lib/demo';

/** 홈 화면 바로가기(manifest shortcuts)·공유 주소의 ?tab=map|cctv|tickets|community|ai 로 시작 화면을 고릅니다 */
function initialNav(): { tab: AppTab; chat: boolean } {
  const value = new URLSearchParams(window.location.search).get('tab');
  if (value === 'map' || value === 'cctv' || (value === 'tickets' && DEMO) || value === 'community') return { tab: value, chat: false };
  return { tab: 'home', chat: value === 'ai' };
}

/** onPhoneView: PC 넓은 화면에서 폰 목업 화면으로 돌아가는 버튼 (Root가 넘겨 줌) */
export default function App({ onPhoneView }: { onPhoneView?: () => void }) {
  const { t, lang, setLang } = useI18n();
  const { mode, setMode, snapshot, isLoading, refresh } = useJejuWeather();
  const { kma } = useApiStatus();
  const [tab, setTab] = useState<AppTab>(() => initialNav().tab);
  const [chatOpen, setChatOpen] = useState(() => initialNav().chat);
  // 시나리오를 바꿔 Dashboard가 새로 그려져도 GPS 추적·테스트 위치는 그대로 유지
  const userLocation = useUserLocation();
  // ☀️ 낮 여행 / 🌙 밤 여행 (저녁 18~05시에는 밤 여행을 제안)
  const trip = useTripMode();
  useEffect(() => postToConsole({ type: 'theme', night: trip.mode === 'night' }), [trip.mode]);
  // 다른 모드의 데이터를 불러오는 동안에는 이전 모드 화면 대신 로딩 패널을 보여줍니다
  const switching = isLoading && snapshot !== null && snapshot.mode !== mode;
  const visible = switching ? null : snapshot;

  // 지금 탭을 주소에 남겨 새로고침 후에도 같은 화면이 열리게
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = chatOpen ? 'ai' : tab === 'home' ? null : tab;
    if (value) url.searchParams.set('tab', value);
    else url.searchParams.delete('tab');
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, [tab, chatOpen]);

  /** 탭 전환: 새 화면은 맨 위부터 (앱처럼) */
  const changeTab = useCallback((next: AppTab) => {
    setTab(next);
    window.scrollTo({ top: 0 });
  }, []);

  // ── 기기 목업 콘솔(/console/) 안에서 열렸을 때: 콘솔의 화면 이동·언어 명령을 받고 지금 화면을 알려 줌 ──
  const screen = chatOpen ? 'ai' : tab;
  const consoleHandler = useRef<(command: ConsoleCommand) => void>(() => undefined);
  useEffect(() => {
    consoleHandler.current = (command) => {
      if (command.type === 'lang') setLang(command.value);
      if (command.type !== 'go') return;
      if (command.id === 'ai') {
        setChatOpen(true);
        return;
      }
      setChatOpen(false);
      changeTab(command.id);
    };
  });
  useEffect(() => {
    const stop = onConsoleCommand((command) => consoleHandler.current(command));
    postToConsole({ type: 'ready', lang });
    return stop;
    // 처음 한 번만: 그 뒤 언어 변화는 아래 효과가 알림
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => postToConsole({ type: 'screen', id: screen }), [screen]);
  useEffect(() => postToConsole({ type: 'lang', value: lang }), [lang]);

  const selectNav = (item: NavItem) => {
    if (item === 'ai') {
      setChatOpen((open) => !open);
      return;
    }
    setChatOpen(false);
    if (item === tab) window.scrollTo({ top: 0, behavior: 'smooth' });
    else changeTab(item);
  };

  // 모바일: 바깥 상자 아래를 하단 탭 바 높이 + 홈 바 영역만큼 비워 마지막 내용이 가리지 않게
  return (
    <div className="min-h-dvh bg-white pb-[calc(var(--nav-h)+var(--safe-bottom))] pl-[var(--safe-left)] pr-[var(--safe-right)] md:pb-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:shadow-lg"
      >
        {t.common.skipToContent}
      </a>
      <Header
        mode={mode}
        onModeChange={setMode}
        snapshot={visible}
        isLoading={isLoading}
        onRefresh={refresh}
        compactOnMobile={tab !== 'home'}
        onPhoneView={onPhoneView}
        tripMode={trip.mode}
        onTripModeChange={trip.setMode}
      />
      <main id="main" className="mx-auto max-w-7xl space-y-6 px-4 py-4 sm:px-6 md:py-6 lg:px-8">
        {trip.suggestNight && (
          <NightSuggestion
            onAccept={() => {
              trip.setMode('night');
              changeTab('home');
            }}
            onDismiss={trip.dismissSuggestion}
          />
        )}
        {visible?.fallbackReason && (
          <NoticeBanner reason={apiErrorText(visible.fallbackCode, visible.fallbackReason, t)} onRetry={refresh} />
        )}
        {/* 실제 날씨가 아닌 예시(시뮬레이션) 날씨일 때 크게 경고 */}
        {visible?.source === 'simulation' && !visible.fallbackReason && (
          <SimulationBanner canGoLive={kma} onGoLive={() => setMode('live')} />
        )}
        {visible ? (
          <Dashboard
            key={visible.mode}
            snapshot={visible}
            tab={tab}
            onTabChange={changeTab}
            chatOpen={chatOpen}
            onChatOpenChange={setChatOpen}
            userLocation={userLocation}
            tripMode={trip.mode}
          />
        ) : (
          <LoadingPanel />
        )}
      </main>
      <div className={cn(tab !== 'home' && 'hidden md:block')}>
        <Footer />
      </div>
      <BottomNav tab={tab} chatOpen={chatOpen} onSelect={selectNav} />
    </div>
  );
}
