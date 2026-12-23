import { ChevronRight, Mountain, Waves } from 'lucide-react';
import type { WeatherSnapshot } from '../types/weather';
import { REGIONS } from '../data/jeju';
import { JEJU_CCTVS, type JejuCctv } from '../data/jejuCctv';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { WeatherIcon } from './WeatherIcon';

const REGION_ORDER = new Map(REGIONS.map((region, index) => [region.id, index]));
const byRegion = (a: JejuCctv, b: JejuCctv) => (REGION_ORDER.get(a.regionId) ?? 0) - (REGION_ORDER.get(b.regionId) ?? 0);

const GROUPS = [
  { key: 'coast', icon: Waves, cams: JEJU_CCTVS.filter((cam) => cam.kind !== '산간 적설감시').sort(byRegion) },
  { key: 'mountain', icon: Mountain, cams: JEJU_CCTVS.filter((cam) => cam.kind === '산간 적설감시').sort(byRegion) },
] as const;

interface CctvTabProps {
  snapshot: WeatherSnapshot | null;
  night: boolean;
  onOpen: (cam: JejuCctv) => void;
}

/** 모바일 ‘실시간 CCTV’ 탭 — 제주 재난안전대책본부 카메라 19곳을 해안·산간으로 묶어 바로 열기 */
export function CctvTab({ snapshot, night, onOpen }: CctvTabProps) {
  const { t, place } = useI18n();
  return (
    <section aria-labelledby="cctv-tab-title" className="space-y-5">
      <div>
        <h2 id="cctv-tab-title" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span aria-hidden className="size-2.5 rounded-full bg-red-500 motion-safe:animate-pulse" />
          {t.cctvTab.title}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">{t.cctvTab.hint}</p>
      </div>

      {GROUPS.map(({ key, icon: Icon, cams }) => (
        <div key={key}>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-700">
            <Icon aria-hidden className="size-4 text-sky-600" />
            {t.cctvTab[key]}
            <span className="font-semibold text-slate-500">{cams.length}</span>
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {cams.map((cam) => {
              const weather = snapshot?.regions[cam.regionId];
              const name = place.cctvName(cam.id, cam.name);
              return (
                <li key={cam.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(cam)}
                    aria-label={t.cctvTab.open(name)}
                    className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-xs ring-1 ring-slate-200 transition active:scale-[0.99] active:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                  >
                    <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-slate-900 text-2xs font-extrabold tracking-wide text-white">
                      LIVE
                      <span aria-hidden className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">{name}</span>
                      <span className={cn('block text-xs font-semibold', weather ? TONE_STYLES[weather.tone].text : 'text-slate-500')}>
                        {place.regionName(cam.regionId)}
                        {weather && ` · ${conditionLabel(weather, t)} · ${round1(weather.windSpeed)}m/s`}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold tabular-nums text-slate-800">
                      {weather && (
                        <>
                          <WeatherIcon weather={weather} night={night} className="size-5" />
                          {Math.round(weather.temp)}°
                        </>
                      )}
                      <ChevronRight aria-hidden className="size-4 text-slate-300" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
