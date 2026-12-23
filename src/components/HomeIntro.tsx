import { useI18n } from '../i18n/context';

/** 홈 맨 위: 한 줄 인사 */
export function HomeGreeting({ nightTrip }: { nightTrip: boolean }) {
  const { t } = useI18n();
  return (
    <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
      {nightTrip ? t.home.headlineNight1 : t.home.headline1}{' '}
      <span className="text-sunset-ink">{nightTrip ? t.home.headlineNight2 : t.home.headline2}</span>
    </h2>
  );
}
