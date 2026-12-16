import { useEffect, useId, useRef, useState } from 'react';
import { Cctv, ExternalLink, Info, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import type { DataSource, DerivedWeather, RegionId, SpotCategory } from '../types/weather';
import {
  apiErrorCode,
  describeApiError,
  fetchNearbyCCTV,
  findNearbyJejuCctvs,
  latLngToKmaGrid,
  type CctvInfo,
} from '../services/weatherApi';
import { useApiStatus } from '../services/apiStatus';
import { assessVisit } from '../lib/nightLogic';
import { useNow } from '../hooks/useNow';
import { SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { formatObservedFull, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n, type I18nValue } from '../i18n/context';
import { apiErrorText, assessText, conditionLabel, precipLabel, precipSummary, skyLabel, suitabilityText, windDirLabel } from '../i18n/labels';
import { fill } from '../i18n/rich';
import { LiveClock } from './LiveClock';
import { LiveCctvPlayer } from './LiveCctvPlayer';
import { SkyCamScene, type SceneKind } from './SkyCamScene';

export interface CctvTarget {
  /** 모달을 다시 마운트할 때 쓰는 고유 키 */
  key: string;
  spotId: string;
  regionId: RegionId;
  category: SpotCategory;
  lat: number;
  lng: number;
  weather: DerivedWeather;
  /** 처음 보여 줄 카메라 (CCTV 탭에서 고른 카메라, 예: 'jeju:tapdong') */
  preferCctvId?: string;
}

interface CctvModalProps {
  target: CctvTarget;
  source: DataSource;
  month: number;
  night: boolean;
  onClose: () => void;
}

type ItsState =
  | { status: 'off' }
  | { status: 'loading' }
  | { status: 'ready'; list: CctvInfo[] }
  | { status: 'error'; code: string | undefined; message: string };

type CamTab = { kind: 'live'; id: string; cctv: CctvInfo } | { kind: 'sim'; id: string; cam: SimCam };

interface SimCam {
  id: string;
  name: string;
  scene: SceneKind;
}

const PRIMARY_SCENE: Record<SpotCategory, SceneKind> = {
  해변: 'coast',
  오름: 'oreum',
  숲길: 'forest',
  '실내/전시': 'town',
};

function simulatedCams(target: CctvTarget, { t, place }: Pick<I18nValue, 't' | 'place'>): SimCam[] {
  const primary = PRIMARY_SCENE[target.category];
  const regionName = place.regionName(target.regionId);
  const sim = t.cctv.sim;
  let third: SceneKind;
  if (target.regionId === 'hallasan') third = primary === 'oreum' ? 'forest' : 'oreum';
  else third = primary === 'coast' ? 'town' : 'coast';
  const thirdName: Record<SceneKind, string> = {
    coast: sim.coast(regionName),
    town: sim.town(regionName),
    oreum: sim.ridge,
    forest: sim.forest,
    road: sim.road(regionName),
  };
  return [
    { id: 'cam1', name: sim.toward(place.spotName(target.spotId)), scene: primary },
    { id: 'cam2', name: sim.entryRoad(regionName), scene: 'road' },
    { id: 'cam3', name: thirdName[third], scene: third },
  ];
}

const FOCUSABLE = 'a[href], button:not([disabled]), summary, select, input, video[controls], [tabindex]:not([tabindex="-1"])';

/** 관광지 주변 CCTV 화면 + 기상청 수치를 나란히 놓고 하늘 상태를 교차 확인하는 모달 */
export function CctvModal({ target, source, month, night, onClose }: CctvModalProps) {
  const i18n = useI18n();
  const { t, place } = i18n;
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // ITS 키는 서버에만 있고, 여기서는 있다/없다만 압니다 (/api/status)
  const hasItsKey = useApiStatus().its;
  const [itsResult, setIts] = useState<ItsState>({ status: 'loading' });
  const its: ItsState = hasItsKey ? itsResult : { status: 'off' };
  // 고른 카메라를 순서가 아닌 id로 기억 (ITS 목록이 늦게 와서 순서가 바뀌어도 그대로)
  const [camId, setCamId] = useState<string | null>(target.preferCctvId ?? null);

  // ESC 닫기 · 포커스 가두기 · 배경 스크롤 잠금 · 닫힌 뒤 원래 위치로 포커스 복귀
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.getClientRects().length > 0,
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, []);

  const now = useNow(60_000);

  // ITS 키가 있으면 주변 5km 도로 CCTV를 찾습니다
  useEffect(() => {
    if (!hasItsKey) return;
    let cancelled = false;
    fetchNearbyCCTV(target.lat, target.lng, { radiusKm: 5, limit: 6 })
      .then((list) => {
        if (!cancelled) setIts({ status: 'ready', list });
      })
      .catch((error: unknown) => {
        if (!cancelled) setIts({ status: 'error', code: apiErrorCode(error), message: describeApiError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [hasItsKey, target.lat, target.lng]);

  // 실제 영상: 재난안전대책본부 CCTV(키 불필요) + ITS 도로 CCTV(키가 있을 때)를 가까운 순으로
  const itsCams = its.status === 'ready' ? its.list : [];
  const nearby = findNearbyJejuCctvs(target.lat, target.lng);
  // CCTV 탭에서 고른 카메라가 가까운 3곳 밖이면 맨 앞에 붙입니다
  const preferred =
    target.preferCctvId && !nearby.some((cctv) => cctv.id === target.preferCctvId)
      ? findNearbyJejuCctvs(target.lat, target.lng, { radiusKm: 200, limit: 50 }).filter((cctv) => cctv.id === target.preferCctvId)
      : [];
  const liveCams = [...preferred, ...[...nearby, ...itsCams].sort((a, b) => a.distanceKm - b.distanceKm)].slice(0, 6);
  const simCams = simulatedCams(target, i18n);
  const tabs: CamTab[] = [
    ...liveCams.map((cctv): CamTab => ({ kind: 'live', id: cctv.id, cctv })),
    // 실제 영상이 있으면 시뮬레이션은 비교용으로 하나만 남깁니다
    ...(liveCams.length > 0 ? simCams.slice(0, 1) : simCams).map((cam): CamTab => ({ kind: 'sim', id: cam.id, cam })),
  ];
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === camId));
  const current = tabs[index];
  const useLive = current.kind === 'live';
  const weather = target.weather;
  const grid = weather.grid ?? latLngToKmaGrid(target.lat, target.lng);
  const assessment = assessVisit({ id: target.spotId, category: target.category }, weather, now);
  const suitability = SUITABILITY_STYLES[assessment.level];
  const liveName = (cctv: CctvInfo) => place.cctvName(cctv.id.replace(/^jeju:/, ''), cctv.name);
  const camName = current.kind === 'live' ? liveName(current.cctv) : current.cam.name;
  const title = place.spotName(target.spotId);
  const subtitle = `${place.regionName(target.regionId)} · ${t.category[target.category]}`;

  return (
    <div className="fixed inset-0 z-50 m-0! flex items-end justify-center pt-(--safe-top) sm:items-center sm:p-4 sm:pt-4">
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm motion-safe:animate-fade-in"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl motion-safe:animate-modal-in sm:rounded-3xl"
      >
        <header className="flex items-start gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-500">
            <Cctv aria-hidden className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-rose-500">{t.cctv.eyebrow}</p>
            <h2 id={titleId} className="text-lg font-extrabold leading-snug text-slate-900 [overflow-wrap:anywhere]">
              {title}
            </h2>
            <p className="truncate text-sm text-slate-500">{subtitle}</p>
          </div>
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        <div className="overflow-y-auto px-4 pb-[calc(1.25rem+var(--safe-bottom))] pt-5 sm:px-6 sm:pb-5">
          <div className="grid gap-5 lg:grid-cols-5">
            {/* 화면 */}
            <div className="min-w-0 lg:col-span-3">
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-800">
                {current.kind === 'live' ? (
                  <LiveCctvPlayer key={current.cctv.url} cctv={current.cctv} className="size-full" />
                ) : (
                  <SkyCamScene
                    scene={current.cam.scene}
                    weather={weather}
                    night={night}
                    month={month}
                    className="size-full"
                  />
                )}

                {!useLive && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 3px)',
                    }}
                  />
                )}

                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 font-mono text-[11px] text-white sm:text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5 rounded bg-black/55 px-2 py-1">
                    {useLive ? (
                      <>
                        <span className="size-2 shrink-0 rounded-full bg-red-500 motion-safe:animate-pulse" />
                        <b className="font-bold">LIVE</b>
                      </>
                    ) : (
                      <b className="font-bold text-amber-300">SIM</b>
                    )}
                    <span className="truncate">{camName}</span>
                  </span>
                  <span className="shrink-0 rounded bg-black/55 px-2 py-1 tabular-nums">
                    <LiveClock />
                  </span>
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 font-mono text-[11px] text-white sm:text-xs">
                  <span className="rounded bg-black/55 px-2 py-1">
                    CAM {String(index + 1).padStart(2, '0')}
                    {/* 시나리오(가상) 수치를 실제 영상 위에 겹치면 헷갈리므로 기상청 실측일 때만 표시 */}
                    {(!useLive || source === 'kma') && ` · ${round1(weather.temp)}°C · ${round1(weather.windSpeed)}m/s`}
                  </span>
                  {!useLive && (
                    <span className="rounded bg-amber-400/90 px-2 py-1 font-sans font-bold text-amber-950">
                      {t.cctv.simBadge}
                    </span>
                  )}
                </div>

                {!useLive && its.status === 'loading' && (
                  <div className="absolute inset-0 grid place-items-center bg-slate-900/70 text-sm font-semibold text-white">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle aria-hidden className="size-5 animate-spin" />
                      {t.cctv.loadingIts}
                    </span>
                  </div>
                )}
              </div>

              <div role="group" aria-label={t.cctv.camGroup} className="scrollbar-none mt-3 flex gap-2 overflow-x-auto">
                {tabs.map((tab, camPosition) => {
                  const active = camPosition === index;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCamId(tab.id)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                        active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                      )}
                    >
                      {tab.kind === 'live' ? (
                        <>
                          <span aria-hidden className={cn('mr-1 inline-block size-1.5 rounded-full align-middle', active ? 'bg-red-400' : 'bg-red-500')} />
                          {liveName(tab.cctv)} · {tab.cctv.distanceKm.toFixed(1)}km
                        </>
                      ) : (
                        <>SIM · {tab.cam.name}</>
                      )}
                    </button>
                  );
                })}
              </div>

              <CamSourceNote current={current} its={its} />
            </div>

            {/* 수치 + 교차 검증 */}
            <div className="min-w-0 space-y-4 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">{t.cctv.readingsTitle}</h3>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-bold',
                      source === 'kma' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
                    )}
                  >
                    {source === 'kma' ? t.cctv.readingsLive : t.cctv.readingsSim}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <Reading label={t.cctv.labels.temp} value={`${round1(weather.temp)}°C`} />
                  <Reading label={t.cctv.labels.feels} value={`${round1(weather.feelsLike)}°C`} />
                  <Reading
                    label={t.cctv.labels.wind}
                    value={`${round1(weather.windSpeed)}m/s`}
                    sub={`${windDirLabel(weather.windDir, t)} · VEC ${Math.round(weather.windDir)}°`}
                  />
                  <Reading label={t.cctv.labels.rain} value={`${round1(weather.rain1h)}mm`} />
                  <Reading label={t.cctv.labels.pty} value={precipLabel(weather.precipType, t)} />
                  <Reading label={t.cctv.labels.reh} value={`${Math.round(weather.humidity)}%`} />
                  <Reading
                    label={t.cctv.labels.sky}
                    value={skyLabel(weather.sky, t)}
                    sub={weather.skyEstimated ? t.cctv.skyEstimated : undefined}
                  />
                  <Reading label={t.cctv.labels.pop} value={weather.pop != null ? `${weather.pop}%` : '—'} />
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {t.cctv.observed({ time: formatObservedFull(weather.observedAt), nx: grid.nx, ny: grid.ny })}
                  {weather.approximate && t.cctv.approximate}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <ShieldCheck aria-hidden className="size-4 text-emerald-600" />
                  {t.cctv.crossTitle}
                </h3>
                <ol className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                      1
                    </span>
                    <span>
                      {t.cctv.crossKma}{' '}
                      <b className={cn('font-bold', TONE_STYLES[weather.tone].text)}>{conditionLabel(weather, t)}</b> ·{' '}
                      {precipSummary(weather, t)} · {t.weather.wind(round1(weather.windSpeed))}
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                      2
                    </span>
                    <span>
                      {t.cctv.crossCctv} {useLive ? t.cctv.crossCctvLive : t.cctv.crossCctvSim}
                    </span>
                  </li>
                </ol>
                <div className={cn('mt-3 rounded-xl px-3 py-2 ring-1', suitability.badge)}>
                  <p className="text-sm font-extrabold">
                    {t.cctv.verdict} {SUITABILITY_EMOJI[assessment.level]} {suitabilityText(assessment, t)}
                  </p>
                  <p className="mt-0.5 text-xs opacity-85">{assessText(assessment, t)}</p>
                </div>
                <ul className="mt-3 space-y-1 text-xs text-slate-500">
                  {t.cctv.hints.map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          <details className="mt-5 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <summary className="flex items-center gap-1.5 font-bold text-slate-800">
              <Info aria-hidden className="size-4 text-sky-600" />
              {t.cctv.guideTitle}
            </summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 leading-relaxed">
              <li>{t.cctv.guide1}</li>
              <li>
                {fill(t.cctv.guide2, {
                  env: <code className="rounded bg-white px-1">.env</code>,
                  key: <code className="rounded bg-white px-1">ITS_CCTV_API_KEY</code>,
                })}
              </li>
              <li>{t.cctv.guide3}</li>
            </ol>
            <div className="mt-3 flex flex-wrap gap-2">
              <ExternalButton href="https://bangjae.jeju.go.kr/realtimeinfor/cctv/danger.htm">
                {t.cctv.linkBangjae}
              </ExternalButton>
              <ExternalButton href="https://www.its.go.kr">{t.cctv.linkIts}</ExternalButton>
              <ExternalButton href="https://www.jejuits.go.kr">{t.cctv.linkJejuIts}</ExternalButton>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

function CamSourceNote({ current, its }: { current: CamTab; its: ItsState }) {
  const { t } = useI18n();
  const provider =
    current.kind !== 'live'
      ? ''
      : current.cctv.providerKind === 'its'
        ? t.cctv.providerIts
        : t.cctv.providerJeju(t.cctv.kinds[current.cctv.providerKind === 'jeju-mountain' ? 'mountain' : 'coast']);
  const itsError =
    its.status === 'error' ? (
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
        <Info aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
        {t.cctv.itsError(apiErrorText(its.code, its.message, t))}
      </p>
    ) : null;

  if (current.kind === 'live') {
    return (
      <>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          <b className="font-bold text-slate-700">{t.cctv.liveTag}</b> · {provider} ·{' '}
          {t.cctv.liveDistance(current.cctv.distanceKm.toFixed(1))}
          <br />
          {t.cctv.liveNote}
        </p>
        {itsError}
      </>
    );
  }
  return (
    <>
      <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
        <Info aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
        {t.cctv.simNote}
      </p>
      {itsError}
    </>
  );
}

function Reading({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <dt className="text-[11px] font-semibold leading-tight text-slate-500">{label}</dt>
      <dd className="text-sm font-extrabold tabular-nums text-slate-900">{value}</dd>
      {sub && <dd className="text-[11px] text-slate-500">{sub}</dd>}
    </div>
  );
}

function ExternalButton({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
    >
      {children}
      <ExternalLink aria-hidden className="size-3.5" />
    </a>
  );
}
