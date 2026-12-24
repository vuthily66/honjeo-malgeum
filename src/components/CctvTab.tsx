import { PlaceName, RegionLabel } from './PlaceName';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS, REGION_BY_ID, type LatLng } from '../data/jeju';
import { jejuCctvUrl, type JejuCctv } from '../data/jejuCctv';
import { camerasNear } from '../lib/cctvList';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { CctvPreview } from './CctvPreview';
import { WeatherIcon } from './WeatherIcon';

interface CctvTabProps {
  snapshot: WeatherSnapshot | null;
  night: boolean;
  currentId: RegionId;
  /** GPS 위치. 없으면 ‘현재 위치’ 권역의 대표 지점에서 잰 거리로 정렬 */
  position: LatLng | null;
  onOpen: (cam: JejuCctv) => void;
}

/** 모바일 ‘실시간 CCTV’ 탭 — 제주 재난안전대책본부 카메라 19곳을 가까운 순으로. 권역별로 골라 볼 수 있음 */
export function CctvTab({ snapshot, night, currentId, position, onOpen }: CctvTabProps) {
  const { t, place } = useI18n();
  const [regionId, setRegionId] = useState<RegionId | 'all'>('all');
  const cams = camerasNear(position ?? REGION_BY_ID[currentId].anchor, regionId);

  return (
    <section aria-labelledby="cctv-tab-title" className="space-y-3">
      <div>
        <h2 id="cctv-tab-title" className="text-lg font-extrabold text-slate-900">
          {t.cctvTab.title}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">{t.cctvTab.hint}</p>
      </div>

      <div role="group" aria-label={t.cctvTab.regions} className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {(['all', ...REGIONS.map((region) => region.id)] as const).map((id) => {
          const active = id === regionId;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setRegionId(id)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500',
                active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200',
              )}
            >
              {id === 'all' ? t.cctvTab.all : <RegionLabel id={id} className="text-2xs text-inherit! opacity-80" />}
            </button>
          );
        })}
      </div>

      <p className="text-xs font-semibold text-slate-600">{t.cctvTab.near(position ? t.cctvTab.me : place.regionName(currentId))}</p>

      <ul className="grid gap-2 sm:grid-cols-2">
        {cams.map(({ cam, km }) => {
          const weather = snapshot?.regions[cam.regionId];
          const name = place.cctvName(cam.id, cam.name);
          return (
            <li key={cam.id}>
              <button
                type="button"
                onClick={() => onOpen(cam)}
                aria-label={t.cctvTab.open(name)}
                className="flex h-full w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-xs ring-1 ring-slate-200 transition active:scale-[0.99] active:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <CctvPreview url={jejuCctvUrl(cam)} />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
                    <PlaceName name={place.plain.cctv(cam.id, cam.name)} korean={place.korean.cctv(cam.id, cam.name)} />
                  </span>
                  <span className="block text-xs leading-snug text-slate-600">
                    {cam.kind === '한라산 국립공원' ? t.cctv.providerHalla : cam.kind === '산간 적설감시' ? t.cctvTab.mountain : t.cctvTab.coast} · {km < 1 ? '<1' : Math.round(km)}km
                  </span>
                  {weather && (
                    <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <WeatherIcon weather={weather} night={night} className="size-4 shrink-0" />
                      {conditionLabel(weather, t)} {Math.round(weather.temp)}°
                    </span>
                  )}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-slate-400" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
