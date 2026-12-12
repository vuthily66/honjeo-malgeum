import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, EllipsisVertical, Share, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { withBase } from '../lib/basePath';
import { useI18n } from '../i18n/context';
import { fill } from '../i18n/rich';
import {
  getInstallPrompt,
  installPlatform,
  isStandalone,
  promptInstall,
  subscribeInstallPrompt,
} from '../lib/pwa';

const DISMISS_KEY = 'jeju-weather-escape:install-dismissed';
const DISMISS_DAYS = 14;

function dismissedRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

/**
 * ‘홈 화면에 추가’ 안내 카드. 이미 앱(홈 화면 아이콘)으로 열었으면 보이지 않습니다.
 * - Chrome·Edge·삼성 인터넷: 브라우저 설치 창을 바로 띄우는 [설치] 버튼
 * - iPhone·iPad Safari: 공유 버튼 → 홈 화면에 추가 안내 (iOS는 설치 창을 띄울 수 없음)
 * - 그 밖의 안드로이드 브라우저: 메뉴 → 홈 화면에 추가 안내
 */
export function InstallCard({ hiddenOnMobile }: { hiddenOnMobile?: boolean }) {
  const { t } = useI18n();
  const prompt = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const [hidden, setHidden] = useState(() => isStandalone() || dismissedRecently());
  const platform = installPlatform();

  // 홈 화면 앱으로 전환되면(설치 직후 등) 숨김
  useEffect(() => {
    const query = window.matchMedia('(display-mode: standalone)');
    const onChange = () => query.matches && setHidden(true);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // 설치 창을 띄울 수 없는 데스크톱 브라우저에는 안내하지 않습니다
  if (hidden || (!prompt && platform === 'other')) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* 저장 공간을 못 쓰면 이번 방문에서만 숨김 */
    }
  };

  const icon = (Icon: typeof Share) => (
    <Icon aria-hidden className="mx-0.5 inline size-4 -translate-y-px rounded bg-white p-0.5 text-sky-700 ring-1 ring-sky-200" />
  );

  return (
    <aside
      aria-label={t.install.title}
      className={cn(
        'items-start gap-3 rounded-2xl bg-sky-50 p-3 pr-1 ring-1 ring-sky-200 motion-safe:animate-fade-in',
        hiddenOnMobile ? 'hidden md:flex' : 'flex',
      )}
    >
      <img src={withBase('icons/icon-192.png')} alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl shadow-sm" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-extrabold text-slate-900">{t.install.title}</p>
        <p className="mt-0.5 text-slate-600">{t.install.body}</p>
        {prompt ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <Download aria-hidden className="size-4" />
            {t.install.installButton}
          </button>
        ) : (
          <p className="mt-1.5 font-semibold text-sky-800">
            {platform === 'ios'
              ? fill(t.install.iosSteps, { share: icon(Share) })
              : fill(t.install.androidSteps, { menu: icon(EllipsisVertical) })}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t.common.close}
        className="grid size-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-sky-100 hover:text-slate-700"
      >
        <X aria-hidden className="size-4" />
      </button>
    </aside>
  );
}
