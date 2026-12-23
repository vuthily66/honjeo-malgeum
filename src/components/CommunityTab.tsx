import { RegionLabel } from './PlaceName';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { Cloud, CloudRain, Flag, Gift, Heart, MessagesSquare, Sun, Trash2, Wind, type LucideIcon } from 'lucide-react';
import type { RegionId, WeatherSnapshot } from '../types/weather';
import { REGIONS } from '../data/jeju';
import {
  NOTE_MAX,
  POINTS,
  REPORT_COOLDOWN_MIN,
  REPORT_KINDS,
  balanceOf,
  cooldownLeft,
  postReport,
  redeemVoucher,
  removeReport,
  reportPointsLeft,
  sampleReports,
  toggleHelpful,
  unusedVouchers,
  useCommunity,
  type Report,
  type ReportKind,
} from '../lib/community';
import { SHARING, flagReport, refreshFeed, shareReport, unshareReport, useShare, type ShareState } from '../lib/share';
import { COUPON_OFF } from '../lib/booking';
import { DEMO } from '../lib/demo';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { useFormat } from '../i18n/formatters';
import { conditionLabel } from '../i18n/labels';
import { ShareAccount } from './ShareAccount';
import { WeatherIcon } from './WeatherIcon';

const KIND_STYLE: Record<ReportKind, { icon: LucideIcon; chip: string; on: string }> = {
  sunny: { icon: Sun, chip: 'bg-amber-50 text-amber-700 ring-amber-200', on: 'bg-amber-500 text-white ring-amber-500' },
  cloudy: { icon: Cloud, chip: 'bg-slate-100 text-slate-600 ring-slate-200', on: 'bg-slate-600 text-white ring-slate-600' },
  rain: { icon: CloudRain, chip: 'bg-sky-50 text-sky-700 ring-sky-200', on: 'bg-sky-600 text-white ring-sky-600' },
  wind: { icon: Wind, chip: 'bg-teal-50 text-teal-700 ring-teal-200', on: 'bg-teal-600 text-white ring-teal-600' },
};

const HOUR = 3_600_000;

interface CommunityTabProps {
  snapshot: WeatherSnapshot | null;
  currentId: RegionId;
  now: Date;
  night: boolean;
  onToast: (message: string) => void;
}

/** 💬 커뮤니티: 여행자 날씨 제보 · 권역별 실시간 제보 · ☀️ 맑음 포인트 (DEMO). 로그인하면 제보를 다른 여행자와 나눔 (lib/share.ts) */
export function CommunityTab({ snapshot, currentId, now, night, onToast }: CommunityTabProps) {
  const { t, place } = useI18n();
  const format = useFormat();
  const store = useCommunity();
  const share = useShare();
  const [filter, setFilter] = useState<RegionId | null>(null);

  const balance = balanceOf(store);
  const vouchers = unusedVouchers(store).length;
  const helped = useMemo(() => new Set(store.helped), [store.helped]);
  // 예시 제보는 30분마다 바뀌므로 분 단위로만 다시 만듭니다
  const minute = Math.floor(now.getTime() / 60_000);
  // 예시(가짜) 여행자 제보는 데모 모드에서만 — 실제 이용자가 진짜 제보로 오해하지 않도록
  const samples = useMemo(
    () => (DEMO && snapshot ? sampleReports(snapshot.regions, new Date(minute * 60_000)) : []),
    [snapshot, minute],
  );

  const feed = useMemo(() => {
    const all: Array<Report & { text: string }> = [
      ...share.feed.map((report) => ({ ...report, text: report.note })),
      // 서버에 올린 내 제보는 위 목록에 있으므로 이 기기에만 있는 것만
      ...store.reports.filter((report) => !SHARING || !report.shared).map((report) => ({ ...report, text: report.note })),
      ...samples.map((report) => ({ ...report, text: t.community.sampleNotes[report.kind][report.noteIndex] })),
    ];
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [store.reports, share.feed, samples, t]);

  /** 최근 1시간 권역별 제보 수 · 가장 많은 날씨 */
  const live = useMemo(() => {
    const recent = feed.filter((report) => now.getTime() - Date.parse(report.createdAt) < HOUR);
    return Object.fromEntries(
      REGIONS.map((region) => {
        const mine = recent.filter((report) => report.regionId === region.id);
        const counts = REPORT_KINDS.map((kind) => ({ kind, n: mine.filter((report) => report.kind === kind).length }));
        const top = counts.reduce((best, item) => (item.n > best.n ? item : best), counts[0]);
        return [region.id, { count: mine.length, top: top.n > 0 ? top.kind : null }];
      }),
    ) as Record<RegionId, { count: number; top: ReportKind | null }>;
  }, [feed, now]);

  const shown = (filter ? feed.filter((report) => report.regionId === filter) : feed).slice(0, 30);

  const redeem = () => {
    if (redeemVoucher()) onToast(t.community.redeemed);
  };

  const remove = async (report: Report) => {
    try {
      if (report.shared) await unshareReport(report.id);
      removeReport(report.id);
    } catch {
      onToast(t.share.failed);
    }
  };

  const flag = async (id: string) => {
    try {
      await flagReport(id);
      onToast(t.share.flagged);
    } catch {
      onToast(t.share.failed);
    }
  };

  const helpful = (id: string) => {
    const points = toggleHelpful(id);
    if (points > 0) onToast(t.community.helpedToast(points));
  };

  return (
    <section aria-labelledby="community-title" className="space-y-4">
      {/* 머리 카드 — 밤 색상표에서도 그대로 보이도록 고정 색(hex) */}
      <div
        className="overflow-hidden rounded-3xl p-5 text-[#ffffff] shadow-soft"
        style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 55%, #ea580c 100%)' }}
      >
        <div className="flex items-start gap-3">
          <MessagesSquare aria-hidden className="mt-0.5 size-7 shrink-0" />
          <div className="min-w-0">
            <h2 id="community-title" className="text-xl font-extrabold tracking-tight">
              {t.community.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#ffffff]/90">{DEMO ? t.community.subtitle : SHARING ? t.share.subtitle : t.community.subtitleLocal}</p>
          </div>
        </div>
        {DEMO && (
        <div className="mt-4 rounded-2xl bg-[#ffffff]/15 p-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs font-semibold text-[#ffffff]/90">☀️ {t.community.points}</p>
            <p className="text-2xl font-extrabold tabular-nums">{t.community.pointsValue(balance)}</p>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#ffffff]/25"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={POINTS.redeemCost}
            aria-valuenow={Math.min(balance, POINTS.redeemCost)}
            aria-label={t.community.points}
          >
            <div className="h-full rounded-full bg-[#ffffff]" style={{ width: `${Math.min(100, (balance / POINTS.redeemCost) * 100)}%` }} />
          </div>
          {balance >= POINTS.redeemCost ? (
            <button
              type="button"
              onClick={redeem}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ffffff] px-4 py-2.5 text-sm font-extrabold text-[#c2410c] transition hover:bg-[#fff7ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]"
            >
              <Gift aria-hidden className="size-4" />
              {t.community.redeem(POINTS.redeemCost, COUPON_OFF.points)}
            </button>
          ) : (
            <p className="mt-2 text-xs font-semibold text-[#ffffff]/90">{t.community.redeemNeed(POINTS.redeemCost - balance)}</p>
          )}
          {vouchers > 0 && <p className="mt-2 text-xs font-bold">🎟️ {t.community.vouchers(vouchers)}</p>}
        </div>
        )}
        <p className="mt-3 text-2xs leading-snug text-[#ffffff]/85">{DEMO ? t.community.demo : SHARING ? t.share.note : t.community.localNote}</p>
      </div>

      {SHARING && <ShareAccount share={share} onToast={onToast} />}

      <ReportForm key={currentId} store={store} share={share} defaultRegion={currentId} onToast={onToast} />

      {/* 권역별 실시간 제보 (누르면 아래 목록을 그 권역으로) */}
      <section aria-labelledby="community-live" className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
        <h3 id="community-live" className="text-base font-extrabold text-slate-900">
          {t.community.liveTitle}
        </h3>
        <p className="text-xs text-slate-500">{DEMO || SHARING ? t.community.liveHint : t.community.liveHintLocal}</p>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {REGIONS.map((region) => {
            const weather = snapshot?.regions[region.id];
            const info = live[region.id];
            const active = filter === region.id;
            const TopIcon = info.top ? KIND_STYLE[info.top].icon : null;
            return (
              <li key={region.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(active ? null : region.id)}
                  className={cn(
                    'flex h-full w-full flex-col gap-1 rounded-2xl p-2.5 text-left ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                    active ? 'bg-sky-50 ring-2 ring-sky-500' : 'bg-white ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className="min-w-0 text-sm font-extrabold leading-tight text-slate-900 [overflow-wrap:anywhere]">
                      <RegionLabel id={region.id} className="text-2xs" />
                    </span>
                    {weather && <WeatherIcon weather={weather} night={night} className="size-5 shrink-0" />}
                  </span>
                  <span className="truncate text-2xs text-slate-500">{weather ? t.community.official(conditionLabel(weather, t)) : t.data.none}</span>
                  {info.top && TopIcon ? (
                    <span className="flex min-w-0 flex-col items-start gap-0.5">
                      <span
                        className={cn(
                          'inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-bold ring-1',
                          KIND_STYLE[info.top].chip,
                        )}
                      >
                        <TopIcon aria-hidden className="size-3 shrink-0" />
                        <span className="truncate">{t.community.kinds[info.top]}</span>
                      </span>
                      <span className="text-2xs font-semibold text-slate-500">{t.community.liveCount(info.count)}</span>
                    </span>
                  ) : (
                    <span className="text-2xs font-semibold text-slate-500">{t.community.liveNone}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 최근 제보 */}
      <section aria-labelledby="community-feed" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 id="community-feed" className="text-base font-extrabold text-slate-900">
            {t.community.feedTitle}
            {filter && <span className="ml-1.5 text-sm font-bold text-sky-600">· {place.regionName(filter)}</span>}
          </h3>
          {filter && (
            <button
              type="button"
              onClick={() => setFilter(null)}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              {t.community.all}
            </button>
          )}
        </div>
        {SHARING && share.feedStatus === 'error' && (
          <p role="status" className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            {t.share.loadFailed}
            <button type="button" onClick={() => void refreshFeed()} className="shrink-0 font-bold underline underline-offset-2">
              {t.common.retry}
            </button>
          </p>
        )}
        {shown.length === 0 ? (
          <p className="rounded-3xl bg-white p-5 text-center text-sm text-slate-500 ring-1 ring-slate-200">{t.community.empty}</p>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {shown.map((report) => {
              const style = KIND_STYLE[report.kind];
              const Icon = style.icon;
              const pressed = helped.has(report.id);
              const count = report.helpful + (pressed ? 1 : 0);
              const ago = format.ago(report.createdAt, now) ?? t.community.justNow;
              const name = report.mine ? t.community.you : report.author ?? t.community.nicknames[(report.nick ?? 0) % t.community.nicknames.length];
              return (
                <li key={report.id} className="rounded-2xl bg-white p-3.5 ring-1 ring-slate-200">
                  <div className="flex items-start gap-2.5">
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-full ring-1', style.chip)}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                        <span className="font-extrabold text-slate-900">{t.community.kinds[report.kind]}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-slate-600">{place.regionName(report.regionId)}</span>
                        {report.mine && (
                          <span className="rounded-full bg-sky-600 px-1.5 py-px text-2xs font-bold text-white">{t.community.mine}</span>
                        )}
                        {SHARING && report.mine && !report.shared && (
                          <span className="rounded-full bg-slate-100 px-1.5 py-px text-2xs font-bold text-slate-500">{t.share.onlyHere}</span>
                        )}
                        {report.sample && (
                          <span className="rounded-full bg-slate-100 px-1.5 py-px text-2xs font-bold text-slate-500">{t.community.sample}</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {name} · <time dateTime={report.createdAt}>{ago}</time>
                      </p>
                      {report.text && <p className="mt-1.5 break-words text-sm text-slate-700">{report.text}</p>}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-2">
                    {report.mine ? (
                      <button
                        type="button"
                        onClick={() => void remove(report)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-sky-500"
                      >
                        <Trash2 aria-hidden className="size-3.5" />
                        {t.community.remove}
                      </button>
                    ) : report.shared ? (
                      share.nickname && (
                        <button
                          type="button"
                          onClick={() => void flag(report.id)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-sky-500"
                        >
                          <Flag aria-hidden className="size-3.5" />
                          {t.share.flag}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => helpful(report.id)}
                        aria-pressed={pressed}
                        aria-label={t.community.helpfulAria(count, pressed)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                          pressed ? 'bg-rose-50 text-rose-600 ring-rose-200' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                        )}
                      >
                        <Heart aria-hidden className={cn('size-3.5', pressed && 'fill-current')} />
                        {t.community.helpful} <span className="tabular-nums">{count}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 포인트 규칙 (데모) */}
      {DEMO && (
      <section aria-labelledby="community-rules" className="rounded-3xl bg-amber-50 p-4 ring-1 ring-amber-200">
        <h3 id="community-rules" className="text-sm font-extrabold text-amber-900">
          ☀️ {t.community.rulesTitle}
        </h3>
        <ul className="mt-2 space-y-1 text-sm text-amber-900/90">
          <li>· {t.community.rules.report(POINTS.report, POINTS.reportDailyCap)}</li>
          <li>· {t.community.rules.helpful(POINTS.helpful, POINTS.helpfulDailyCap)}</li>
          <li>· {t.community.rules.redeem(POINTS.redeemCost, COUPON_OFF.points)}</li>
        </ul>
      </section>
      )}
    </section>
  );
}

/** 지금 하늘 제보하기 */
function ReportForm({
  store,
  share,
  defaultRegion,
  onToast,
}: {
  store: ReturnType<typeof useCommunity>;
  share: ShareState;
  defaultRegion: RegionId;
  onToast: (message: string) => void;
}) {
  const { t, place } = useI18n();
  const id = useId();
  const [regionId, setRegionId] = useState<RegionId>(defaultRegion);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState('');
  const wait = cooldownLeft(store, regionId);
  const points = reportPointsLeft(store);
  const [busy, setBusy] = useState(false);
  // 로그인했으면 닉네임을 정한 뒤에 나눌 수 있음. 로그인하지 않았으면 이 기기에만 저장
  const signedIn = SHARING && !!share.user;
  const needName = signedIn && !share.nickname;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!kind || wait > 0 || busy || needName) return;
    let sharedId: string | undefined;
    if (signedIn) {
      setBusy(true);
      try {
        sharedId = await shareReport({ regionId, kind, note });
      } catch (error) {
        const code = error instanceof Error ? error.message : '';
        onToast(code === 'COOLDOWN' ? t.community.cooldown(REPORT_COOLDOWN_MIN) : code === 'DAILY_LIMIT' ? t.share.dailyLimit : t.share.failed);
        return;
      } finally {
        setBusy(false);
      }
    }
    const result = postReport({ regionId, kind, note }, sharedId);
    if (!result.ok) {
      onToast(t.community.cooldown(result.cooldown));
      return;
    }
    onToast(sharedId ? t.share.posted : !DEMO ? t.community.postedLocal : result.points > 0 ? t.community.posted(result.points) : t.community.postedNoPoints);
    setKind(null);
    setNote('');
  };

  return (
    <form onSubmit={(event) => void submit(event)} aria-labelledby={`${id}-title`} className="space-y-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
      <h3 id={`${id}-title`} className="text-base font-extrabold text-slate-900">
        {t.community.formTitle}
      </h3>
      <label className="block">
        <span className="text-xs font-bold text-slate-600">{t.community.region}</span>
        <select
          value={regionId}
          onChange={(event) => setRegionId(event.target.value as RegionId)}
          className="mt-1 block w-full rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 ring-1 ring-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          {REGIONS.map((region) => (
            <option key={region.id} value={region.id}>
              {place.regionName(region.id)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-xs font-bold text-slate-600">{t.community.kindLegend}</legend>
        <div className="mt-1 grid grid-cols-4 gap-1.5">
          {REPORT_KINDS.map((value) => {
            const style = KIND_STYLE[value];
            const Icon = style.icon;
            const checked = kind === value;
            return (
              <label
                key={value}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-center text-xs font-bold ring-1 transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-500',
                  checked ? style.on : style.chip,
                )}
              >
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={value}
                  checked={checked}
                  onChange={() => setKind(value)}
                  className="sr-only"
                />
                <Icon aria-hidden className="size-6" />
                <span className="leading-tight">{t.community.kinds[value]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className="block">
        <span className="flex justify-between text-xs font-bold text-slate-600">
          {t.community.noteLabel}
          <span className="font-semibold tabular-nums text-slate-500">
            {note.length}/{NOTE_MAX}
          </span>
        </span>
        <input
          type="text"
          value={note}
          maxLength={NOTE_MAX}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t.community.notePlaceholder}
          className="mt-1 block w-full rounded-xl bg-white px-3 py-2.5 text-sm text-slate-900 ring-1 ring-slate-200 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-sky-500"
        />
      </label>
      {wait > 0 && (
        <p role="status" className="text-xs font-semibold text-amber-700">
          {t.community.cooldown(wait)}
        </p>
      )}
      <button
        type="submit"
        disabled={!kind || wait > 0 || busy || needName}
        className="w-full rounded-full bg-sky-600 px-5 py-3 text-sm font-extrabold text-white transition enabled:hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        {needName ? t.share.nicknameFirst : DEMO && points > 0 ? t.community.submit(points) : t.community.submitNoPoints}
      </button>
    </form>
  );
}
