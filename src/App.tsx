import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { LoadingPanel, NoticeBanner } from './components/StatusPanels';
import { useJejuWeather } from './hooks/useJejuWeather';
import { useI18n } from './i18n/context';
import { apiErrorText } from './i18n/labels';

export default function App() {
  const { t } = useI18n();
  const { mode, setMode, snapshot, isLoading, refresh } = useJejuWeather();
  // 다른 모드의 데이터를 불러오는 동안에는 이전 모드 화면 대신 로딩 패널을 보여줍니다
  const switching = isLoading && snapshot !== null && snapshot.mode !== mode;
  const visible = switching ? null : snapshot;

  return (
    <div className="min-h-dvh bg-linear-to-b from-sky-50 via-slate-50 to-slate-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:shadow-lg"
      >
        {t.common.skipToContent}
      </a>
      <Header mode={mode} onModeChange={setMode} snapshot={visible} isLoading={isLoading} onRefresh={refresh} />
      <main id="main" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {visible?.fallbackReason && <NoticeBanner
            reason={apiErrorText(visible.fallbackCode, visible.fallbackReason, t)}
            onRetry={refresh}
          />}
        {visible ? <Dashboard key={visible.mode} snapshot={visible} /> : <LoadingPanel />}
      </main>
      <Footer />
    </div>
  );
}
