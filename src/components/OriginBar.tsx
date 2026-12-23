import { useId, useState } from 'react';
import { ChevronDown, LocateFixed, Plane, Search } from 'lucide-react';
import { useI18n, withKorean } from '../i18n/context';
import { useOrigin } from '../hooks/useOrigin';
import { daySpot, nightSpot, searchPlaces } from '../lib/search';
import { AIRPORT } from '../lib/directions';
import { cn } from '../lib/cn';

const CHIP =
  'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500';
const chip = (active: boolean) => cn(CHIP, active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200');

/** 길찾기 출발지 한 줄. 누르면 제주국제공항 · 내 현재 위치 · 직접 설정 */
export function OriginBar({ className }: { className?: string }) {
  const { t, lang, place } = useI18n();
  const { origin, choice, choose, locating } = useOrigin();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const panelId = useId();
  const text = t.directions.origin;

  const airportName = withKorean(text.airport, lang === 'ko' ? '' : AIRPORT.koName, lang);
  const current =
    origin.kind === 'airport'
      ? airportName
      : origin.kind === 'gps'
        ? text.me
        : choice.mode === 'place'
          ? choice.kind === 'day'
            ? place.spotName(choice.id)
            : place.nightName(choice.id)
          : origin.koName;

  // 관광지 이름으로 찾기 (6개 언어·한국어). 좌표가 있는 곳만
  const results = searching
    ? searchPlaces(query)
        .hits.filter((hit) => (hit.kind === 'day' && daySpot(hit.id)) || (hit.kind === 'night' && nightSpot(hit.id)?.position))
        .slice(0, 6)
    : [];

  const close = () => {
    setOpen(false);
    setSearching(false);
    setQuery('');
  };

  return (
    <div className={cn('rounded-2xl bg-slate-50 ring-1 ring-slate-200', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-3 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
      >
        <span className="min-w-0 flex-1 text-xs leading-snug text-slate-600 [overflow-wrap:anywhere]">
          {text.label} <b className="font-extrabold text-slate-900">{current}</b>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-sky-700">
          {text.change}
          <ChevronDown aria-hidden className={cn('size-3.5 transition', open && 'rotate-180')} />
        </span>
      </button>
      {choice.mode === 'gps' && origin.kind !== 'gps' && (
        <p role="status" className="px-3 pb-2 text-xs font-semibold text-amber-700">
          {locating ? text.locating : text.noGps}
        </p>
      )}
      {open && (
        <div id={panelId} className="space-y-2 border-t border-slate-200 p-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={origin.kind === 'airport'}
              onClick={() => {
                choose({ mode: 'airport' });
                close();
              }}
              className={chip(origin.kind === 'airport')}
            >
              <Plane aria-hidden className="size-3.5" />
              {text.airport}
            </button>
            <button
              type="button"
              aria-pressed={origin.kind === 'gps'}
              onClick={() => {
                choose({ mode: 'gps' });
                close();
              }}
              className={chip(origin.kind === 'gps')}
            >
              <LocateFixed aria-hidden className="size-3.5" />
              {text.me}
            </button>
            <button type="button" aria-pressed={searching} onClick={() => setSearching((value) => !value)} className={chip(searching || origin.kind === 'place')}>
              <Search aria-hidden className="size-3.5" />
              {text.custom}
            </button>
          </div>
          {searching && (
            <>
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={text.search}
                placeholder={text.search}
                className="w-full rounded-xl bg-white px-3 py-2.5 text-base text-slate-900 ring-1 ring-slate-300 focus-visible:outline-2 focus-visible:outline-sky-500"
              />
              {query.trim() && results.length === 0 && <p className="text-xs text-slate-600">{text.none}</p>}
              <ul>
                {results.map((hit) => (
                  <li key={`${hit.kind}:${hit.id}`}>
                    <button
                      type="button"
                      onClick={() => {
                        if (hit.kind === 'region') return;
                        choose({ mode: 'place', kind: hit.kind, id: hit.id });
                        close();
                      }}
                      className="min-h-11 w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
                    >
                      {hit.kind === 'day' ? place.spotName(hit.id) : place.nightName(hit.id)}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
