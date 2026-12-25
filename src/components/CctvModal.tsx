import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Cctv, ExternalLink, Eye, Info, Maximize, Minimize, X } from 'lucide-react';
import type { DerivedWeather, RegionId, SpotCategory } from '../types/weather';
import {
  apiErrorCode,
  describeApiError,
  fetchNearbyCCTV,
  haversineKm,
  findNearbyJejuCctvs,
  type CctvInfo,
} from '../services/weatherApi';
import { JEJU_CCTVS, isLinkOnlyCctv, jejuCctvPage } from '../data/jejuCctv';
import { PlaceName } from './PlaceName';
import { useApiStatus } from '../services/apiStatus';
import { assessVisit } from '../lib/nightLogic';
import { useCameraWeather } from '../hooks/useCameraWeather';
import { useNow } from '../hooks/useNow';
import { SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { formatObservedFull, round1 } from '../lib/format';
import { cn } from '../lib/cn';
import { useI18n } from '../i18n/context';
import { apiErrorText, assessText, conditionLabel, precipLabel, precipSummary, skyLabel, suitabilityText, windDirLabel } from '../i18n/labels';
import { fill } from '../i18n/rich';
import { CctvWeatherBar } from './CctvWeatherBar';
import { LiveClock } from './LiveClock';
import { LiveCctvPlayer, type PlayerState } from './LiveCctvPlayer';

export interface CctvTarget {
  /** 모달을 다시 마운트할 때 쓰는 고유 키 */
  key: string;
  spotId: string;
  regionId: RegionId;
  category: SpotCategory;
  lat: number;
  lng: number;
  /** 날씨를 받지 못했으면 null (영상만 보여 줌) */
  weather: DerivedWeather | null;
  /** 처음 보여 줄 카메라 (CCTV 탭에서 고른 카메라, 예: 'jeju:tapdong') */
  preferCctvId?: string;
}

const STATE_DOT: Record<PlayerState, string> = {
  connecting: 'bg-[#fbbf24] motion-safe:animate-pulse',
  live: 'bg-red-500 motion-safe:animate-pulse',
  paused: 'bg-[#94a3b8]',
  off: 'bg-[#94a3b8]',
};

interface CctvModalProps {
  target: CctvTarget;
  onClose: () => void;
}

type ItsState =
  | { status: 'off' }
  | { status: 'loading' }
  | { status: 'ready'; list: CctvInfo[] }
  | { status: 'error'; code: string | undefined; message: string };

/** 재생 버튼이 떠 있는 시간. 이 동안 날씨 띠를 위로 올려 버튼을 가리지 않습니다 */
const CONTROLS_MS = 3_500;

const FOCUSABLE = 'a[href], button:not([disabled]), summary, select, input, video[controls], [tabindex]:not([tabindex="-1"])';

/** 관광지 주변 CCTV 화면 + 기상청 수치를 나란히 놓고 하늘 상태를 직접 비교하는 모달 */
export function CctvModal({ target, onClose }: CctvModalProps) {
  const { t, place } = useI18n();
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
        // 전체 화면에서는 전체 화면만 닫습니다
        if (document.fullscreenElement) return;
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

  // 실제 영상: 앱 재생을 허락받은 제주 CCTV + ITS 도로 CCTV(키가 있을 때)를 가까운 순으로. 하나도 없을 수 있습니다
  const itsCams = its.status === 'ready' ? its.list : [];
  // 30km 안에 없으면(드묾) 가장 가까운 곳들로
  const within = findNearbyJejuCctvs(target.lat, target.lng);
  const nearby = within.length > 0 ? within : findNearbyJejuCctvs(target.lat, target.lng, { radiusKm: 200 });
  // CCTV 탭에서 고른 카메라가 가까운 3곳 밖이면 맨 앞에 붙입니다
  const preferred =
    target.preferCctvId && !nearby.some((cctv) => cctv.id === target.preferCctvId)
      ? findNearbyJejuCctvs(target.lat, target.lng, { radiusKm: 200, limit: 50 }).filter((cctv) => cctv.id === target.preferCctvId)
      : [];
  const liveCams = [...preferred, ...[...nearby, ...itsCams].sort((a, b) => a.distanceKm - b.distanceKm)].slice(0, 6);
  // 앱에서 재생할 수 없는 가까운 카메라는 공식 페이지로 연결
  const linked = JEJU_CCTVS.filter(isLinkOnlyCctv)
    .map((cam) => ({ cam, km: haversineKm(target.lat, target.lng, cam.position[0], cam.position[1]) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, liveCams.length > 0 ? 2 : 4);
  const index = Math.max(0, liveCams.findIndex((cctv) => cctv.id === camId));
  const current: CctvInfo | undefined = liveCams[index];
  const weather = target.weather;

  // 영상과 견줄 수치는 카메라가 있는 곳의 날씨. 받지 못했을 때만 관광지 날씨로 대신하고 기준을 밝힙니다
  const cameraWeather = useCameraWeather(current?.lat ?? target.lat, current?.lng ?? target.lng, now);
  const loading = cameraWeather.status === 'loading';
  const shown = cameraWeather.weather ?? (loading ? null : weather);

  // 전체 화면: 영상만이 아니라 날씨 띠까지 함께
  const frameRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const onChange = () => setFull(!!frameRef.current && document.fullscreenElement === frameRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else frameRef.current?.requestFullscreen().catch(() => undefined);
  };

  const [controlsShown, setControlsShown] = useState(false);
  const controlsTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(controlsTimer.current), []);
  const showControls = () => {
    setControlsShown(true);
    window.clearTimeout(controlsTimer.current);
    controlsTimer.current = window.setTimeout(() => setControlsShown(false), CONTROLS_MS);
  };

  const assessment = weather && assessVisit({ id: target.spotId, category: target.category }, weather, now);
  const liveName = (cctv: CctvInfo) => place.cctvName(cctv.id.replace(/^jeju:/, ''), cctv.name);
  // 카메라를 바꾸면 새 영상이 알려 줄 때까지 ‘연결 중’
  const currentUrl = current?.url ?? '';
  const [reported, setReported] = useState<{ url: string; state: PlayerState } | null>(null);
  const reportState = useCallback((state: PlayerState) => setReported({ url: currentUrl, state }), [currentUrl]);
  const playerState = reported?.url === currentUrl ? reported.state : 'connecting';
  // CCTV 탭에서 카메라를 골라 열었으면 카메라 이름이 제목이고, 판정의 기준 관광지는 판정 칸에 밝힙니다
  const camRegion = JEJU_CCTVS.find((cctv) => `jeju:${cctv.id}` === current?.id)?.regionId ?? target.regionId;
  const spotName = place.spotName(target.spotId);
  const camName = current ? liveName(current) : spotName;
  const weatherBar = (className: string) => (
    <CctvWeatherBar weather={shown} loading={loading} basis={cameraWeather.weather ? camName : spotName} now={now} large={full} className={className} />
  );
  const byCamera = current && target.preferCctvId ? current : null;
  const title = byCamera ? place.plain.cctv(byCamera.id.replace(/^jeju:/, ''), byCamera.name) : place.spot(target.spotId).name;
  const titleKorean = byCamera ? place.korean.cctv(byCamera.id.replace(/^jeju:/, ''), byCamera.name) : place.korean.spot(target.spotId);
  const subtitle = byCamera
    ? place.regionName(camRegion)
    : `${place.regionName(target.regionId)} · ${t.category[target.category]}`;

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
              <PlaceName name={title} korean={titleKorean} className="text-sm" />
            </h2>
            <p className="text-sm leading-snug text-slate-500">{subtitle}</p>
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
              {current ? (
              <>
              <div
                ref={frameRef}
                onPointerMove={showControls}
                onPointerDown={showControls}
                onFocus={showControls}
                className={cn(
                  'relative overflow-hidden bg-slate-900',
                  full ? 'size-full [&_video]:object-contain' : 'aspect-video rounded-2xl ring-1 ring-slate-800',
                )}
              >
                <LiveCctvPlayer key={current.url} cctv={current} onStateChange={reportState} className="size-full" />

                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 font-mono text-2xs text-white sm:text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5 rounded bg-black/55 px-2 py-1">
                    <span className={cn('size-2 shrink-0 rounded-full', STATE_DOT[playerState])} />
                    <b className="shrink-0 font-bold" role="status">
                      {t.cctv.state[playerState]}
                    </b>
                    <span className="truncate">{camName}</span>
                  </span>
                  <span className="flex shrink-0 items-start gap-1.5">
                    <span className="rounded bg-black/55 px-2 py-1 tabular-nums">
                      {t.cctv.nowClock} <LiveClock timeOnly />
                    </span>
                    {document.fullscreenEnabled && (
                      <button
                        type="button"
                        onClick={toggleFull}
                        aria-label={full ? t.cctv.exitFullScreen : t.cctv.fullScreen}
                        className="pointer-events-auto relative grid size-8 place-items-center rounded bg-black/55 transition after:absolute after:-inset-1.5 hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-sky-400"
                      >
                        {full ? <Minimize aria-hidden className="size-4" /> : <Maximize aria-hidden className="size-4" />}
                      </button>
                    )}
                  </span>
                </div>
                {playerState !== 'off' &&
                  weatherBar(
                    cn(
                      'pointer-events-none absolute inset-x-2 bottom-2 mx-auto bg-[#0b1220]/65 backdrop-blur-sm max-w-2xl transition-transform duration-200 motion-reduce:transition-none',
                      playerState !== 'connecting' && (controlsShown || playerState === 'paused') && '-translate-y-16',
                    ),
                  )}
              </div>
              {/* 영상이 안 나올 때는 ‘다시 시도’ 버튼을 가리지 않게 영상 아래에 */}
              {playerState === 'off' && weatherBar('mt-2 bg-[#0b1220]')}

              <div role="group" aria-label={t.cctv.camGroup} className="scrollbar-none mt-3 flex gap-2 overflow-x-auto">
                {liveCams.map((cctv, camPosition) => {
                  const active = camPosition === index;
                  return (
                    <button
                      key={cctv.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCamId(cctv.id)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                        active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                      )}
                    >
                      {liveName(cctv)} · {cctv.distanceKm.toFixed(1)}km
                    </button>
                  );
                })}
              </div>

              <CamSourceNote current={current} />
              </>
              ) : (
                <p role="status" className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold leading-relaxed text-slate-600 ring-1 ring-slate-200">
                  {its.status === 'loading' ? t.cctv.loadingIts : t.cctv.noLive}
                </p>
              )}
              <ItsErrorNote its={its} />

              {linked.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-bold text-slate-700">{t.cctv.official}</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {linked.map(({ cam, km }) => (
                      <ExternalButton key={cam.id} href={jejuCctvPage(cam)}>
                        {`${place.cctvName(cam.id, cam.name)} · ${km.toFixed(1)}km`}
                      </ExternalButton>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 수치 + 직접 비교 */}
            {!shown ? (
              <p className="self-start rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 lg:col-span-2">
                {loading ? t.status.loadingTitle : `${t.data.none} · ${t.status.unavailableTitle}`}
              </p>
            ) : (
            <div className="min-w-0 space-y-4 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">{t.cctv.readingsTitle}</h3>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-2xs font-bold text-emerald-700">
                    {t.cctv.readingsLive}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-600">{t.cctv.weatherFor(cameraWeather.weather ? camName : spotName)}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <Reading label={t.cctv.labels.temp} value={`${round1(shown.temp)}°C`} />
                  <Reading label={t.cctv.labels.feels} value={`${round1(shown.feelsLike)}°C`} />
                  <Reading
                    label={t.cctv.labels.wind}
                    value={`${round1(shown.windSpeed)}m/s`}
                    sub={`${windDirLabel(shown.windDir, t)}`}
                  />
                  <Reading label={t.cctv.labels.rain} value={`${round1(shown.rain1h)}mm`} />
                  <Reading label={t.cctv.labels.pty} value={precipLabel(shown.precipType, t)} />
                  <Reading label={t.cctv.labels.reh} value={`${Math.round(shown.humidity)}%`} />
                  <Reading
                    label={t.cctv.labels.sky}
                    value={skyLabel(shown.sky, t)}
                    sub={shown.skyEstimated ? t.cctv.skyEstimated : undefined}
                  />
                  <Reading label={t.cctv.labels.pop} value={shown.pop != null ? `${shown.pop}%` : '—'} />
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {t.cctv.observed({ time: formatObservedFull(shown.observedAt) })}
                  {shown.approximate && t.cctv.approximate}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <Eye aria-hidden className="size-4 text-sky-600" />
                  {t.cctv.crossTitle}
                </h3>
                <ol className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-2xs font-bold text-white">
                      1
                    </span>
                    <span>
                      {t.cctv.crossKma}{' '}
                      <b className={cn('font-bold', TONE_STYLES[shown.tone].text)}>{conditionLabel(shown, t)}</b> ·{' '}
                      {precipSummary(shown, t)} · {t.weather.wind(round1(shown.windSpeed))}
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-2xs font-bold text-white">
                      2
                    </span>
                    <span>
                      {t.cctv.crossCctv} {t.cctv.crossCctvLive}
                    </span>
                  </li>
                </ol>
                {assessment && (
                  <div className={cn('mt-3 rounded-xl px-3 py-2 ring-1', SUITABILITY_STYLES[assessment.level].badge)}>
                    <p className="text-xs font-semibold">{t.cctv.weatherFor(spotName)}</p>
                    <p className="text-sm font-extrabold">
                      {t.cctv.verdict} {SUITABILITY_EMOJI[assessment.level]} {suitabilityText(assessment, t)}
                    </p>
                    <p className="mt-0.5 text-xs opacity-85">{assessText(assessment, t)}</p>
                  </div>
                )}
                <ul className="mt-3 space-y-1 text-xs text-slate-500">
                  {t.cctv.hints.map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ul>
              </section>
            </div>
            )}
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
              <ExternalButton href="https://www.jeju.go.kr/tool/hallacctv/">{t.cctv.linkHalla}</ExternalButton>
              <ExternalButton href="https://www.its.go.kr">{t.cctv.linkIts}</ExternalButton>
              <ExternalButton href="https://www.jejuits.go.kr">{t.cctv.linkJejuIts}</ExternalButton>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

function CamSourceNote({ current }: { current: CctvInfo }) {
  const { t } = useI18n();
  const provider =
    current.providerKind === 'its'
      ? t.cctv.providerIts
      : current.providerKind === 'halla'
        ? t.cctv.providerHalla
        : t.cctv.providerJeju(t.cctv.kinds[current.providerKind === 'jeju-mountain' ? 'mountain' : 'coast']);
  return (
    <p className="mt-2 text-xs leading-relaxed text-slate-500">
        <b className="font-bold text-slate-700">{t.cctv.liveTag}</b> · {provider} · {t.cctv.liveDistance(current.distanceKm.toFixed(1))}
        <br />
        {t.cctv.liveNote} {t.cctv.timeNote}
    </p>
  );
}

function ItsErrorNote({ its }: { its: ItsState }) {
  const { t } = useI18n();
  if (its.status !== 'error') return null;
  return (
    <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
      <Info aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
      {t.cctv.itsError(apiErrorText(its.code, its.message, t))}
    </p>
  );
}

function Reading({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <dt className="text-2xs font-semibold leading-tight text-slate-500">{label}</dt>
      <dd className="text-sm font-extrabold tabular-nums text-slate-900">{value}</dd>
      {sub && <dd className="text-2xs text-slate-500">{sub}</dd>}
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
