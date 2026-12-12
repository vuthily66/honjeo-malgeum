import { CloudRain, Clock, FlaskConical, LoaderCircle, RefreshCw, ShieldCheck, Sun, TriangleAlert } from 'lucide-react';
import type { DataMode, WeatherSnapshot } from '../types/weather';
import { HAS_ITS_KEY } from '../services/weatherApi';
import { formatObservedAt } from '../lib/format';
import { cn } from '../lib/cn';
import { LiveClock } from './LiveClock';
import { ScenarioToggle } from './ScenarioToggle';

interface HeaderProps {
  mode: DataMode;
  onModeChange: (mode: DataMode) => void;
  snapshot: WeatherSnapshot | null;
  isLoading: boolean;
  onRefresh: () => void;
}

export function Header({ mode, onModeChange, snapshot, isLoading, onRefresh }: HeaderProps) {
  return (
    <header className="border-b border-slate-200/70 bg-white/85 backdrop-blur-md lg:sticky lg:top-0 lg:z-40">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Brand />
          <ScenarioToggle mode={mode} onChange={onModeChange} />
        </div>
        <TrustBar snapshot={snapshot} isLoading={isLoading} onRefresh={onRefresh} />
      </div>
    </header>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-sky-400 via-sky-300 to-amber-300 shadow-md shadow-sky-200">
        <Sun aria-hidden className="size-6 fill-white/30 text-white" strokeWidth={2.5} />
        <span className="absolute -bottom-1.5 -left-1.5 grid size-6 place-items-center rounded-full bg-white shadow-sm ring-1 ring-slate-100">
          <CloudRain aria-hidden className="size-3.5 text-blue-500" />
        </span>
      </span>
      <div className="min-w-0">
        <h1 className="flex items-baseline gap-2">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">제주 맑음 대피소</span>
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-sky-600 sm:inline">
            Jeju Weather Escape
          </span>
        </h1>
        <p className="text-sm font-medium text-slate-500">지금 비 와도 25분만 가면 햇빛 쨍쨍!</p>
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
  const live = snapshot?.source === 'kma';
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span
        title={
          live
            ? '기상청 초단기실황 수치와 해안·도로 CCTV 화면으로 날씨를 교차 확인합니다'
            : '실시간 모드에서는 기상청 초단기실황 수치와 해안·도로 CCTV 화면으로 날씨를 교차 확인합니다'
        }
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1',
          live ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-slate-600 ring-slate-200',
        )}
      >
        <ShieldCheck aria-hidden className={cn('size-3.5 shrink-0', live ? 'text-emerald-600' : 'text-sky-600')} />
        <span className="sm:hidden">기상청 실황 + 해안·도로 CCTV 검증</span>
        <span className="hidden sm:inline">기상청 초단기실황 API 연동 + 제주 주요 해안·도로 실시간 CCTV 검증됨</span>
      </span>

      <StatusPill snapshot={snapshot} />

      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-600 ring-1 ring-slate-200">
        <Clock aria-hidden className="size-3.5 text-slate-400" />
        <span className="sr-only">현재 시각</span>
        <LiveClock className="tabular-nums" />
        <span className="text-slate-400">KST</span>
      </span>

      {snapshot && (
        <span className="hidden items-center rounded-full bg-white px-3 py-1 text-slate-500 ring-1 ring-slate-200 md:inline-flex">
          관측 {formatObservedAt(snapshot.observedAt)} 기준 · 10분마다 자동 갱신
        </span>
      )}

      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoading}
        className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-60"
      >
        <RefreshCw aria-hidden className={cn('size-3.5', isLoading && 'animate-spin')} />
        새로고침
      </button>
    </div>
  );
}

function StatusPill({ snapshot }: { snapshot: WeatherSnapshot | null }) {
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold';

  if (!snapshot) {
    return (
      <span className={cn(base, 'bg-sky-50 text-sky-700 ring-1 ring-sky-200')}>
        <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
        실시간 데이터 연결 중…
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
        실시간 연동 중{HAS_ITS_KEY ? '' : ' · CCTV는 시뮬레이션'}
      </span>
    );
  }

  if (snapshot.fallbackReason) {
    return (
      <span title={snapshot.fallbackReason} className={cn(base, 'bg-orange-50 text-orange-700 ring-1 ring-orange-200')}>
        <TriangleAlert aria-hidden className="size-3.5" />
        API 미연결 → 시뮬레이션
      </span>
    );
  }

  return (
    <span
      title="API 키 없이도 바로 테스트할 수 있는 가상 데이터예요. 실제 관측값이 아닙니다."
      className={cn(base, 'bg-amber-50 text-amber-800 ring-1 ring-amber-200')}
    >
      <FlaskConical aria-hidden className="size-3.5" />
      시뮬레이션 데이터 · 시나리오 {snapshot.scenario}
    </span>
  );
}
