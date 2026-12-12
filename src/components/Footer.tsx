import { useApiStatus } from '../services/apiStatus';
import { useI18n } from '../i18n/context';
import { PhotoCredits } from './PhotoCredits';

export function Footer() {
  const { t } = useI18n();
  const status = useApiStatus();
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
      <PhotoCredits />
    </footer>
  );
}
