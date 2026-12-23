import { RegionLabel } from './PlaceName';
import { useState } from 'react';
import { Car, Cctv, Heart, MapPinned } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS, driveMinutes } from '../data/jeju';
import { regionPhoto } from '../data/photos';
import { TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { useFavorites } from '../lib/favorites';
import { FavoriteButton } from './FavoriteButton';
import { PhotoImg } from './PhotoImg';
import { WeatherChips } from './WeatherChips';
import { WeatherIcon } from './WeatherIcon';

interface RegionListProps {
  /** 날씨를 받지 못했으면 null (이름만) */
  snapshot: WeatherSnapshot | null;
  currentId: RegionId;
  recommendedId: RegionId | null;
  /** 처음에 펼쳐 둘 지역 (퍼즐에서 고른 지역) */
  initialOpenId: RegionId | null;
  night: boolean;
  /** 지역을 고르면 지도·관광지 목록도 그 지역으로 */
  onSelect: (id: RegionId) => void;
  /** 그 지역 관광지 보기 */
  onShowSpots: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
}

/** 6개 지역 날씨: 작은 칸 6개로 한눈에, 누른 지역 하나만 아래에 펼칩니다 (다시 누르면 접힘) */
export function RegionList({ snapshot, currentId, recommendedId, initialOpenId, night, onSelect, onShowSpots, onOpenCctv }: RegionListProps) {
  const { t, place } = useI18n();
  const [openId, setOpenId] = useState(initialOpenId);
  const favorites = useFavorites();
  const openWeather = openId && snapshot?.regions[openId];

  const toggle = (id: RegionId) => {
    if (id === openId) return setOpenId(null);
    setOpenId(id);
    onSelect(id);
  };

  return (
    <section aria-labelledby="regions-title">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 id="regions-title" className="text-lg font-extrabold text-slate-900">
          {t.dashboard.regionsTitle}
        </h2>
        <p className="text-xs text-slate-500">{t.dashboard.regionsHint}</p>
      </div>

      <ul className="mt-2 grid grid-cols-3 gap-2">
        {REGIONS.map(({ id }) => {
          const weather = snapshot?.regions[id];
          const name = place.regionName(id);
          const active = id === openId;
          return (
            <li key={id}>
              <button
                type="button"
                aria-expanded={active}
                aria-controls="region-info"
                aria-label={weather ? t.regionCard.select({ name, cond: conditionLabel(weather, t), temp: round1(weather.temp) }) : name}
                onClick={() => toggle(id)}
                className={cn(
                  'relative flex h-full min-h-20 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-center ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'bg-sky-50 ring-2 ring-sky-500' : 'bg-white shadow-soft ring-slate-100 hover:bg-slate-50',
                )}
              >
                {favorites.includes(`region:${id}`) && <Heart aria-hidden className="absolute right-2 top-2 size-3 fill-rose-500 text-rose-500" />}
                {weather && (
                  <span className="flex items-center gap-1">
                    <WeatherIcon weather={weather} night={night} className="size-6" />
                    <span className="text-lg font-extrabold leading-none tabular-nums text-slate-900">{Math.round(weather.temp)}°</span>
                  </span>
                )}
                <span className="text-xs font-bold leading-tight text-slate-800 [overflow-wrap:anywhere]">
                  {id === currentId ? '📍' : id === recommendedId ? '☀️' : ''}
                  {/* 긴 이름은 가운뎃점 뒤에서만 줄을 바꿈 */}
                  {place.region(id).name.replaceAll('·', '·\u200b')}
                  {place.korean.region(id) && (
                    <span lang="ko" className="block text-2xs font-medium leading-tight text-slate-500 [word-break:keep-all]">
                      {place.korean.region(id).replaceAll('·', '·\u200b')}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id="region-info" hidden={!openId} aria-live="polite">
        {openId && (
          <div className="mt-2 rounded-3xl bg-white p-3 shadow-soft ring-1 ring-slate-100">
            <div className="flex items-center gap-3">
              <PhotoImg photo={regionPhoto(openId)} className="size-16 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <h3 className="font-extrabold leading-snug text-slate-900">
                  <RegionLabel id={openId} />
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-slate-600">
                  {openWeather && <span className={TONE_STYLES[openWeather.tone].text}>{conditionLabel(openWeather, t)}</span>}
                  <span className="inline-flex items-center gap-1">
                    <Car aria-hidden className="size-3.5 shrink-0 text-slate-400" />
                    {openId === currentId ? t.rec.here : t.common.byCar(driveMinutes(currentId, openId))}
                  </span>
                </p>
                {openWeather && <WeatherChips weather={openWeather} className="mt-1.5" />}
              </div>
              <FavoriteButton id={`region:${openId}`} name={place.regionName(openId)} className="self-start" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onShowSpots(openId)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-sky-600 px-3 py-2 text-center text-sm font-bold leading-tight text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <MapPinned aria-hidden className="size-4 shrink-0" />
                {t.hero.showSpots}
              </button>
              <button
                type="button"
                onClick={() => onOpenCctv(openId)}
                aria-label={t.regionCard.cctvAria(place.regionName(openId))}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2 text-center text-sm font-bold leading-tight text-sky-700 ring-1 ring-sky-300 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Cctv aria-hidden className="size-4 shrink-0 text-rose-500" />
                {t.hero.checkCctv}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
