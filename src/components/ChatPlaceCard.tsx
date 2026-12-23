import { PlaceName } from './PlaceName';
import type { PlaceCardData } from '../lib/chatTopics';
import { SPOT_BY_ID } from '../data/jeju';
import { NIGHT_SPOT_BY_ID } from '../data/nightSpots';
import { nightPhoto, spotPhoto } from '../data/photos';
import { spotInfo } from '../data/spotInfo';
import { useBooking } from '../hooks/useBooking';
import { conditionLabel, suitabilityText } from '../i18n/labels';
import { useI18n } from '../i18n/context';
import { round1 } from '../lib/format';
import { openStatusText } from '../lib/nightText';
import { SUITABILITY_EMOJI } from '../lib/styles';
import { FavoriteButton } from './FavoriteButton';
import { KakaoLink } from './KakaoRoute';
import { PhotoImg } from './PhotoImg';
import { SpotActions, targetText } from './SpotActions';
import { WeatherIcon } from './WeatherIcon';

/** 도우미 답변에 붙는 장소 카드: 지금 날씨 · 영업 상태 · 주차 · 상세정보 · 길찾기 */
export function ChatPlaceCard({ card, night }: { card: PlaceCardData; night: boolean }) {
  const { t, place } = useI18n();
  const booking = useBooking();
  const { kind, id, regionId, minutes, assessment, open, target } = card;
  const { name, korean, hours } = targetText(card, t, place);
  const weather = target?.weather;
  const outlook = target && booking?.outlookOf(target);
  const status = open.status === 'always' ? '' : openStatusText(open, t);
  const position = kind === 'night' ? NIGHT_SPOT_BY_ID[id].position : SPOT_BY_ID[id].position;
  const koName = kind === 'night' ? NIGHT_SPOT_BY_ID[id].name.ko : SPOT_BY_ID[id].name;
  return (
    <li className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start gap-2.5">
        <PhotoImg photo={kind === 'night' ? nightPhoto(id, regionId) : spotPhoto(id, regionId)} className="size-16 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold leading-snug text-slate-900 [overflow-wrap:anywhere]">
            <PlaceName name={name} korean={korean} />
          </h3>
          <p className="text-xs text-slate-600">
            {place.regionName(regionId)} · {minutes === 0 ? t.rec.here : t.common.byCar(minutes)}
          </p>
          {weather && (
            <p className="mt-0.5 flex items-start gap-1 text-xs font-bold text-slate-900">
              <WeatherIcon weather={weather} night={night} className="size-4 shrink-0" />
              <span>
                {conditionLabel(weather, t)} {Math.round(weather.temp)}° · {t.weather.wind(round1(weather.windSpeed))}
              </span>
            </p>
          )}
        </div>
        <FavoriteButton id={`${kind}:${id}`} name={name} className="-mr-1 -mt-1 shadow-none ring-0" />
      </div>
      <div className="mt-1.5 space-y-0.5 text-xs leading-snug text-slate-700">
        {assessment && (
          <p className="font-bold">
            <span aria-hidden>{SUITABILITY_EMOJI[assessment.level]}</span> {suitabilityText(assessment, t)}
          </p>
        )}
        {outlook?.bad && outlook.minutes > 0 && <p className="font-bold text-orange-800">⚠️ {t.rec.tags.badAtArrival}</p>}
        <p>
          <span aria-hidden>🕒</span> {hours}
          {status && <b className="font-bold"> · {status}</b>}
        </p>
        <p>
          <span aria-hidden>🅿️</span> {t.spotInfo.parking[spotInfo(id).parking]}
        </p>
      </div>
      <div className="mt-2">{target ? <SpotActions target={target} /> : <KakaoLink name={koName} position={position} compact className="w-full" />}</div>
    </li>
  );
}
