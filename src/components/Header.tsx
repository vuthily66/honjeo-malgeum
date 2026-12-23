import type { ReactNode } from 'react';
import { CloudOff, CloudRain, Clock, LoaderCircle, RefreshCw, ShieldCheck, Smartphone, Sun, TriangleAlert } from 'lucide-react';
import type { WeatherLoadError, WeatherSnapshot } from '../types/weather';
import { formatObservedAt } from '../lib/format';
import { isStale } from '../lib/recommend';
import { cn } from '../lib/cn';
import { useNow } from '../hooks/useNow';
import { LiveClock } from './LiveClock';
import { LanguageSwitcher } from './LanguageSwitcher';
import { TripModeToggle } from './TripModeToggle';
import type { TripMode } from '../hooks/useTripMode';
import { useI18n } from '../i18n/context';
import { apiErrorText } from '../i18n/labels';

interface HeaderProps {
  snapshot: WeatherSnapshot | null;
  /** 기상청 날씨를 (다시) 불러오지 못한 이유 */
  error: WeatherLoadError | null;
  isLoading: boolean;
  onRefresh: () => void;
  /** PC 넓은 화면에서만: 폰 목업 화면으로 돌아가기 */
  onPhoneView?: () => void;
  /** ☀️ 낮 여행 / 🌙 밤 여행 */
  tripMode: TripMode;
  onTripModeChange: (mode: TripMode) => void;
}

export function Header({ snapshot, error, isLoading, onRefresh, onPhoneView, tripMode, onTripModeChange }: HeaderProps) {
  const { t } = useI18n();
  return (
    <header className="bg-white/90 pt-[var(--safe-top)] backdrop-blur-md lg:sticky lg:top-0 lg:z-40">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-x-3 gap-y-2 max-sm:flex-wrap">
          {/* 휴대폰: 앱 이름 아래에 소개 문구 대신 연결 상태(누르면 새로고침)만 한 줄로 */}
          <div className="min-w-0 flex-1">
            <Brand mobileStatus={<MobileStatus snapshot={snapshot} error={error} isLoading={isLoading} onRefresh={onRefresh} />} />
          </div>
          {onPhoneView && (
            <button
              type="button"
              onClick={onPhoneView}
              className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:inline-flex"
            >
              <Smartphone aria-hidden className="size-3.5 text-sky-600" />
              <span className="hidden lg:inline">{t.shell.phoneView}</span>
              <span className="sr-only lg:hidden">{t.shell.phoneView}</span>
            </button>
          )}
          {/* 휴대폰: ‘낮 여행 / 밤 여행’ 글자가 다 보이게 둘째 줄 전체로 */}
          <TripModeToggle mode={tripMode} onChange={onTripModeChange} className="max-sm:order-last max-sm:w-full" />
          <LanguageSwitcher iconOnMobile />
      </div>
        <div className="hidden flex-col gap-3 md:flex xl:flex-row xl:items-center">
          <TrustBar snapshot={snapshot} error={error} isLoading={isLoading} onRefresh={onRefresh} />
        </div>
      </div>
    </header>
  );
}

/** 브랜드 영문 표기 */
const BRAND_LATIN = 'Honjeo Malgeum';

/** mobileStatus: 넘기면 휴대폰에서 영문 병기·소개 문구 대신 이것을 보여 줌 */
export function Brand({ mobileStatus }: { mobileStatus?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-sky-400 via-sky-300 to-amber-300 shadow-md shadow-sky-200">
        <Sun aria-hidden className="size-6 fill-white/30 text-white" strokeWidth={2.5} />
        <span className="absolute -bottom-1.5 -left-1.5 grid size-6 place-items-center rounded-full bg-white shadow-sm ring-1 ring-slate-100">
          <CloudRain aria-hidden className="size-3.5 text-blue-500" />
        </span>
      </span>
      <div className="min-w-0">
        <h1 className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{t.common.appName}</span>
          {/* 영문 병기 (이름이 이미 로마자인 언어에서는 생략) */}
          {t.common.appName !== BRAND_LATIN && (
            <span className={cn('text-2xs font-bold uppercase tracking-wider text-sky-600', Boolean(mobileStatus) && 'hidden md:inline')}>{BRAND_LATIN}</span>
          )}
        </h1>
        {mobileStatus && <div className="md:hidden">{mobileStatus}</div>}
        <p className={cn('text-sm font-medium text-slate-500', Boolean(mobileStatus) && 'hidden md:block')}>{t.common.tagline}</p>
      </div>
    </div>
  );
}

interface TrustBarProps {
  snapshot: WeatherSnapshot | null;
  error: WeatherLoadError | null;
  isLoading: boolean;
  onRefresh: () => void;
}

/** 관측값이 오래됐는지 (1분마다 다시 확인) */
function useStale(snapshot: WeatherSnapshot | null): boolean {
  const now = useNow(60_000);
  return snapshot !== null && isStale(snapshot, now);
}

/** 휴대폰 헤더: 연결 상태 한 줄. 누르면 날씨를 새로고침 */
function MobileStatus({ snapshot, error, isLoading, onRefresh }: TrustBarProps) {
  const { t } = useI18n();
  const stale = useStale(snapshot);
  const label = error && !snapshot ? t.header.apiFallback : stale ? t.data.stale : error ? t.header.apiFallback : snapshot ? t.header.liveOn : t.header.connecting;
  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={isLoading}
      aria-label={`${label} · ${t.common.refresh}`}
      className={cn(
        '-my-3.5 inline-flex min-h-11 items-center gap-1.5 rounded-full text-left text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
        error || stale ? 'text-orange-700' : snapshot ? 'text-emerald-700' : 'text-sky-700',
      )}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
      {label}
      <RefreshCw aria-hidden className={cn('size-3 shrink-0 text-slate-400', isLoading && 'animate-spin')} />
    </button>
  );
}

function TrustBar({ snapshot, error, isLoading, onRefresh }: TrustBarProps) {
  const { t } = useI18n();
  const stale = useStale(snapshot);
  const live = snapshot?.source === 'kma' && !stale;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-xs">
      <span
        title={t.header.trustLiveTitle}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1',
          live ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-slate-600 ring-slate-200',
        )}
      >
        <ShieldCheck aria-hidden className={cn('size-3.5 shrink-0', live ? 'text-emerald-600' : 'text-sky-600')} />
        <span className="2xl:hidden">{t.header.trustShort}</span>
        <span className="hidden 2xl:inline">{t.header.trustLong}</span>
      </span>

      <StatusPill snapshot={snapshot} error={error} stale={stale} />

      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-600 ring-1 ring-slate-200">
        <Clock aria-hidden className="size-3.5 text-slate-400" />
        <span className="sr-only">{t.header.nowTime}</span>
        <LiveClock className="tabular-nums" />
        <span className="text-slate-500">KST</span>
      </span>

      {snapshot && (
        <span className="hidden items-center rounded-full bg-white px-3 py-1 text-slate-500 ring-1 ring-slate-200 md:inline-flex">
          {t.data.times({ observed: formatObservedAt(snapshot.observedAt), fetched: formatObservedAt(snapshot.fetchedAt) })}
        </span>
      )}

      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoading}
        className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-60"
      >
        <RefreshCw aria-hidden className={cn('size-3.5', isLoading && 'animate-spin')} />
        {t.common.refresh}
      </button>
    </div>
  );
}

function StatusPill({ snapshot, error, stale }: { snapshot: WeatherSnapshot | null; error: WeatherLoadError | null; stale: boolean }) {
  const { t } = useI18n();
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold';

  // 날씨를 한 번도 받지 못함 / 받아 둔 날씨가 있지만 최신 갱신 실패
  if (error) {
    return (
      <span
        title={apiErrorText(error.code, error.reason, t)}
        className={cn(base, 'bg-orange-50 text-orange-700 ring-1 ring-orange-200')}
      >
        {snapshot ? <TriangleAlert aria-hidden className="size-3.5" /> : <CloudOff aria-hidden className="size-3.5" />}
        {t.header.apiFallback}
      </span>
    );
  }

  if (!snapshot) {
    return (
      <span className={cn(base, 'bg-sky-50 text-sky-700 ring-1 ring-sky-200')}>
        <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
        {t.header.connecting}
      </span>
    );
  }

  if (stale) {
    return (
      <span title={t.data.staleHint} className={cn(base, 'bg-orange-50 text-orange-700 ring-1 ring-orange-200')}>
        <TriangleAlert aria-hidden className="size-3.5" />
        {t.data.stale}
      </span>
    );
  }

  return (
    <span className={cn(base, 'bg-emerald-600 text-white')}>
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/80" />
        <span className="relative inline-flex size-2 rounded-full bg-white" />
      </span>
      {t.header.liveOn}
    </span>
  );
}
