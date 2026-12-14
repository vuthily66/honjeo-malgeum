import { useApiStatus } from '../services/apiStatus';
import { useI18n } from '../i18n/context';
import { PhotoCredits } from './PhotoCredits';
import { withBase } from '../lib/basePath';

export function Footer() {
  const { t, lang } = useI18n();
  const status = useApiStatus();
  // 문서는 한국어·영어로 있으므로 그 밖의 언어는 영어 부분으로 (새 창: 폰 목업 iframe 안에서도 앱이 그대로 남도록)
  const docHash = lang === 'ko' ? '' : '#en';
  const keyState = (connected: boolean) => (connected ? t.footer.connected : t.footer.notSet);
  return (
    <footer className="mt-12 bg-slate-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm text-slate-500 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="font-extrabold text-slate-800">{t.common.appName}</p>
          <p className="mt-2 leading-relaxed">{t.footer.about}</p>
        </div>
        <div>
          <p className="font-extrabold text-slate-800">{t.footer.sourcesTitle}</p>
          <ul className="mt-2 space-y-1 leading-relaxed">
            <li>
              {t.footer.sourceKma} {keyState(status.kma)}
            </li>
            <li>{t.footer.sourceJejuCctv}</li>
            <li>
              {t.footer.sourceIts} {keyState(status.its)}
            </li>
          </ul>
        </div>
        <div>
          <p className="font-extrabold text-slate-800">{t.footer.usageTitle}</p>
          <ul className="mt-2 space-y-1 leading-relaxed">
            {t.footer.usage.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      <nav aria-label={` · `} className="mx-auto flex max-w-7xl flex-wrap gap-x-4 gap-y-1 px-4 pb-4 text-sm font-semibold sm:px-6 lg:px-8">
        <a href={withBase('privacy.html') + docHash} target="_blank" rel="noopener" className="text-slate-600 underline-offset-2 hover:text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.footer.privacy}
        </a>
        <a href={withBase('terms.html') + docHash} target="_blank" rel="noopener" className="text-slate-600 underline-offset-2 hover:text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.footer.terms}
        </a>
      </nav>
      <PhotoCredits />
    </footer>
  );
}
