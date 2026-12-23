import { PlaceName } from './PlaceName';
import { Clock } from 'lucide-react';
import type { DerivedWeather, RegionId } from '../types/weather';
import type { Spot } from '../data/jeju';
import { kakaoCourseUrl, pickCourses, type CourseKind } from '../lib/courses';
import { dayTarget } from '../lib/booking';
import { useBooking } from '../hooks/useBooking';
import { useOrigin } from '../hooks/useOrigin';
import { useI18n } from '../i18n/context';
import { Swipe } from './Swipe';

const EMOJI: Record<CourseKind, string> = { drive: '🚗', run: '🏃', oreum: '⛰️', camellia: '🌺', forest: '🌲', indoor: '🏛️' };

interface CourseSectionProps {
  regionId: RegionId;
  weather: DerivedWeather | null;
  now: Date;
  spotWeather: (spot: Spot) => DerivedWeather | null;
}

/** 고른 권역의 날씨 맞춤 코스 (최대 3개): 장소를 누르면 상세, 노란 버튼은 카카오맵 여러 곳 길찾기 */
export function CourseSection({ regionId, weather, now, spotWeather }: CourseSectionProps) {
  const { t, place } = useI18n();
  const booking = useBooking();
  const { origin } = useOrigin();
  const { mood, courses } = pickCourses({ regionId, weather, now, spotWeather });
  if (courses.length === 0) return null;
  // 날씨로 고르지 않았을 때(밤 · 날씨 없음)는 ‘날씨 맞춤’이라고 하지 않음
  const title = (mood === 'dark' || mood === 'unknown' ? t.courses.plainTitle : t.courses.title)(place.regionName(regionId));
  return (
    <section aria-labelledby="course-title" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-soft sm:p-6">
      <h2 id="course-title" className="text-lg font-extrabold leading-snug text-slate-900">
        {title}
      </h2>
      <p className="mt-0.5 text-sm text-slate-600">{t.courses.why[mood]}</p>
      <div className="mt-3">
        <Swipe key={`${regionId}-${mood}`} label={title} itemClass="w-[82%]" bleed="-mx-4 px-4 scroll-px-4" gridClass="sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {courses.map(({ kind, stops, minutes }) => (
            <article key={`${kind}-${stops[0].id}`} className="flex h-full flex-col rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <h3 className="text-base font-extrabold leading-snug text-slate-900">
                <span aria-hidden>{EMOJI[kind]}</span> {t.courses.kinds[kind]}
              </h3>
              <ol className="mt-2 flex-1">
                {stops.map((spot, index) => {
                  const own = spotWeather(spot);
                  const label = (
                    <>
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-sky-600 text-xs font-extrabold text-white">
                        {index + 1}
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        <PlaceName name={place.spot(spot.id).name} korean={place.korean.spot(spot.id)} />
                      </span>
                    </>
                  );
                  return (
                    <li key={spot.id}>
                      {booking && own ? (
                        <button
                          type="button"
                          onClick={() => booking.open(dayTarget(spot, own), 'info')}
                          className="flex min-h-11 w-full items-center gap-2 rounded-xl text-left text-sm font-bold text-slate-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500"
                        >
                          {label}
                        </button>
                      ) : (
                        <span className="flex min-h-11 items-center gap-2 text-sm font-bold text-slate-800">{label}</span>
                      )}
                    </li>
                  );
                })}
              </ol>
              <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-slate-600">
                <Clock aria-hidden className="mt-px size-3.5 shrink-0 text-slate-400" />
                {t.courses.stay(t.spotInfo.minutes(minutes))}
              </p>
              <a
                href={kakaoCourseUrl([{ name: origin.koName, position: origin.position }, ...stops])}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#FEE500] px-4 py-2 text-center text-sm font-bold leading-tight text-[#191919] shadow-sm transition hover:bg-[#F5DC00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <span aria-hidden>🗺️</span>
                {t.courses.route}
              </a>
            </article>
          ))}
        </Swipe>
      </div>
    </section>
  );
}
