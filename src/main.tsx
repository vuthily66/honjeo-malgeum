import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from './Root';
import { I18nProvider } from './i18n/I18nProvider';
import { captureInstallPrompt, refreshWhenUpdated, registerServiceWorker } from './lib/pwa';
import { initConsoleFromUrl } from './lib/consoleBridge';
import { finishLogin } from './lib/share';
import './index.css';

initConsoleFromUrl(); // 기기 목업 콘솔 안이면 상태바·홈 바 높이부터
captureInstallPrompt();
registerServiceWorker();
refreshWhenUpdated();
void finishLogin(); // 카카오 로그인에서 돌아온 경우

const container = document.getElementById('root');
if (!container) throw new Error('#root 요소를 찾을 수 없어요');

createRoot(container).render(
  <StrictMode>
    <I18nProvider>
      <Root />
    </I18nProvider>
  </StrictMode>,
);
