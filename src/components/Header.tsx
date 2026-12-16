import { CloudRain, Clock, FlaskConical, LoaderCircle, RefreshCw, ShieldCheck, Smartphone, Sun, TriangleAlert } from 'lucide-react';
import type { DataMode, WeatherSnapshot } from '../types/weather';
import { formatObservedAt } from '../lib/format';
import { cn } from '../lib/cn';
import { DEMO } from '../lib/demo';
import { LiveClock } from './LiveClock';
import { ScenarioToggle } from './ScenarioToggle';
import { LanguageSwitcher } from './LanguageSwitcher';
import { TripModeToggle } from './TripModeToggle';
import type { TripMode } from '../hooks/useTripMode';
import { useI18n } from '../i18n/context';
import { apiErrorText } from '../i18n/labels';

interface HeaderProps {
  mode: DataMode;
  onModeChange: (mode: DataMode) => void;
  snapshot: WeatherSnapshot | null;
  isLoading: boolean;
  onRefresh: () => void;
  /** 모바일에서 홈 탭이 아닐 때는 시나리오·상태 줄을 접어 화면을 넓게 씁니다 */
  compactOnMobile?: boolean;
  /** PC 넓은 화면에서만: 폰 목업 화면으로 돌아가기 */
  onPhoneView?: () => void;
  /** ☀️ 낮 여행 / 🌙 밤 여행 */
  tripMode: TripMode;
  onTripModeChange: (mode: TripMode) => void;
}

export function Header({ mode, onModeChange, snapshot, isLoading, onRefresh, compactOnMobile, onPhoneView, tripMode, onTripModeChange }: HeaderProps) {
  const { t } = useI18n();
  return (
    <header className="bg-white/90 pt-[var(--safe-top)] backdrop-blur-md lg:sticky lg:top-0 lg:z-40">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between gap-3">
          <Brand />
          {/* 좁은 화면: 언어 선택 아래에 낮/밤 전환을 쌓아 앱 이름 자리를 남김 */}
          <div className="flex shrink-0 flex-col-reverse items-end gap-1.5 pt-1 sm:flex-row sm:items-center sm:gap-2">
            {onPhoneView && (
              <button
                type="button"
                onClick={onPhoneView}
                className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 sm:inline-flex"
              >
                <Smartphone aria-hidden className="size-3.5 text-sky-600" />
                <span className="hidden md:inline">{t.shell.phoneView}</span>
                <span className="sr-only md:hidden">{t.shell.phoneView}</span>
              </button>
            )}
            <TripModeToggle mode={tripMode} onChange={onTripModeChange} />
            <LanguageSwitcher />
          </div>
        </div>
        <div className={cn('flex-col gap-3 xl:flex-row xl:items-center', compactOnMobile ? 'hidden md:flex' : 'flex')}>
          {/* 가짜 날씨로 바꾸는 시연용 버튼이라 데모(?demo=1)에서만 */}
          {DEMO && <ScenarioToggle mode={mode} onChange={onModeChange} />}
          <TrustBar snapshot={snapshot} isLoading={isLoading} onRefresh={onRefresh} />
        </div>
      </div>
    </header>
  );
}

/** 브랜드 영문 표기 */
const BRAND_LATIN = 'Honjeo Malgeum';

export function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3">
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
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600">{BRAND_LATIN}</span>
          )}
        </h1>
        <p className="text-sm font-medium text-slate-500">{t.common.tagline}</p>
      </div>
    </div>
  );
}

interface TrustBarProps {
  snapshot: WeatherSnapshot | null;
  isLoading: boolean;
  onRefresh: () => void;
}

function TrustBar({ snapshot, isLoading, onRefresh }: TrustBarProps) {
  const { t } = useI18n();
  const live = snapshot?.source === 'kma';
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-xs">
      <span
        title={live ? t.header.trustLiveTitle : t.header.trustSimTitle}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1',
          live ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-slate-600 ring-slate-200',
        )}
      >
        <ShieldCheck aria-hidden className={cn('size-3.5 shrink-0', live ? 'text-emerald-600' : 'text-sky-600')} />
        <span className="2xl:hidden">{t.header.trustShort}</span>
        <span className="hidden 2xl:inline">{t.header.trustLong}</span>
      </span>

      <StatusPill snapshot={snapshot} />

      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-600 ring-1 ring-slate-200">
        <Clock aria-hidden className="size-3.5 text-slate-400" />
        <span className="sr-only">{t.header.nowTime}</span>
        <LiveClock className="tabular-nums" />
        <span className="text-slate-400">KST</span>
      </span>

      {snapshot && (
        <span className="hidden items-center rounded-full bg-white px-3 py-1 text-slate-500 ring-1 ring-slate-200 md:inline-flex">
          {t.header.autoRefresh(formatObservedAt(snapshot.observedAt))}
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

function StatusPill({ snapshot }: { snapshot: WeatherSnapshot | null }) {
  const { t } = useI18n();
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold';

  if (!snapshot) {
    return (
      <span className={cn(base, 'bg-sky-50 text-sky-700 ring-1 ring-sky-200')}>
        <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
        {t.header.connecting}
      </span>
    );
  }

  if (snapshot.source === 'kma') {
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

  if (snapshot.fallbackReason) {
    return (
      <span
        title={apiErrorText(snapshot.fallbackCode, snapshot.fallbackReason, t)}
        className={cn(base, 'bg-orange-50 text-orange-700 ring-1 ring-orange-200')}>
        <TriangleAlert aria-hidden className="size-3.5" />
        {t.header.apiFallback}
      </span>
    );
  }

  return (
    <span
      title={t.header.simTitle}
      className={cn(base, 'bg-amber-50 text-amber-800 ring-1 ring-amber-200')}
    >
      <FlaskConical aria-hidden className="size-3.5" />
      {t.header.simPill(snapshot.scenario ?? 'A')}
    </span>
  );
}
