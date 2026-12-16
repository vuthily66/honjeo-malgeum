import { useState } from 'react';
import App from './App';
import { LoginGate } from './components/LoginGate';
import { PhoneShell } from './components/PhoneShell';
import { useMediaQuery } from './hooks/useMediaQuery';
import { isStandalone } from './lib/pwa';

const VIEW_KEY = 'jeju-weather-escape:view';
type View = 'phone' | 'desktop';

/**
 * 마우스로 쓰는 PC 화면 (휴대폰·태블릿 터치는 해당 없음).
 * 창이 좁아도(옆에 띄운 미리보기 창 등) 휴대폰 목업 하나는 들어가므로 560px부터 목업으로 보여 줍니다.
 */
const PC_QUERY = '(min-width: 560px) and (hover: hover) and (pointer: fine)';

/** iframe 안(폰 목업·콘솔 속 앱)이나 설치된 앱 창에서는 폰 목업을 다시 씌우지 않습니다 */
const CAN_FRAME = window.parent === window && !isStandalone();

function readView(): View {
  const asked = new URLSearchParams(window.location.search).get('view');
  if (asked === 'phone' || asked === 'desktop') return asked;
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'desktop' ? 'desktop' : 'phone';
  } catch {
    return 'phone';
  }
}

/**
 * PC에서 열면 휴대폰 목업 안에 앱을 보여 주고(기본), 원하면 넓은 PC 화면으로 바꿀 수 있습니다.
 * 휴대폰·태블릿·좁은 창에서는 언제나 앱을 그대로 보여 줍니다.
 */
export function Root() {
  const pc = useMediaQuery(PC_QUERY) && CAN_FRAME;
  const [view, setView] = useState<View>(readView);

  const choose = (next: View) => {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // 무시
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has('view')) {
      url.searchParams.delete('view');
      window.history.replaceState(null, '', url);
    }
    window.scrollTo({ top: 0 });
  };

  if (pc && view === 'phone') return <PhoneShell onDesktopView={() => choose('desktop')} />;
  return (
    <LoginGate>
      <App onPhoneView={pc ? () => choose('phone') : undefined} />
    </LoginGate>
  );
}
