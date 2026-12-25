import { useApiStatus } from '../services/apiStatus';
import { ChevronDown } from 'lucide-react';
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
    <footer className="mt-8 bg-slate-50 pt-4">
      <details className="group mx-auto max-w-7xl px-4 pb-3 text-sm text-slate-500 sm:px-6 lg:px-8">
      <summary className="flex min-h-10 w-fit cursor-pointer list-none items-center gap-1 rounded font-bold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 [&::-webkit-details-marker]:hidden">
        {t.footer.sourcesTitle} · {t.footer.usageTitle}
        <ChevronDown aria-hidden className="size-4 transition group-open:rotate-180" />
      </summary>
      <div className="grid gap-6 py-4 md:grid-cols-3">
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
            <li>
              {t.footer.sourceOsm}{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-500">
                © OpenStreetMap contributors (ODbL)
              </a>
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
      </details>
      <nav aria-label={` · `} className="mx-auto flex max-w-7xl flex-wrap gap-x-4 gap-y-1 px-4 pb-4 text-sm font-semibold sm:px-6 lg:px-8">
        <a href={withBase('privacy.html') + docHash} target="_blank" rel="noopener" className="text-slate-600 underline-offset-2 hover:text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.footer.privacy}
        </a>
        <a href={withBase('terms.html') + docHash} target="_blank" rel="noopener" className="text-slate-600 underline-offset-2 hover:text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.footer.terms}
        </a>
        <a href={withBase('licenses.html')} target="_blank" rel="noopener" className="text-slate-600 underline-offset-2 hover:text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500">
          {t.footer.licenses}
        </a>
      </nav>
      <PhotoCredits />
    </footer>
  );
}
