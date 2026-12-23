import { Car, Cctv } from 'lucide-react';
import type { RegionId, WeatherSnapshot, WeatherTone } from '../types/weather';
import { REGIONS, driveMinutes } from '../data/jeju';
import { regionPhoto } from '../data/photos';
import { TONE_ORDER, TONE_STYLES } from '../lib/styles';
import { round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { PhotoImg } from './PhotoImg';
import { WeatherIcon } from './WeatherIcon';

interface RegionListProps {
  /** 날씨를 받지 못했으면 null (사진과 이름만) */
  snapshot: WeatherSnapshot | null;
  currentId: RegionId;
  recommendedId: RegionId | null;
  /** 지도·관광지 목록에서 고른 권역 (넓은 화면에서만 표시) */
  selectedId: RegionId;
  night: boolean;
  /** 권역을 누르면 그 권역 관광지 보기 */
  onPick: (id: RegionId) => void;
  onOpenCctv: (id: RegionId) => void;
}

/** 6개 권역 날씨 — 홈에서 권역 날씨를 보여 주는 곳은 여기 하나입니다 */
export function RegionList({ snapshot, currentId, recommendedId, selectedId, night, onPick, onOpenCctv }: RegionListProps) {
  const { t, place } = useI18n();
  return (
    <section aria-labelledby="regions-title">
      <h2 id="regions-title" className="text-lg font-extrabold text-slate-900">
        {t.dashboard.regionsTitle}
      </h2>
      <p className="text-sm text-slate-500">{t.dashboard.regionsHint}</p>
      {snapshot && <IslandCounts snapshot={snapshot} />}

      <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-slate-100">
        {REGIONS.map((region) => {
          const weather = snapshot?.regions[region.id];
          const name = place.regionName(region.id);
          const current = region.id === currentId;
          return (
            <li key={region.id} className={cn('relative flex items-center gap-3 px-3 py-2.5', region.id === selectedId && 'md:bg-sky-50')}>
              {/* 줄 전체를 덮는 버튼 (CCTV 버튼은 위에 겹쳐 따로 누를 수 있음) */}
              <button
                type="button"
                onClick={() => onPick(region.id)}
                aria-label={weather ? t.regionCard.select({ name, cond: conditionLabel(weather, t), temp: round1(weather.temp) }) : name}
                className="absolute inset-0 z-[1] rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
              />
              <PhotoImg photo={regionPhoto(region.id)} className="size-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <h3 className="text-sm font-extrabold leading-snug text-slate-900">{name}</h3>
                  {current && (
                    <span className="rounded-full bg-sky-600 px-2 py-0.5 text-2xs font-bold text-white">{t.rec.here}</span>
                  )}
                  {region.id === recommendedId && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-2xs font-bold text-amber-800 ring-1 ring-amber-200">
                      {t.regionCard.recommendedBadge}
                    </span>
                  )}
                </div>
                {weather && (
                  <p className="text-xs text-slate-600">
                    <span className={cn('font-bold', TONE_STYLES[weather.tone].text)}>{conditionLabel(weather, t)}</span> ·{' '}
                    <span className="whitespace-nowrap">{round1(weather.windSpeed)}m/s</span>
                    {weather.rain1h > 0 && <span className="whitespace-nowrap"> · {round1(weather.rain1h)}mm</span>}
                  </p>
                )}
                {!current && (
                  <p className="text-xs text-slate-600">
                    <Car aria-hidden className="mr-1 inline size-3.5 -translate-y-px text-slate-400" />
                    {t.common.aboutMinutes(driveMinutes(currentId, region.id))}
                  </p>
                )}
              </div>
              {weather && (
                <span className="flex shrink-0 items-center gap-1">
                  <WeatherIcon weather={weather} night={night} className="size-6" />
                  <span className="min-w-8 text-right text-lg font-extrabold tabular-nums text-slate-900">{Math.round(weather.temp)}°</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => onOpenCctv(region.id)}
                aria-label={t.regionCard.cctvAria(name)}
                title={t.regionCard.cctvTitle}
                className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-white text-rose-500 ring-1 ring-slate-200 transition hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Cctv aria-hidden className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 섬 전체 요약: 맑음 · 구름 · 비 권역 수 */
function IslandCounts({ snapshot }: { snapshot: WeatherSnapshot }) {
  const { t } = useI18n();
  const values = Object.values(snapshot.regions);
  const emoji: Record<WeatherTone, string> = { sunny: '☀️', cloudy: '☁️', rainy: '🌧️' };
  return (
    <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-semibold text-slate-600">
      {TONE_ORDER.map((tone) => (
        <span key={tone}>
          {emoji[tone]} {t.weather.tone[tone]} {t.common.places(values.filter((weather) => weather.tone === tone).length)}
        </span>
      ))}
    </p>
  );
}
