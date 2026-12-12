import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { BottomNav, type AppTab, type NavItem } from './components/BottomNav';
import { LoadingPanel, NoticeBanner } from './components/StatusPanels';
import { useJejuWeather } from './hooks/useJejuWeather';
import { useUserLocation } from './hooks/useUserLocation';
import { useI18n } from './i18n/context';
import { apiErrorText } from './i18n/labels';
import { cn } from './lib/cn';

/** 홈 화면 바로가기(manifest shortcuts)·공유 주소의 ?tab=map|cctv|ai 로 시작 화면을 고릅니다 */
function initialNav(): { tab: AppTab; chat: boolean } {
  const value = new URLSearchParams(window.location.search).get('tab');
  if (value === 'map' || value === 'cctv') return { tab: value, chat: false };
  return { tab: 'home', chat: value === 'ai' };
}

export default function App() {
  const { t } = useI18n();
  const { mode, setMode, snapshot, isLoading, refresh } = useJejuWeather();
  const [tab, setTab] = useState<AppTab>(() => initialNav().tab);
  const [chatOpen, setChatOpen] = useState(() => initialNav().chat);
  // 시나리오를 바꿔 Dashboard가 새로 그려져도 GPS 추적·테스트 위치는 그대로 유지
  const userLocation = useUserLocation();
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
    <div className="min-h-dvh bg-linear-to-b from-sky-50 via-slate-50 to-slate-50 pb-[calc(var(--nav-h)+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:pb-0">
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
      />
      <main id="main" className="mx-auto max-w-7xl space-y-6 px-4 py-4 sm:px-6 md:py-6 lg:px-8">
        {visible?.fallbackReason && (
          <NoticeBanner reason={apiErrorText(visible.fallbackCode, visible.fallbackReason, t)} onRetry={refresh} />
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
