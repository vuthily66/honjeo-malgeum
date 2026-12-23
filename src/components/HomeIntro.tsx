import { useState, type FormEvent } from 'react';
import { Bot, Search } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS } from '../data/jeju';
import { regionPhoto } from '../data/photos';
import { conditionEmoji } from '../lib/weatherLogic';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { PhotoImg } from './PhotoImg';

interface HomeIntroProps {
  /** 날씨를 받지 못했으면 null (사진과 이름만) */
  snapshot: WeatherSnapshot | null;
  currentId: RegionId;
  recommendedId: RegionId | null;
  nightTrip: boolean;
  /** 검색창 → AI 도우미에게 질문 */
  onAsk: (text: string) => void;
  /** 동그란 권역 사진 → 그 권역 관광지 보기 */
  onPickRegion: (id: RegionId) => void;
}

/** 홈 맨 위: 인사 · 큰 제목(둘째 줄 주황) · 검색창 · 동그란 권역 사진 줄 (TravelSafe 홈 구성) */
export function HomeIntro({ snapshot, currentId, recommendedId, nightTrip, onAsk, onPickRegion }: HomeIntroProps) {
  const { t, place } = useI18n();
  const [text, setText] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const question = text.trim();
    if (!question) return;
    onAsk(question);
    setText('');
  };

  return (
    <section aria-labelledby="home-title" className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-slate-500">{t.home.greeting}</p>
        <h2 id="home-title" className="mt-1 text-[1.85rem] font-extrabold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl">
          {nightTrip ? t.home.headlineNight1 : t.home.headline1}
          <br />
          <span className="text-sunset-ink">{nightTrip ? t.home.headlineNight2 : t.home.headline2}</span>
        </h2>
      </div>

      <form role="search" onSubmit={submit} className="flex max-w-2xl items-center gap-3">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t.home.searchLabel}</span>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t.home.searchPlaceholder}
            enterKeyHint="search"
            className="h-12 w-full rounded-full border-[1.5px] border-sky-400 bg-white pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-100 sm:text-sm"
          />
        </label>
        {/* 휴대폰은 키보드의 검색 키와 하단 ‘AI 가이드’ 탭이 있어 숨김 */}
        <button
          type="submit"
          aria-label={t.home.askButton}
          title={t.home.searchLabel}
          className="hidden size-12 shrink-0 place-items-center rounded-full bg-white text-sky-600 shadow-soft ring-1 ring-slate-100 transition hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 md:grid"
        >
          <Bot aria-hidden className="size-5" />
        </button>
      </form>

      <div>
        <h3 className="text-lg font-extrabold text-slate-900">{t.home.whereTitle}</h3>
        <ul className="-mx-4 mt-1.5 flex gap-4 overflow-x-auto px-4 pb-1 pt-1.5 scrollbar-none sm:mx-0 sm:px-0">
          {REGIONS.map((region) => {
            const weather = snapshot?.regions[region.id];
            const name = place.regionName(region.id);
            const current = region.id === currentId;
            const recommended = region.id === recommendedId;
            return (
              <li key={region.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onPickRegion(region.id)}
                  aria-label={weather ? `${name} · ${conditionLabel(weather, t)} ${Math.round(weather.temp)}°C` : name}
                  className="group flex w-[4.5rem] flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span className="relative">
                    <PhotoImg
                      photo={regionPhoto(region.id)}
                      className={cn(
                        'size-16 rounded-full ring-[3px] ring-offset-2 ring-offset-white transition group-hover:scale-105',
                        recommended ? 'ring-sunset' : current ? 'ring-sky-600' : 'ring-transparent',
                      )}
                    />
                    {weather && (
                      <span
                        aria-hidden
                        className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-white text-sm shadow-md"
                      >
                        {conditionEmoji(weather)}
                      </span>
                    )}
                  </span>
                  <span className="w-full truncate text-center text-xs font-bold text-slate-800">{name}</span>
                  {weather && (
                    <span className="-mt-1 text-2xs font-semibold tabular-nums text-slate-500">{Math.round(weather.temp)}°</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
