import type { ReactNode } from 'react';
import { Cctv, Clock, Info, ParkingSquare, Ticket, Timer } from 'lucide-react';
import { spotInfo, type SpotInfo } from '../data/spotInfo';
import { NIGHT_SPOT_BY_ID } from '../data/nightSpots';
import { SPOT_BY_ID } from '../data/jeju';
import { COUPON_OFF, appUnitPrice, bestCoupon, eligibleCoupons, type BookTarget } from '../lib/booking';
import { hoursText } from '../lib/nightText';
import { cn } from '../lib/cn';
import { useBooking } from '../hooks/useBooking';
import { DEMO } from '../lib/demo';
import { useI18n, type PlaceNames } from '../i18n/context';
import type { Messages } from '../i18n/messages';
import { useFormat } from '../i18n/formatters';
import { DistanceText, KakaoLink } from './KakaoRoute';

/** 언어에 맞춘 관광지 이름·소개·분류·운영 시간 (낮·밤 공용) */
export function targetText(target: Pick<BookTarget, 'kind' | 'id'>, t: Messages, place: PlaceNames) {
  const info = spotInfo(target.id);
  if (target.kind === 'night') {
    const spot = NIGHT_SPOT_BY_ID[target.id];
    return {
      name: spot ? spot.name[place.lang] : target.id,
      korean: place.korean.night(target.id),
      intro: spot ? spot.note[place.lang] : '',
      tip: null as string | null,
      category: spot ? t.night.categories[spot.category] : '',
      hours: hoursText(spot?.hours ?? null, t),
    };
  }
  const text = place.spot(target.id);
  const spot = SPOT_BY_ID[target.id];
  return {
    name: text.name,
    korean: place.korean.spot(target.id),
    intro: text.description,
    tip: text.tip ?? null,
    category: spot ? t.category[spot.category] : '',
    hours: hoursText(info.hours ?? null, t),
  };
}

/** 지금 날씨로 자동 적용되는 가장 큰 쿠폰 할인율 (없으면 null) */
export function useActiveCouponOff(target: BookTarget): number | null {
  const booking = useBooking();
  if (!booking) return null;
  const best = bestCoupon(eligibleCoupons({ target, currentId: booking.currentId, currentWeather: booking.currentWeather }));
  return best ? COUPON_OFF[best] : null;
}

/** 카드 요약: 운영 시간 · 추천 소요 시간 · 주차 */
export function SpotFacts({ target, info, className }: { target: BookTarget; info: SpotInfo; className?: string }) {
  const { t, place } = useI18n();
  const items: Array<{ icon: typeof Clock; label: string; value: string }> = [
    { icon: Clock, label: t.spotInfo.hours, value: targetText(target, t, place).hours },
    { icon: Timer, label: t.spotInfo.duration, value: t.spotInfo.minutes(info.minutes) },
    { icon: ParkingSquare, label: t.spotInfo.parkingLabel, value: t.spotInfo.parking[info.parking] },
  ];
  return (
    <dl className={cn('space-y-1 rounded-2xl bg-slate-50 px-3 py-2', className)}>
      {items.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-3 text-xs leading-snug">
          <dt className="flex shrink-0 items-center gap-1.5 font-semibold text-slate-600">
            <Icon aria-hidden className="size-3.5 shrink-0 text-slate-400" />
            {label}
          </dt>
          <dd className="min-w-0 text-right font-bold text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 앱 전용 할인가: 정가(취소선) → 앱 전용가 + % OFF (무료면 ‘무료 입장’) */
export function PriceTag({ target, info, className }: { target: BookTarget; info: SpotInfo; className?: string }) {
  const { t } = useI18n();
  const format = useFormat();
  const couponOff = useActiveCouponOff(target);
  const price = info.price;
  if (info.food) return null; // 식당: 입장료가 없음
  if (!price) {
    return (
      <p className={cn('inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200', className)}>
        {t.spotInfo.freeEntry}
      </p>
    );
  }
  // 데모가 아니면 앱 전용 할인가·쿠폰 없이 정가(참고 값)만
  if (!DEMO) {
    return (
      <p className={cn('flex flex-wrap items-baseline gap-x-1.5 text-xs text-slate-500', className)}>
        <span className="font-semibold">{t.spotInfo.perAdult} · {t.spotInfo.regularPrice}</span>
        <strong className="text-sm font-extrabold text-slate-900 tabular-nums">{format.won(price.adult)}</strong>
      </p>
    );
  }
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span className="text-2xs font-semibold text-slate-500">{t.spotInfo.perAdult}</span>
      <s className="text-xs font-semibold text-slate-500 tabular-nums">
        <span className="sr-only">{t.spotInfo.regularPrice} </span>
        {format.won(price.adult)}
      </s>
      <strong className="text-base font-extrabold text-slate-900 tabular-nums">
        <span className="sr-only">{t.spotInfo.appPrice} </span>
        {format.won(appUnitPrice(price, 'adult'))}
      </strong>
      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-2xs font-extrabold text-white">{t.spotInfo.off(price.appOff)}</span>
      {couponOff && (
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-2xs font-bold text-amber-800 ring-1 ring-amber-200">
          {t.spotInfo.weatherCoupon(couponOff)}
        </span>
      )}
    </div>
  );
}

/** 카드 버튼은 모두 같은 크기 */
const CARD_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-1 rounded-full px-2 py-2 text-center text-xs font-bold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500';
const CARD_BUTTON_PLAIN = 'bg-white text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50';

/** 버튼을 두 칸씩, 하나만 있으면 한 줄 전체로 */
export function CardButtonRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-1.5 [&>*:last-child:nth-child(odd)]:col-span-2">{children}</div>;
}

export function CctvButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={onClick} aria-label={t.spotCard.cctv} title={t.spotCard.cctv} className={cn(CARD_BUTTON, CARD_BUTTON_PLAIN)}>
      <Cctv aria-hidden className="size-3.5 shrink-0 text-rose-500" />
      CCTV
    </button>
  );
}

interface SpotActionsProps {
  target: BookTarget;
  /** 둘째 줄 버튼: CCTV · 다른 지도 (카드마다 다름) */
  children?: ReactNode;
}

/** 카드 아래 버튼 3종: [상세정보] [🎟️ 할인 티켓 예매] [🗺️ 카카오맵 길찾기] + 거리 */
export function SpotActions({ target, children }: SpotActionsProps) {
  const { t } = useI18n();
  const booking = useBooking();
  const info = spotInfo(target.id);

  return (
    <div className="space-y-1.5">
      <DistanceText position={target.position} from={booking?.userLocation ?? null} />
      <div className={cn('grid gap-1.5', DEMO ? 'grid-cols-3' : 'grid-cols-2')}>
        <button
          type="button"
          disabled={!booking}
          onClick={() => booking?.open(target, 'info')}
          className={cn(CARD_BUTTON, CARD_BUTTON_PLAIN)}
        >
          <Info aria-hidden className="size-3.5 shrink-0" />
          {t.spotInfo.detail}
        </button>
        {!DEMO ? null : info.price ? (
          <button
            type="button"
            disabled={!booking}
            onClick={() => booking?.open(target, 'ticket')}
            // 주황 버튼 글자는 밤 색상표에서도 읽히도록 진한 갈색 hex로 고정
            className={cn(CARD_BUTTON, 'bg-sunset text-[#3b1d00] shadow-sm hover:brightness-95')}
          >
            <Ticket aria-hidden className="size-3.5 shrink-0" />
            {t.spotInfo.book}
          </button>
        ) : (
          <p className={cn(CARD_BUTTON, 'bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-emerald-200')}>{t.spotInfo.bookFree}</p>
        )}
        <KakaoLink name={target.koName} position={target.position} compact />
      </div>
      {children && <CardButtonRow>{children}</CardButtonRow>}
    </div>
  );
}
