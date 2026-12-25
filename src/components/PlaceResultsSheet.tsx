import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Cctv, LoaderCircle, MapPin } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { fetchAdmission, findPlaces, type Admission, type Place } from '../services/placeSearch';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { round1 } from '../lib/format';
import { Sheet } from './FavoritesSheet';
import { KakaoLink } from './KakaoRoute';
import { NearbyParking } from './NearbyParking';
import { PhotoImg } from './PhotoImg';
import { PlaceReviews } from './PlaceReviews';
import { WeatherIcon } from './WeatherIcon';

interface Props {
  keyword: string;
  night: boolean;
  regionWeather: (id: RegionId) => DerivedWeather | null;
  onOpenCctv: (id: RegionId) => void;
  onClose: () => void;
}

type Result = { status: 'loading' } | { status: 'failed' } | { status: 'ok'; places: Place[]; partial: boolean };

/** ‘제주 전체에서 찾기’ 결과 목록과 장소 상세(날씨 · 위치 · 입장 정보 · CCTV) */
export function PlaceResultsSheet({ keyword, night, regionWeather, onOpenCctv, onClose }: Props) {
  const { t, place: names } = useI18n();
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [picked, setPicked] = useState<Place | null>(null);
  const [admission, setAdmission] = useState<Admission | 'loading' | null>(null);

  useEffect(() => {
    let live = true;
    findPlaces(keyword).then(
      (found) => live && setResult({ status: 'ok', ...found }),
      () => live && setResult({ status: 'failed' }),
    );
    return () => void (live = false);
  }, [keyword]);

  useEffect(() => {
    let live = true;
    setAdmission(picked?.source === 'tour' ? 'loading' : null);
    if (picked?.source === 'tour') {
      fetchAdmission(picked).then(
        (info) => live && setAdmission(info),
        () => live && setAdmission(null),
      );
    }
    return () => void (live = false);
  }, [picked]);

  const temperature = (item: Place) => {
    const weather = item.region && regionWeather(item.region);
    return weather ? (
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-extrabold tabular-nums text-slate-900">
        <WeatherIcon weather={weather} night={night} className="size-5" />
        <span className="sr-only">{conditionLabel(weather, t)} </span>
        {round1(weather.temp)}°
      </span>
    ) : null;
  };
  const info = admission && admission !== 'loading' ? admission : null;
  const rows: Array<[string, string]> = picked
    ? [
        [t.find.address, picked.address],
        [t.find.hours, info?.hours ?? ''],
        [t.find.closed, info?.closed ?? ''],
        [t.find.fee, info?.fee ?? ''],
        [t.find.parking, info?.parking ?? ''],
        [t.find.phone, info?.phone || picked.phone],
      ]
    : [];

  return createPortal(
    <Sheet title={picked ? picked.name : `${t.find.title} · ${keyword}`} onClose={onClose}>
      {picked ? (
        <div className="px-2 pb-2">
          <button type="button" onClick={() => setPicked(null)} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-sky-700">
            <ArrowLeft aria-hidden className="size-4" />
            {t.find.back}
          </button>
          {picked.image && <PhotoImg photo={{ src: picked.image }} className="mt-1 h-44 w-full rounded-2xl" />}
          {picked.region && (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
              {temperature(picked)}
              <span>{t.find.weather(names.regionName(picked.region))}</span>
            </p>
          )}
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            {rows
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="flex gap-3 py-2">
                  <dt className="w-24 shrink-0 font-bold text-slate-500">{label}</dt>
                  <dd className="min-w-0 flex-1 whitespace-pre-line text-slate-900 [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
          </dl>
          {admission === 'loading' && <LoaderCircle aria-hidden className="mx-auto my-2 size-5 animate-spin text-slate-500" />}
          {admission !== 'loading' && !info?.fee && <p className="mt-2 text-xs text-slate-500">{t.find.noFee}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <KakaoLink name={picked.name} position={picked.position} />
            {picked.region && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCctv(picked.region!);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-sky-500 px-4 text-sm font-bold text-sky-700"
              >
                <Cctv aria-hidden className="size-4 text-rose-500" />
                {t.hero.checkCctv}
              </button>
            )}
            {picked.url && (
              <a href={picked.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-bold text-sky-700 underline">
                {t.find.page}
              </a>
            )}
          </div>
          <div className="mt-4 space-y-5">
            <NearbyParking name={picked.name} position={picked.position} />
            <PlaceReviews placeKey={picked.id} />
          </div>
          <p className="mt-3 text-xs text-slate-500">{picked.source === 'tour' ? t.find.sourceTour : t.find.sourceKakao}</p>
        </div>
      ) : result.status === 'loading' ? (
        <p role="status" className="flex items-center justify-center gap-2 py-6 text-sm font-semibold text-slate-600">
          <LoaderCircle aria-hidden className="size-5 animate-spin" />
          {t.find.loading}
        </p>
      ) : result.status === 'failed' || result.places.length === 0 ? (
        <p role="status" className="px-2 py-6 text-sm font-semibold text-slate-700">
          {result.status === 'failed' ? t.find.failed : t.find.none}
        </p>
      ) : (
        <>
          {result.partial && <p className="px-2 py-1 text-xs text-orange-800">{t.find.partial}</p>}
          <ul className="divide-y divide-slate-100">
            {result.places.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setPicked(item)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-700">
                    <MapPin aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span lang="ko" className="block text-sm font-extrabold text-slate-900 [overflow-wrap:anywhere]">
                      {item.name}
                    </span>
                    <span lang="ko" className="block text-xs text-slate-600">
                      {[item.category, item.address].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {temperature(item)}
                </button>
              </li>
            ))}
          </ul>
          <p className="px-2 py-2 text-xs text-slate-500">{t.find.koreanOnly}</p>
        </>
      )}
    </Sheet>,
    document.body,
  );
}
