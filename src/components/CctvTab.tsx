import { PlaceName } from './PlaceName';
import { useState } from 'react';
import { Cctv, ChevronRight, ExternalLink, Search } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REGION_BY_ID, type LatLng } from '../data/jeju';
import { CCTV_GROUPS, JEJU_CCTVS, isLinkOnlyCctv, isLiveCctv, jejuCctvPage, jejuCctvUrl, type CctvGroup, type JejuCctv } from '../data/jejuCctv';
import { normalizePlaceText } from '../i18n/placeAliases';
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

const ANY_LIVE = JEJU_CCTVS.some(isLiveCctv);
const rankOf = (cam: JejuCctv) => (isLiveCctv(cam) ? 0 : isLinkOnlyCctv(cam) ? 1 : 2);

/** 모바일 ‘실시간 CCTV’ 탭 — 제주 재난안전대책본부 카메라를 가까운 순으로. 지역별로 고르고 이름으로 찾을 수 있음 */
export function CctvTab({ snapshot, night, currentId, position, onOpen }: CctvTabProps) {
  const { t, place } = useI18n();
  const [group, setGroup] = useState<CctvGroup | 'all'>('all');
  const [query, setQuery] = useState('');
  const needle = normalizePlaceText(query);
  // 앱에서 재생하는 카메라 → 공식 페이지에서 볼 수 있는 카메라 → 나머지, 그 안에서는 가까운 순 (정렬은 순서를 보존)
  const cams = camerasNear(position ?? REGION_BY_ID[currentId].anchor, 'all')
    .filter(({ cam }) => group === 'all' || cam.group === group)
    .filter(
      ({ cam }) =>
        !needle ||
        [cam.name, place.plain.cctv(cam.id, cam.name), t.cctvTab.groups[cam.group], place.regionName(cam.regionId)].some((text) =>
          normalizePlaceText(text).includes(needle),
        ),
    )
    .sort((a, b) => rankOf(a.cam) - rankOf(b.cam));

  return (
    <section aria-labelledby="cctv-tab-title" className="space-y-3">
      <div>
        <h2 id="cctv-tab-title" className="text-lg font-extrabold text-slate-900">
          {t.cctvTab.title}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">{ANY_LIVE ? t.cctvTab.hint : t.cctvTab.hintOfficial}</p>
      </div>

      <label className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-sky-500">
        <Search aria-hidden className="size-4 shrink-0 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.cctvTab.search}
          aria-label={t.cctvTab.search}
          className="w-full bg-transparent text-base text-slate-900 outline-none"
        />
      </label>

      <div role="group" aria-label={t.cctvTab.regions} className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {(['all', ...CCTV_GROUPS] as const).map((id) => {
          const active = id === group;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setGroup(id)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500',
                active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200',
              )}
            >
              {id === 'all' ? t.cctvTab.all : t.cctvTab.groups[id]}
            </button>
          );
        })}
      </div>

      <p className="text-xs font-semibold text-slate-600">{t.cctvTab.near(position ? t.cctvTab.me : place.regionName(currentId))}</p>

      {cams.length === 0 && <p role="status" className="text-sm text-slate-600">{t.cctvTab.none}</p>}

      <ul className="grid gap-2 sm:grid-cols-2">
        {cams.map(({ cam, km }) => {
          const weather = snapshot?.regions[cam.regionId];
          const name = place.cctvName(cam.id, cam.name);
          if (!isLiveCctv(cam)) {
            return (
              <li key={cam.id}>
                <a
                  href={jejuCctvPage(cam)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-full items-center gap-3 rounded-2xl bg-white p-2.5 shadow-xs ring-1 ring-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span className="grid aspect-video w-28 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
                    <Cctv aria-hidden className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
                      <PlaceName name={place.plain.cctv(cam.id, cam.name)} korean={place.korean.cctv(cam.id, cam.name)} />
                    </span>
                    <span className="block text-xs leading-snug text-slate-600">
                      {!isLinkOnlyCctv(cam) ? t.cctvTab.noStream : cam.kind === '한라산 국립공원' ? t.cctv.providerHalla : cam.kind === '산간 적설감시' ? t.cctvTab.mountain : t.cctvTab.coast} · {km < 1 ? '<1' : Math.round(km)}km
                    </span>
                    <span className="block text-xs font-bold text-sky-700">{t.cctvTab.openPage}</span>
                  </span>
                  <ExternalLink aria-hidden className="size-4 shrink-0 text-slate-400" />
                </a>
              </li>
            );
          }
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
