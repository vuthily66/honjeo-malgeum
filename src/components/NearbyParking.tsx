import { useEffect, useState } from 'react';
import { ExternalLink, Navigation, ParkingSquare } from 'lucide-react';
import type { LatLng } from '../data/jeju';
import { useOrigin } from '../hooks/useOrigin';
import { useI18n } from '../i18n/context';
import { kakaoRouteUrl } from '../lib/directions';
import { kakaoSearchUrl } from '../lib/search';
import { findParking, type ParkingLot } from '../services/parking';

const distance = (meters: number) => (meters < 1000 ? `${Math.max(10, Math.round(meters / 10) * 10)}m` : `${(meters / 1000).toFixed(1)}km`);

/** 장소 상세의 주차장: 누르면 카카오맵이 그 주차장까지 길을 안내함. name은 한국어 이름 */
export function NearbyParking({ name, position }: { name: string; position: LatLng }) {
  const { t } = useI18n();
  const { origin } = useOrigin();
  const [lat, lng] = position;
  // undefined: 찾는 중, 빈 목록: 없거나 찾지 못함
  const [lots, setLots] = useState<ParkingLot[] | undefined>(undefined);

  useEffect(() => {
    let live = true;
    setLots(undefined);
    findParking(name, [lat, lng]).then(
      (found) => live && setLots(found),
      () => live && setLots([]),
    );
    return () => void (live = false);
  }, [name, lat, lng]);

  return (
    <section aria-label={t.parking.title}>
      <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
        <ParkingSquare aria-hidden className="size-4 text-sky-600" />
        {t.parking.title}
      </h3>
      {!lots ? (
        <p role="status" className="mt-2 text-xs text-slate-500">
          {t.find.loading}
        </p>
      ) : lots.length === 0 ? (
        <a
          href={kakaoSearchUrl(`${name} 주차장`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-sky-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.parking.search}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl ring-1 ring-slate-200">
            {lots.map((lot) => (
              <li key={lot.id}>
                <a
                  href={kakaoRouteUrl([{ name: origin.koName, position: origin.position }, lot])}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center gap-3 px-3 py-2 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span className="min-w-0 flex-1">
                    <span lang="ko" className="block text-sm font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
                      {lot.name}
                    </span>
                    <span className="block text-xs text-slate-600">{t.parking.away(distance(lot.meters))}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-sky-700">
                    <Navigation aria-hidden className="size-3.5" />
                    {t.parking.go}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-xs text-slate-500">{t.parking.note}</p>
        </>
      )}
    </section>
  );
}
