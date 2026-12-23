import { ChevronDown, Clock3, TriangleAlert } from 'lucide-react';
import type { BookTarget } from '../lib/booking';
import { nextHours, weatherAt, type SpotOutlook } from '../lib/spotForecast';
import { alternativeName, alternativeReason, badText, outlookText } from '../lib/recommendText';
import { useBooking } from '../hooks/useBooking';
import { useI18n } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { isNightAt } from '../lib/weatherLogic';
import { forecastTime } from '../lib/recommend';
import { WeatherIcon } from './WeatherIcon';

/** 12:45 도착(추정) · 예보 맑음 11°C · 강수확률 10%  (예보가 없으면 ‘예보 없음’) */
export function ArrivalLine({ outlook, now }: { outlook: Pick<SpotOutlook, 'arrival' | 'minutes'>; now: Date }) {
  const { t } = useI18n();
  const text = outlookText(outlook, t, now);
  if (!text) return null;
  return (
    <p className="flex items-start gap-1.5 text-xs font-semibold leading-snug text-slate-700">
      <Clock3 aria-hidden className="mt-px size-3.5 shrink-0 text-sky-600" />
      {text}
    </p>
  );
}

/** 관광지 카드: 도착할 때 날씨 한 줄. 나쁘면 알림을 눌러 대신 갈 곳을 펼칩니다 */
export function CardArrival({ target }: { target: BookTarget }) {
  const { t } = useI18n();
  const booking = useBooking();
  if (!booking) return null;
  const outlook = booking.outlookOf(target);
  if (!outlook) return null;
  return (
    <>
      <ArrivalLine outlook={outlook} now={booking.now} />
      {outlook.bad && (
        <details className="group rounded-2xl bg-orange-50 px-3 py-2 text-orange-800 ring-1 ring-orange-200">
          <summary className="flex cursor-pointer list-none items-start gap-1.5 rounded text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 [&::-webkit-details-marker]:hidden">
            <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
            <span className="min-w-0 flex-1">
              {badText(outlook, t)} · <span className="underline underline-offset-2">{t.arrive.instead}</span>
            </span>
            <ChevronDown aria-hidden className="size-4 shrink-0 transition group-open:rotate-180" />
          </summary>
          <Alternatives outlook={outlook} />
        </details>
      )}
    </>
  );
}

/** 대신 갈 곳 1~2곳과 이유. 누르면 그 권역의 관광지 목록으로 */
function Alternatives({ outlook }: { outlook: SpotOutlook }) {
  const { t, place } = useI18n();
  const booking = useBooking();
  if (!booking) return null;
  if (outlook.alternatives.length === 0) return <p className="mt-2 text-xs text-slate-700">{t.arrive.noAlternative}</p>;
  return (
    <ul className="mt-2 space-y-1.5">
      {outlook.alternatives.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => booking.showRegion(item.regionId)}
            className="w-full rounded-xl bg-white px-3 py-2 text-left ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <span className="block text-sm font-extrabold text-slate-900">
              {alternativeName(item, place)} <span className="text-xs font-semibold text-slate-600">{place.region(item.regionId).name}</span>
            </span>
            <span className="block text-xs leading-snug text-slate-600">{alternativeReason(item, t, booking.now)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 상세 시트: 도착할 때 날씨 + 앞으로 1~3시간 + (나쁘면) 대신 갈 곳 */
export function ArrivalPanel({ target }: { target: BookTarget }) {
  const { t } = useI18n();
  const booking = useBooking();
  const outlook = booking?.outlookOf(target);
  if (!booking || !outlook) return null;
  const hours = nextHours(target.weather, booking.now);
  return (
    <section className="space-y-3">
      <ArrivalLine outlook={outlook} now={booking.now} />
      {outlook.bad && (
        <div className="rounded-2xl bg-orange-50 px-3 py-2.5 text-orange-800 ring-1 ring-orange-200">
          <p className="flex items-start gap-1.5 text-sm font-bold">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {badText(outlook, t)}
          </p>
          {outlook.alternatives.length > 0 && <p className="mt-2 text-xs font-bold text-slate-700">{t.arrive.instead}</p>}
          <Alternatives outlook={outlook} />
        </div>
      )}
      <div>
        <h3 className="text-sm font-extrabold text-slate-900">{t.arrive.next}</h3>
        {hours.length === 0 ? (
          <p className="mt-1 text-xs text-slate-600">{t.arrive.nextNone}</p>
        ) : (
          <ol className="mt-2 grid grid-cols-3 gap-1.5">
            {hours.map((hour) => {
              const weather = weatherAt(target.weather, { ...hour, temp: hour.temp!, sky: hour.sky! });
              return (
                <li key={`${hour.date}${hour.hour}`} className="flex flex-col items-center rounded-xl bg-slate-50 px-1 py-2 text-center">
                  <span className="text-xs font-semibold tabular-nums text-slate-600">{t.arrive.hour(hour.hour)}</span>
                  <WeatherIcon weather={weather} night={isNightAt(new Date(forecastTime(hour)))} className="my-1 size-6" />
                  <span className="text-xs font-bold text-slate-900">
                    {conditionLabel(weather, t)} {Math.round(weather.temp)}°
                  </span>
                  <span className="text-xs tabular-nums text-slate-600">
                    {t.spotCard.pop} {hour.pop}%
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
