import { useState } from 'react';
import { CheckCheck, PiggyBank, Ticket as TicketIcon, Trash2 } from 'lucide-react';
import { TICKET_TYPES } from '../data/spotInfo';
import { COUPON_OFF } from '../lib/booking';
import { markTicketUsed, removeTicket, ticketQrText, useTickets, type Ticket } from '../lib/tickets';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { QrCode } from './QrCode';
import { targetText } from './SpotActions';

/** 🎟️ 내 티켓함: 예매한 티켓 · 할인받은 총 금액 · 현장용 QR · 사용 완료 처리 */
export function TicketWallet({ onBrowse }: { onBrowse: () => void }) {
  const { t } = useI18n();
  const format = useFormat();
  const tickets = useTickets();
  // 사용 가능한 티켓을 먼저, 그 안에서는 방문일 순
  const sorted = [...tickets].sort(
    (a, b) => Number(!!a.usedAt) - Number(!!b.usedAt) || a.date.localeCompare(b.date) || b.createdAt.localeCompare(a.createdAt),
  );
  const active = tickets.filter((ticket) => !ticket.usedAt).length;
  const saved = tickets.reduce((sum, ticket) => sum + ticket.saved, 0);

  return (
    <section aria-labelledby="tickets-title" className="space-y-4">
      {/* 밤 색상표에서도 그대로 보이도록 고정 색(hex) */}
      <div
        className="overflow-hidden rounded-3xl p-5 text-[#ffffff] shadow-soft"
        style={{ background: 'linear-gradient(135deg, #0d5fd8 0%, #0b4db3 60%, #123873 100%)' }}
      >
        <div className="flex items-start gap-3">
          <TicketIcon aria-hidden className="mt-0.5 size-7 shrink-0" />
          <div className="min-w-0">
            <h2 id="tickets-title" className="text-xl font-extrabold tracking-tight">
              {t.tickets.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#ffffff]/90">{t.tickets.subtitle}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#ffffff]/15 px-3 py-2.5">
            <dt className="text-xs font-semibold text-[#ffffff]/85">{t.tickets.active}</dt>
            <dd className="text-lg font-extrabold tabular-nums">{t.tickets.count(active)}</dd>
          </div>
          <div className="rounded-2xl bg-[#ffffff]/15 px-3 py-2.5">
            <dt className="flex items-center gap-1 text-xs font-semibold text-[#ffffff]/85">
              <PiggyBank aria-hidden className="size-3.5" />
              {t.tickets.totalSaved}
            </dt>
            <dd className="text-lg font-extrabold tabular-nums">{format.won(saved)}</dd>
          </div>
        </dl>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl bg-white p-6 text-center ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">{t.tickets.empty}</p>
          <button
            type="button"
            onClick={onBrowse}
            className="mt-3 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            {t.tickets.browse}
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((ticket) => (
            <li key={ticket.id}>
              <TicketCard ticket={ticket} withActions />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** 모바일 티켓 한 장 (발급 완료 화면 · 내 티켓함 공용) */
export function TicketCard({ ticket, withActions = false }: { ticket: Ticket; withActions?: boolean }) {
  const { t, place } = useI18n();
  const format = useFormat();
  const [confirming, setConfirming] = useState(false);
  const used = !!ticket.usedAt;
  const name = targetText({ kind: ticket.kind, id: ticket.spotId }, t, place).name || ticket.koName;
  const people = TICKET_TYPES.filter((type) => ticket.counts[type] > 0)
    .map((type) => `${t.booking.types[type]} ${ticket.counts[type]}`)
    .join(' · ');

  return (
    <article className={cn('overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-slate-200', used && 'opacity-75')}>
      <header className="flex items-start justify-between gap-2 bg-sky-50 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-sky-700">
            {place.regionName(ticket.regionId)} · {ticket.kind === 'night' ? '🌙' : '☀️'}
          </p>
          <h3 className="text-base font-extrabold leading-snug text-slate-900 [overflow-wrap:anywhere]">{name}</h3>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold',
            used ? 'bg-slate-200 text-slate-600' : 'bg-emerald-600 text-white',
          )}
        >
          {used ? t.tickets.used : t.tickets.active}
        </span>
      </header>

      {/* 절취선 */}
      <div aria-hidden className="relative h-0 border-t-2 border-dashed border-slate-200">
        <span className="absolute -left-2.5 -top-2.5 size-5 rounded-full bg-slate-100" />
        <span className="absolute -right-2.5 -top-2.5 size-5 rounded-full bg-slate-100" />
      </div>

      <div className="flex flex-col items-center px-4 pt-4">
        <div className="relative">
          <QrCode text={ticketQrText(ticket)} label={t.tickets.qrLabel(name)} className={cn('size-44 p-1', used && 'opacity-25')} />
          {used && (
            <span className="absolute inset-0 grid place-items-center">
              <span className="-rotate-12 rounded-lg border-4 border-rose-500 px-3 py-1 text-lg font-black text-rose-600">{t.tickets.used}</span>
            </span>
          )}
        </div>
        <p className="mt-2 text-[11px] font-semibold text-slate-500">
          {t.tickets.ticketNo} <span className="font-mono font-bold tracking-wider text-slate-900">{ticket.code}</span>
        </p>
        <p className="mt-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-amber-900">{t.tickets.demo}</p>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 px-4 py-4 text-xs">
        <Item label={t.tickets.visitDate} value={format.day(ticket.date)} />
        <Item label={t.tickets.people} value={people} />
        <Item label={t.tickets.paid} value={format.won(ticket.total)} strong />
        <Item label={t.tickets.saved} value={`-${format.won(ticket.saved)}`} accent />
        {ticket.couponId && (
          <div className="col-span-2">
            <Item label={t.tickets.coupon} value={`${t.booking.coupon[ticket.couponId].title} (-${COUPON_OFF[ticket.couponId]}%)`} />
          </div>
        )}
      </dl>

      {withActions && (
        <div className="border-t border-slate-100 px-4 py-3">
          {used ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">{t.tickets.usedAt(format.dateTime(ticket.usedAt!))}</p>
              <button
                type="button"
                onClick={() => removeTicket(ticket.id)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <Trash2 aria-hidden className="size-3.5" />
                {t.tickets.remove}
              </button>
            </div>
          ) : (
            // 실수로 누르지 않게 두 번 눌러야 사용 완료
            <button
              type="button"
              onClick={() => (confirming ? markTicketUsed(ticket.id) : setConfirming(true))}
              onBlur={() => setConfirming(false)}
              className={cn(
                'flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                confirming ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-white text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50',
              )}
            >
              <CheckCheck aria-hidden className="size-4" />
              {confirming ? t.tickets.confirmUsed : t.tickets.markUsed}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function Item({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="font-semibold text-slate-500">{label}</dt>
      <dd className={cn('mt-0.5 font-bold text-slate-900 [overflow-wrap:anywhere]', strong && 'text-sm font-extrabold', accent && 'text-rose-600')}>
        {value}
      </dd>
    </div>
  );
}
