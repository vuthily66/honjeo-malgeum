import { useId, useState } from 'react';
import { ChevronDown, Cloud, CloudRain, MapPin, Megaphone, Sun, Wind, type LucideIcon } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REPORT_KINDS, postReport, type Report, type ReportKind } from '../lib/community';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { conditionLabel } from '../i18n/labels';
import { DEMO } from '../lib/demo';

const KIND_ICON: Record<ReportKind, LucideIcon> = { sunny: Sun, cloudy: Cloud, rain: CloudRain, wind: Wind };

interface AccuracyBarProps {
  snapshot: WeatherSnapshot;
  regionId: RegionId;
  myReports: Partial<Record<RegionId, Report>>;
  now: Date;
  onToast: (message: string) => void;
}

/** 홈: “지금 이곳 하늘이 앱과 다른가요?” — 누르면 펼쳐지고, 하늘을 골라 제보하면 1시간 동안 추천에 바로 반영 */
export function AccuracyBar({ snapshot, regionId, myReports, now, onToast }: AccuracyBarProps) {
  const { t, place } = useI18n();
  const format = useFormat();
  const weather = snapshot.regions[regionId];
  const mine = myReports[regionId];
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const report = (kind: ReportKind) => {
    const result = postReport({ regionId, kind, note: '' });
    if (!result.ok) onToast(t.community.cooldown(result.cooldown));
    else onToast(t.accuracy.applied(DEMO ? result.points : 0));
  };

  return (
    <section aria-label={t.accuracy.ask(place.regionName(regionId))} className="rounded-3xl bg-white shadow-soft ring-1 ring-slate-100">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 rounded-3xl p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
      >
        <Megaphone aria-hidden className="size-5 shrink-0 text-sky-600" />
        <span className="min-w-0 flex-1 text-sm font-extrabold text-slate-900">{t.accuracy.ask(place.regionName(regionId))}</span>
        <ChevronDown aria-hidden className={cn('size-5 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      <div id={panelId} hidden={!open} className="px-4 pb-4">
        <p className="text-xs text-slate-500">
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
                  'flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-2xs font-bold leading-tight ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
                )}
              >
                <Icon aria-hidden className="size-5" />
                {t.community.kinds[kind]}
              </button>
            );
          })}
        </div>
      </div>
      {mine && (
        <p className="flex items-center gap-1.5 px-4 pb-4 text-xs font-semibold text-sky-700">
          <Megaphone aria-hidden className="size-3.5 shrink-0" />
          {t.accuracy.usingReport(t.community.kinds[mine.kind], format.ago(mine.createdAt, now) ?? t.community.justNow)}
        </p>
      )}
      {!mine && weather.adjustedBy === 'gps' && (
        <p className="flex items-center gap-1.5 px-4 pb-4 text-xs font-semibold text-emerald-700">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          {t.accuracy.usingGps}
        </p>
      )}
    </section>
  );
}
