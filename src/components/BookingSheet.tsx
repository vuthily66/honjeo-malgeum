import { OriginBar } from './OriginBar';
import { PlaceName } from './PlaceName';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Cctv, CheckCircle2, LoaderCircle, Minus, Plus, ShieldAlert, Sparkles, Ticket as TicketIcon, X, Zap } from 'lucide-react';
import { TICKET_TYPES, spotInfo, type TicketType } from '../data/spotInfo';
import {
  COUPON_IDS,
  COUPON_OFF,
  appUnitPrice,
  bestCoupon,
  eligibleCoupons,
  kstDateKey,
  quote,
  totalPeople,
  weatherPoints,
  type BookTarget,
  type CouponId,
  type Counts,
} from '../lib/booking';
import { addTicket, type Ticket } from '../lib/tickets';
import { cn } from '../lib/cn';
import { round1 } from '../lib/format';
import type { DerivedWeather, RegionId } from '../types/weather';
import { useModalDialog } from '../hooks/useModalDialog';
import type { BookingTab } from '../hooks/useBooking';
import type { UserLocation } from '../hooks/useUserLocation';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { conditionLabel } from '../i18n/labels';
import { nightPhoto, spotPhoto } from '../data/photos';
import { ArrivalPanel } from './ArrivalInfo';
import { FavoriteButton } from './FavoriteButton';
import { NearbyParking } from './NearbyParking';
import { PhotoImg } from './PhotoImg';
import { PlaceReviews } from './PlaceReviews';
import { WeatherIcon } from './WeatherIcon';
import { DistanceText, KakaoLink } from './KakaoRoute';
import { SpotFacts, targetText } from './SpotActions';
import { TicketCard } from './TicketWallet';
import { DEMO } from '../lib/demo';
import { spendVoucher, useHasVoucher } from '../lib/community';

interface BookingSheetProps {
  target: BookTarget;
  initialTab: BookingTab;
  currentId: RegionId;
  currentWeather: DerivedWeather;
  userLocation: UserLocation | null;
  now: Date;
  night: boolean;
  onClose: () => void;
  onOpenCctv: (target: BookTarget) => void;
  onShowWallet: () => void;
}

const DAYS = 7;
const MAX_PER_TYPE = 10;

/** 관광지 상세정보 · 날씨 연동 할인 티켓 예매 (휴대폰은 아래에서 올라오는 시트, 넓은 화면은 가운데 창) */
export function BookingSheet({
  target,
  initialTab,
  currentId,
  currentWeather,
  userLocation,
  now,
  night,
  onClose,
  onOpenCctv,
  onShowWallet,
}: BookingSheetProps) {
  const { t, place } = useI18n();
  const titleId = useId();
  const tabsId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalDialog(dialogRef, onClose);

  const info = spotInfo(target.id);
  const text = targetText(target, t, place);
  const [tab, setTab] = useState<BookingTab>(DEMO ? initialTab : 'info');
  const [issued, setIssued] = useState<Ticket | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // 탭을 바꾸면 내용 맨 위부터
  // (요즘 브라우저의 scrollTo는 Promise를 돌려주므로 효과 함수가 값을 돌려주지 않게 중괄호로 감쌈)
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [tab, issued]);

  const photo = target.kind === 'night' ? nightPhoto(target.id, target.regionId) : spotPhoto(target.id, target.regionId);
  const tabs: Array<{ id: BookingTab; label: string }> = [
    { id: 'info', label: t.booking.tabs.info },
    { id: 'ticket', label: t.booking.tabs.ticket },
  ];

  return (
    <div className="fixed inset-0 z-50 m-0! flex items-end justify-center pt-(--safe-top) sm:items-center sm:p-4 sm:pt-4">
      <div aria-hidden onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-fade-in" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl motion-safe:animate-modal-in sm:rounded-3xl"
      >
        {/* 끌어내리는 손잡이 모양 (휴대폰 시트 느낌) */}
        <span aria-hidden className="absolute left-1/2 top-2 z-10 h-1.5 w-10 -translate-x-1/2 rounded-full bg-white/80 sm:hidden" />
        <header className="relative h-28 shrink-0">
          <PhotoImg photo={photo} className="absolute inset-0 size-full" />
          <span aria-hidden className="absolute inset-0 bg-linear-to-t from-[#0b1224]/85 via-[#0b1224]/30 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex items-end gap-3">
            <div className="min-w-0 flex-1 text-[#ffffff]">
              <p className="text-xs font-bold opacity-90">
                {place.regionName(target.regionId)} · {text.category}
              </p>
              <h2 id={titleId} className="text-xl font-extrabold leading-tight [overflow-wrap:anywhere]">
                <PlaceName name={text.name} korean={text.korean} className="text-sm text-inherit! opacity-90" />
              </h2>
            </div>
          </div>
          <FavoriteButton id={`${target.kind}:${target.id}`} name={text.name} className="absolute right-14 top-2" />
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label={t.common.close}
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-[#0b1224]/55 text-[#ffffff] backdrop-blur-sm transition hover:bg-[#0b1224]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        {DEMO && (
        <div role="tablist" aria-label={text.name} className="flex shrink-0 gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map(({ id, label }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                id={`${tabsId}-${id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${tabsId}-${id}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                  const next = id === 'info' ? 'ticket' : 'info';
                  setTab(next);
                  document.getElementById(`${tabsId}-${next}`)?.focus();
                }}
                className={cn(
                  'relative flex-1 rounded-t-xl px-3 py-2.5 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500',
                  active ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                {id === 'ticket' && <TicketIcon aria-hidden className="mr-1 inline size-4 align-[-3px]" />}
                {label}
                <span aria-hidden className={cn('absolute inset-x-3 bottom-0 h-0.5 rounded-full', active ? 'bg-sky-600' : 'bg-transparent')} />
              </button>
            );
          })}
        </div>
        )}

        <div
          ref={bodyRef}
          role={DEMO ? "tabpanel" : undefined}
          id={`${tabsId}-${tab}-panel`}
          aria-labelledby={DEMO ? `${tabsId}-${tab}` : undefined}
          className="overflow-y-auto overscroll-contain px-4 pb-[calc(1.25rem+var(--safe-bottom))] pt-4 sm:px-5 sm:pb-5"
        >
          {tab === 'info' ? (
            <InfoPanel
              target={target}
              text={text}
              night={night}
              userLocation={userLocation}
              onOpenCctv={() => onOpenCctv(target)}
              onBook={() => setTab('ticket')}
            />
          ) : issued ? (
            <IssuedPanel ticket={issued} onShowWallet={onShowWallet} onClose={onClose} />
          ) : info.price ? (
            <TicketPanel target={target} currentId={currentId} currentWeather={currentWeather} now={now} onIssued={setIssued} />
          ) : (
            <div className="space-y-3 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <p>{t.booking.freeEntry}</p>
              <KakaoLink name={target.koName} position={target.position} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 상세 정보 탭 ── */

interface InfoPanelProps {
  target: BookTarget;
  text: ReturnType<typeof targetText>;
  night: boolean;
  userLocation: UserLocation | null;
  onOpenCctv: () => void;
  onBook: () => void;
}

function InfoPanel({ target, text, night, userLocation, onOpenCctv, onBook }: InfoPanelProps) {
  const { t } = useI18n();
  const format = useFormat();
  const info = spotInfo(target.id);
  const points = weatherPoints(target);
  const { weather } = target;
  const pointText = (point: (typeof points)[number]) => {
    switch (point.key) {
      case 'windStrong':
      case 'calmOutdoor':
        return t.booking.points[point.key](point.wind);
      case 'cold':
        return t.booking.points.cold(point.feels);
      case 'needsRain':
        return t.assess.needsRain();
      default:
        return t.booking.points[point.key];
    }
  };

  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-sm font-extrabold text-slate-900">{t.booking.intro}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text.intro}</p>
        {text.tip && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">💡 {text.tip}</p>}
      </section>

      <section>
        <h3 className="text-sm font-extrabold text-slate-900">{t.booking.facts}</h3>
        <SpotFacts target={target} info={info} className="mt-2" />
        {!info.food && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span className="font-bold text-slate-900">{t.booking.price}</span>
            {info.price
              ? TICKET_TYPES.map((type) => `${t.booking.types[type]} ${format.won(info.price![type])}`).join(' · ')
              : t.spotInfo.freeEntry}
          </p>
        )}
      </section>

      <NearbyParking name={target.koName} position={target.position} />

      <section className="rounded-2xl bg-sky-50 p-3.5 ring-1 ring-sky-100">
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-sky-800">
          <Sparkles aria-hidden className="size-4" />
          {t.booking.weatherPoint}
        </h3>
        <div className="mt-2 flex items-center gap-2.5">
          <WeatherIcon weather={weather} night={night} className="size-8 shrink-0" />
          <p className="text-xs font-semibold text-slate-600">
            {conditionLabel(weather, t)} · {round1(weather.temp)}° ({t.spotCard.feels} {round1(weather.feelsLike)}°) ·{' '}
            {t.spotCard.wind} {round1(weather.windSpeed)}m/s
          </p>
        </div>
        <ul className="mt-2 space-y-1">
          {points.map((point) => (
            <li key={point.key} className="text-sm font-bold leading-snug text-slate-900">
              {pointText(point)}
            </li>
          ))}
        </ul>
      </section>

      <ArrivalPanel target={target} />

      <section>
        <h3 className="text-sm font-extrabold text-slate-900">{t.booking.amenities}</h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {info.amenities.map((amenity) => (
            <li key={amenity} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
              {t.spotInfo.amenities[amenity]}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenCctv}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <Cctv aria-hidden className="size-4" />
          {t.booking.cctv}
        </button>
        <KakaoLink name={target.koName} position={target.position} />
        <DistanceText position={target.position} from={userLocation} />
      </div>
      <OriginBar />

      <PlaceReviews placeKey={`${target.kind}:${target.id}`} />

      {DEMO && info.price && (
        <button
          type="button"
          onClick={onBook}
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-sunset px-4 py-3 text-sm font-extrabold text-[#3b1d00] shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          <TicketIcon aria-hidden className="size-4" />
          {t.spotInfo.book}
        </button>
      )}
      <p className="text-2xs leading-relaxed text-slate-500">{t.spotInfo.sampleNote}</p>
    </div>
  );
}

/* ── 할인 티켓 탭 ── */

interface TicketPanelProps {
  target: BookTarget;
  currentId: RegionId;
  currentWeather: DerivedWeather;
  now: Date;
  onIssued: (ticket: Ticket) => void;
}

function TicketPanel({ target, currentId, currentWeather, now, onIssued }: TicketPanelProps) {
  const { t } = useI18n();
  const format = useFormat();
  const groupId = useId();
  const price = spotInfo(target.id).price!;
  const dates = useMemo(() => Array.from({ length: DAYS }, (_, i) => kstDateKey(now, i)), [now]);
  const [date, setDate] = useState(dates[0]);
  const [counts, setCounts] = useState<Counts>({ adult: 1, youth: 0, child: 0 });
  const hasPointsVoucher = useHasVoucher();
  const eligible = eligibleCoupons({ target, currentId, currentWeather, hasPointsVoucher });
  // 처음엔 쓸 수 있는 쿠폰 중 가장 큰 것을 자동 적용
  const autoCoupon = bestCoupon(eligible);
  const [coupon, setCoupon] = useState<CouponId | null>(autoCoupon);
  const activeCoupon = coupon && eligible.includes(coupon) ? coupon : null;
  const result = quote(price, counts, activeCoupon ? COUPON_OFF[activeCoupon] : 0);
  const people = totalPeople(counts);
  const [paying, setPaying] = useState(false);
  const isToday = date === dates[0];

  const change = (type: TicketType, delta: number) =>
    setCounts((previous) => ({ ...previous, [type]: Math.min(MAX_PER_TYPE, Math.max(0, previous[type] + delta)) }));

  const pay = () => {
    if (people === 0 || paying) return;
    setPaying(true);
    // 데모 결제: 실제 결제 없이 잠깐 처리하는 척만 하고 티켓을 만듭니다
    window.setTimeout(() => {
      const ticket = addTicket({
        spotId: target.id,
        kind: target.kind,
        regionId: target.regionId,
        koName: target.koName,
        date,
        counts,
        regular: result.regular,
        total: result.total,
        saved: result.saved,
        couponId: activeCoupon,
      });
      // ☀️ 맑음 포인트 쿠폰은 한 장 쓰면 없어짐
      if (activeCoupon === 'points') spendVoucher(ticket.id);
      onIssued(ticket);
    }, 900);
  };

  return (
    <div className="space-y-5">
      {/* 방문 날짜 */}
      <fieldset>
        <legend className="flex w-full items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
          {t.booking.date}
          {isToday && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-2xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <Zap aria-hidden className="size-3" />
              {t.booking.todayBadge}
            </span>
          )}
        </legend>
        <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none">
          {dates.map((key, index) => {
            const active = key === date;
            return (
              <label
                key={key}
                className={cn(
                  'relative flex min-w-16 shrink-0 cursor-pointer flex-col items-center rounded-2xl px-2.5 py-2 text-center ring-1 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-500',
                  active ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-200 hover:ring-sky-300',
                )}
              >
                <input type="radio" name={`${groupId}-date`} value={key} checked={active} onChange={() => setDate(key)} className="sr-only" />
                <span className={cn('text-2xs font-bold', active ? 'text-white/90' : index === 0 ? 'text-emerald-600' : 'text-slate-500')}>
                  {index === 0 ? t.booking.today : ' '}
                </span>
                <span className="whitespace-nowrap text-xs font-extrabold">{format.day(key)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 인원 */}
      <fieldset>
        <legend className="text-sm font-extrabold text-slate-900">{t.booking.people}</legend>
        <ul className="mt-2 divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
          {TICKET_TYPES.map((type) => {
            const label = t.booking.types[type];
            return (
              <li key={type} className="flex items-center gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">
                    {label} <span className="text-2xs font-semibold text-slate-500">{t.booking.typeAges[type]}</span>
                  </p>
                  <p className="text-xs tabular-nums">
                    <s className="text-slate-500">{format.won(price[type])}</s>{' '}
                    <strong className="font-extrabold text-slate-900">{format.won(appUnitPrice(price, type))}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <StepButton label={t.booking.less(label)} disabled={counts[type] === 0} onClick={() => change(type, -1)}>
                    <Minus aria-hidden className="size-4" />
                  </StepButton>
                  <output aria-live="polite" aria-label={label} className="w-7 text-center text-base font-extrabold tabular-nums text-slate-900">
                    {counts[type]}
                  </output>
                  <StepButton label={t.booking.more(label)} disabled={counts[type] === MAX_PER_TYPE} onClick={() => change(type, 1)}>
                    <Plus aria-hidden className="size-4" />
                  </StepButton>
                </div>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {/* 날씨 연동 쿠폰 */}
      <fieldset>
        <legend className="text-sm font-extrabold text-slate-900">{t.booking.coupons}</legend>
        <div className="mt-2 space-y-1.5">
          {COUPON_IDS.map((id) => {
            const ok = eligible.includes(id);
            const checked = activeCoupon === id;
            return (
              <label
                key={id}
                className={cn(
                  'flex items-start gap-2.5 rounded-2xl px-3 py-2.5 ring-1 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-500',
                  !ok && 'cursor-not-allowed opacity-55',
                  ok && 'cursor-pointer',
                  checked ? 'bg-amber-50 ring-amber-300' : 'bg-white ring-slate-200',
                )}
              >
                <input
                  type="radio"
                  name={`${groupId}-coupon`}
                  checked={checked}
                  disabled={!ok}
                  onChange={() => setCoupon(id)}
                  className="mt-1 size-4 accent-amber-600"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-extrabold text-slate-900">
                    {t.booking.coupon[id].title}
                    <span className="text-rose-600">-{COUPON_OFF[id]}%</span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-px text-2xs font-bold',
                        !ok ? 'bg-slate-100 text-slate-500' : id === autoCoupon ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
                      )}
                    >
                      {!ok ? t.booking.couponOff : id === autoCoupon ? t.booking.couponAuto : t.booking.couponAvailable}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{t.booking.coupon[id].when}</span>
                </span>
              </label>
            );
          })}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-semibold text-slate-600 has-focus-visible:outline-2 has-focus-visible:outline-sky-500">
            <input
              type="radio"
              name={`${groupId}-coupon`}
              checked={activeCoupon === null}
              onChange={() => setCoupon(null)}
              className="size-4 accent-amber-600"
            />
            {t.booking.couponNone}
          </label>
        </div>
      </fieldset>

      {/* 최종 금액 */}
      <section aria-live="polite" className="rounded-2xl bg-slate-50 p-3.5">
        <dl className="space-y-1 text-sm">
          <Row label={t.booking.regular} value={format.won(result.regular)} muted />
          <Row label={t.booking.appDiscount(price.appOff)} value={`-${format.won(result.appDiscount)}`} accent />
          {activeCoupon && (
            <Row label={activeCoupon === 'points' ? `${t.booking.coupon.points.title} (-${COUPON_OFF.points}%)` : t.booking.couponDiscount(COUPON_OFF[activeCoupon])} value={`-${format.won(result.couponDiscount)}`} accent />
          )}
          <div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-2">
            <dt className="font-extrabold text-slate-900">{t.booking.total}</dt>
            <dd className="text-xl font-extrabold tabular-nums text-slate-900">{format.won(result.total)}</dd>
          </div>
        </dl>
        {result.saved > 0 && (
          <p className="mt-1 text-right text-xs font-bold text-rose-600">{t.booking.saved(format.won(result.saved))}</p>
        )}
      </section>

      <p className="flex gap-2 rounded-2xl bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900 ring-1 ring-amber-200">
        <ShieldAlert aria-hidden className="mt-px size-4 shrink-0" />
        {t.booking.demoNote}
      </p>

      <button
        type="button"
        onClick={pay}
        disabled={people === 0 || paying}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-3.5 text-base font-extrabold text-white shadow-md shadow-sky-200 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        {paying ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <TicketIcon aria-hidden className="size-5" />}
        {paying ? t.booking.paying : t.booking.pay}
      </button>
      {people === 0 && <p className="text-center text-xs font-semibold text-rose-600">{t.booking.needPeople}</p>}
    </div>
  );
}

function StepButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full bg-white text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:ring-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
    >
      {children}
    </button>
  );
}

function Row({ label, value, muted, accent }: { label: string; value: string; muted?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn(muted ? 'text-slate-500' : 'text-slate-700')}>{label}</dt>
      <dd className={cn('font-bold tabular-nums', accent ? 'text-rose-600' : 'text-slate-700', muted && 'line-through decoration-slate-300')}>
        {value}
      </dd>
    </div>
  );
}

/* ── 발급 완료 ── */

function IssuedPanel({ ticket, onShowWallet, onClose }: { ticket: Ticket; onShowWallet: () => void; onClose: () => void }) {
  const { t } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // 화면 낭독기에도 발급 완료를 바로 알림
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <div className="space-y-4">
      <div className="text-center">
        <CheckCircle2 aria-hidden className="mx-auto size-10 text-emerald-500" />
        <h3 ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-extrabold text-slate-900 outline-none">
          {t.booking.issued}
        </h3>
        <p className="text-sm text-slate-500">{t.booking.issuedHint}</p>
      </div>
      <TicketCard ticket={ticket} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onShowWallet}
          className="flex-1 rounded-full bg-sky-600 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.booking.goWallet}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-5 py-3 text-sm font-bold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
        >
          {t.common.close}
        </button>
      </div>
    </div>
  );
}
