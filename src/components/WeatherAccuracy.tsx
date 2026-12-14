import { Cloud, CloudRain, MapPin, Megaphone, Sun, TriangleAlert, Wind, type LucideIcon } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REPORT_KINDS, postReport, type Report, type ReportKind } from '../lib/community';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { conditionLabel } from '../i18n/labels';
import { DEMO } from '../lib/demo';

const KIND_ICON: Record<ReportKind, LucideIcon> = { sunny: Sun, cloudy: Cloud, rain: CloudRain, wind: Wind };

/**
 * ⚠️ 예시(시뮬레이션) 날씨 경고 — 실제 날씨가 아닌데 추천을 믿고 움직이지 않도록 크게 알립니다.
 * (실시간 호출이 실패해 시뮬레이션으로 바뀐 경우는 NoticeBanner가 따로 알립니다)
 */
export function SimulationBanner({ canGoLive, onGoLive }: { canGoLive: boolean; onGoLive: () => void }) {
  const { t } = useI18n();
  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center">
      <TriangleAlert aria-hidden className="size-6 shrink-0 text-amber-600" />
      <p className="flex-1">
        <b className="block text-base font-extrabold">{t.accuracy.simTitle}</b>
        <span className="text-amber-900/90">{canGoLive ? t.accuracy.simChosen : t.accuracy.simNoKey}</span>
      </p>
      {canGoLive && (
        <button
          type="button"
          onClick={onGoLive}
          className="self-start rounded-full bg-amber-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 sm:self-auto"
        >
          {t.accuracy.goLive}
        </button>
      )}
    </div>
  );
}

interface AccuracyBarProps {
  snapshot: WeatherSnapshot;
  regionId: RegionId;
  myReports: Partial<Record<RegionId, Report>>;
  now: Date;
  onToast: (message: string) => void;
}

/** 홈: “지금 이곳 하늘이 앱과 다른가요?” — 한 번 눌러 제보하면 1시간 동안 추천에 바로 반영 */
export function AccuracyBar({ snapshot, regionId, myReports, now, onToast }: AccuracyBarProps) {
  const { t, place } = useI18n();
  const format = useFormat();
  const weather = snapshot.regions[regionId];
  const mine = myReports[regionId];

  const report = (kind: ReportKind) => {
    const result = postReport({ regionId, kind, note: '' });
    if (!result.ok) onToast(t.community.cooldown(result.cooldown));
    else onToast(t.accuracy.applied(DEMO ? result.points : 0));
  };

  return (
    <section aria-label={t.accuracy.ask(place.regionName(regionId))} className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
      <p className="text-sm font-extrabold text-slate-900">{t.accuracy.ask(place.regionName(regionId))}</p>
      <p className="mt-0.5 text-xs text-slate-500">
        {t.accuracy.appShows(conditionLabel(weather, t))} · {t.accuracy.askHint}
      </p>
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {REPORT_KINDS.map((kind) => {
          const Icon = KIND_ICON[kind];
          const active = mine?.kind === kind;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => report(kind)}
              aria-pressed={active}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-bold leading-tight ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
              )}
            >
              <Icon aria-hidden className="size-5" />
              {t.community.kinds[kind]}
            </button>
          );
        })}
      </div>
      {mine && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-sky-700">
          <Megaphone aria-hidden className="size-3.5 shrink-0" />
          {t.accuracy.usingReport(t.community.kinds[mine.kind], format.ago(mine.createdAt, now) ?? t.community.justNow)}
        </p>
      )}
      {!mine && weather.adjustedBy === 'gps' && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          {t.accuracy.usingGps}
        </p>
      )}
    </section>
  );
}
