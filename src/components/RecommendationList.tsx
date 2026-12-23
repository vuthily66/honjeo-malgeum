import { ChevronRight } from 'lucide-react';
import type { RegionId } from '../types/weather';
import type { Recommendation } from '../lib/recommend';
import { arrivalText, groupPicks, nowText, reasonText, travelText, type PickRole } from '../lib/recommendText';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { WeatherIcon } from './WeatherIcon';

const ROLE_STYLE: Record<PickRole, string> = {
  overall: 'bg-sky-600 text-white',
  best: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  nearest: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
};

/** 추천 3가지(종합 · 날씨 · 거리)와 이유. 같은 권역이면 한 칸에 이름표를 함께 붙입니다 */
export function RecommendationList({ rec, now, night, onPick }: { rec: Recommendation; now: Date; night: boolean; onPick: (id: RegionId) => void }) {
  const { t, place } = useI18n();
  const groups = groupPicks(rec);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="rec-title" className="mt-5">
      <h3 id="rec-title" className="text-sm font-extrabold text-slate-900">
        {t.rec.title}
      </h3>
      {rec.noneClear && <p className="mt-1 text-sm font-bold text-slate-700">☁️ {t.rec.noneClear}</p>}
      <ul className="mt-2 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {groups.map(({ roles, pick }) => {
          const arrival = arrivalText(pick, t, now);
          return (
            <li key={pick.regionId}>
              <button
                type="button"
                onClick={() => onPick(pick.regionId)}
                className="flex w-full items-start gap-3 rounded-2xl p-3 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
              >
                <WeatherIcon weather={pick.weather} night={night} className="mt-0.5 size-7 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap gap-1">
                    {roles.map((role) => (
                      <span key={role} className={cn('rounded-full px-2 py-0.5 text-2xs font-bold', ROLE_STYLE[role])}>
                        {t.rec[role]}
                      </span>
                    ))}
                  </span>
                  <span className="mt-1 block font-extrabold leading-snug text-slate-900">{place.regionName(pick.regionId)}</span>
                  <span className="block text-xs text-slate-600">
                    {nowText(pick, t)} · {travelText(pick, t)}
                  </span>
                  {arrival && <span className="block text-xs text-slate-600">{arrival}</span>}
                  <span className="mt-1 block text-xs font-semibold text-slate-800">
                    {pick.reasons.map((reason) => reasonText(reason, t)).join(' · ')}
                  </span>
                </span>
                <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-slate-400" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 text-2xs text-slate-500">{t.rec.basis}</p>
    </section>
  );
}
