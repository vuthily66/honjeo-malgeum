import { PlaceName } from './PlaceName';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Bot, Heart, MapPin, MoonStar, Search, X } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import { POPULAR_TAGS, daySpot, hitKey, kakaoSearchUrl, searchPlaces, type SearchHit } from '../lib/search';
import { parseFavorite, useAlertSettings, useFavorites, type FavoriteKey } from '../lib/favorites';
import { TONE_ORDER, CATEGORY_STYLES } from '../lib/styles';
import { cn } from '../lib/cn';
import { useI18n, type PlaceNames } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { FavoriteButton } from './FavoriteButton';
import { WeatherIcon } from './WeatherIcon';
import { PlaceResultsSheet } from './PlaceResultsSheet';

export const hitName = (hit: SearchHit, place: PlaceNames): string =>
  hit.kind === 'region' ? place.regionName(hit.id) : hit.kind === 'day' ? place.spotName(hit.id) : place.nightName(hit.id);

/** 목록 줄에 두 줄로 보여 줄 때: 번역 이름과 한국어 이름을 따로 */
const hitParts = (hit: SearchHit, place: PlaceNames) =>
  hit.kind === 'region'
    ? { name: place.region(hit.id).name, korean: place.korean.region(hit.id) }
    : hit.kind === 'day'
      ? { name: place.spot(hit.id).name, korean: place.korean.spot(hit.id) }
      : { name: place.plain.night(hit.id), korean: place.korean.night(hit.id) };

export const favoriteName = (key: FavoriteKey, place: PlaceNames): string => {
  const hit = parseFavorite(key);
  return hit ? hitName(hit, place) : key;
};

interface PlaceSearchProps {
  night: boolean;
  weatherOf: (hit: SearchHit) => DerivedWeather | null;
  onOpen: (hit: SearchHit) => void;
  /** 찾는 말을 AI 도우미에게 */
  onAsk: (text: string) => void;
  onOpenFavorites: () => void;
  regionWeather: (id: RegionId) => DerivedWeather | null;
  onOpenCctv: (id: RegionId) => void;
}

/** 맨 위 통합 검색창(이름 · #해시태그)과 찜 버튼 */
export function PlaceSearch({ night, weatherOf, onOpen, onAsk, onOpenFavorites, regionWeather, onOpenCctv }: PlaceSearchProps) {
  const { t } = useI18n();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  /** 제주 전체에서 찾는 중인 말 */
  const [finding, setFinding] = useState<string | null>(null);
  const favorites = useFavorites();
  const { on } = useAlertSettings();

  const text = query.trim();
  const { hits, noData, more } = searchPlaces(text);
  // 해시태그로 찾을 때는 지금 날씨가 좋은 곳부터
  const toneRank = (hit: SearchHit) => {
    const weather = weatherOf(hit);
    return weather ? TONE_ORDER.indexOf(weather.tone) : 0;
  };
  const shown = text.includes('#') ? [...hits].sort((a, b) => toneRank(a) - toneRank(b)) : hits;

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const choose = (hit: SearchHit) => {
    setOpen(false);
    inputRef.current?.blur(); // 휴대폰 키보드 닫기
    onOpen(hit);
  };
  const ask = () => {
    setOpen(false);
    setQuery('');
    onAsk(text);
  };
  const findAll = () => {
    setOpen(false);
    inputRef.current?.blur();
    setFinding(text.replace(/#/g, ''));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text) return setOpen(true);
    if (shown[0]) choose(shown[0]);
    else findAll();
  };

  return (
    <div
      ref={rootRef}
      className="relative z-30"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          inputRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="flex items-center gap-2 lg:max-w-2xl">
        <form role="search" onSubmit={submit} className="relative min-w-0 flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            placeholder={t.search.placeholder}
            aria-label={t.search.label}
            aria-expanded={open}
            aria-controls={panelId}
            autoComplete="off"
            enterKeyHint="search"
            className={cn('h-12 w-full rounded-full border-[1.5px] border-sky-400 bg-white pl-12 text-base text-slate-900 placeholder:text-slate-500 focus-visible:border-sky-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 sm:text-sm [&::-webkit-search-cancel-button]:hidden', query ? 'pr-12' : 'pr-4')}
          />
          {query && (
            <button
              type="button"
              aria-label={t.search.clear}
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sky-500"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </form>
        <button
          type="button"
          onClick={onOpenFavorites}
          aria-label={`${t.fav.open} (${favorites.length})`}
          title={t.fav.open}
          className="relative grid size-12 shrink-0 place-items-center rounded-full bg-white text-rose-500 shadow-soft ring-1 ring-slate-200 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <Heart aria-hidden className={cn('size-5', favorites.length > 0 && 'fill-rose-500')} />
          {favorites.length > 0 && (
            <span aria-hidden className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-sky-600 px-1 text-2xs font-extrabold leading-5 text-white">
              {favorites.length}
            </span>
          )}
          {on && (
            <span aria-hidden className="absolute -bottom-1 -right-0.5 text-xs">
              🔔
            </span>
          )}
        </button>
      </div>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full mt-2 max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain rounded-3xl bg-white p-2 shadow-xl ring-1 ring-slate-200 lg:max-w-2xl"
      >
        {open && !text && (
          <div className="p-2">
            <p className="text-xs font-bold text-slate-500">{t.search.popular}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {POPULAR_TAGS.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(`#${t.search.tags[id]}`);
                      inputRef.current?.focus();
                    }}
                    className="min-h-10 rounded-full bg-sky-50 px-3.5 py-2 text-sm font-bold text-sky-800 ring-1 ring-sky-200 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                  >
                    #{t.search.tags[id]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {open && text && (
          <>
            {shown.length > 0 ? (
              <ul aria-label={t.search.label}>
                {shown.map((hit) => (
                  <HitRow key={hitKey(hit)} hit={hit} weather={weatherOf(hit)} night={night} onOpen={() => choose(hit)} />
                ))}
              </ul>
            ) : (
              <p role="status" className="px-3 py-3 text-sm font-semibold text-slate-700">
                {noData ? t.search.noFood : t.search.empty}
              </p>
            )}
            <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-100 px-2 pb-1 pt-2">
              {(shown.length === 0 || more) && (
                <a
                  href={kakaoSearchUrl(text)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#FEE500] px-4 py-2 text-sm font-bold text-[#191919] transition hover:bg-[#F5DC00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span aria-hidden>🗺️</span>
                  {t.search.kakao}
                </a>
              )}
              <button
                type="button"
                onClick={findAll}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Search aria-hidden className="size-4 shrink-0" />
                {t.find.button}
              </button>
              <button
                type="button"
                onClick={ask}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-sky-700 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
              >
                <Bot aria-hidden className="size-4 shrink-0" />
                {t.search.ask}
              </button>
            </div>
          </>
        )}
      </div>

      {finding !== null && (
        <PlaceResultsSheet keyword={finding} night={night} regionWeather={regionWeather} onOpenCctv={onOpenCctv} onClose={() => setFinding(null)} />
      )}
    </div>
  );
}

/** 검색 결과·찜 목록의 한 줄: 분류 아이콘 · 이름 · 지금 날씨 · 하트 */
export function HitRow({ hit, weather, night, note, onOpen }: { hit: SearchHit; weather: DerivedWeather | null; night: boolean; note?: string; onOpen: () => void }) {
  const { t, place } = useI18n();
  const name = hitName(hit, place);
  const spot = hit.kind === 'day' ? daySpot(hit.id) : undefined;
  const Icon = spot ? CATEGORY_STYLES[spot.category].icon : hit.kind === 'night' ? MoonStar : MapPin;
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-700">
          <Icon aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold leading-snug text-slate-900 [overflow-wrap:anywhere]">
            <PlaceName {...hitParts(hit, place)} />
          </span>
          <span className="block text-xs text-slate-600">{hit.kind === 'region' ? t.search.region : place.regionName(hit.regionId)}</span>
          {note && <span className="mt-0.5 block text-xs font-bold text-sky-800">{note}</span>}
        </span>
        {weather && (
          <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold tabular-nums text-slate-900">
            <WeatherIcon weather={weather} night={night} className="size-5" />
            <span className="sr-only">{conditionLabel(weather, t)} </span>
            {Math.round(weather.temp)}°
          </span>
        )}
      </button>
      <FavoriteButton id={hitKey(hit) as FavoriteKey} name={name} className="shadow-none" />
    </li>
  );
}
