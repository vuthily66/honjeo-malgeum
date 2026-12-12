import { useEffect, useId, useRef, useState } from 'react';
import { Cctv, ExternalLink, Info, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import type { DataSource, DerivedWeather, RegionId, SpotCategory } from '../types/weather';
import { REGION_BY_ID } from '../data/jeju';
import {
  HAS_ITS_KEY,
  describeApiError,
  fetchNearbyCCTV,
  findNearbyJejuCctvs,
  latLngToKmaGrid,
  type CctvInfo,
} from '../services/weatherApi';
import { assessSpot, conditionLabel, precipLabel, precipSummary, skyLabel } from '../lib/weatherLogic';
import { SUITABILITY_EMOJI, SUITABILITY_STYLES, TONE_STYLES } from '../lib/styles';
import { formatObservedFull, round1, windDirLabel } from '../lib/format';
import { cn } from '../lib/cn';
import { LiveClock } from './LiveClock';
import { LiveCctvPlayer } from './LiveCctvPlayer';
import { SkyCamScene, type SceneKind } from './SkyCamScene';

export interface CctvTarget {
  /** 모달을 다시 마운트할 때 쓰는 고유 키 */
  key: string;
  title: string;
  subtitle: string;
  regionId: RegionId;
  category: SpotCategory;
  lat: number;
  lng: number;
  weather: DerivedWeather;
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
  | { status: 'error'; message: string };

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

function simulatedCams(target: CctvTarget): SimCam[] {
  const primary = PRIMARY_SCENE[target.category];
  const region = REGION_BY_ID[target.regionId];
  let third: SceneKind;
  if (target.regionId === 'hallasan') third = primary === 'oreum' ? 'forest' : 'oreum';
  else third = primary === 'coast' ? 'town' : 'coast';
  const thirdName: Record<SceneKind, string> = {
    coast: `${region.name} 해안`,
    town: `${region.name} 시가지`,
    oreum: '산간 능선',
    forest: '숲길 입구',
    road: `${region.name} 도로`,
  };
  return [
    { id: 'cam1', name: `${target.title} 방면`, scene: primary },
    { id: 'cam2', name: `${region.name} 진입 도로`, scene: 'road' },
    { id: 'cam3', name: thirdName[third], scene: third },
  ];
}

const FOCUSABLE = 'a[href], button:not([disabled]), summary, select, input, video[controls], [tabindex]:not([tabindex="-1"])';

/** 관광지 주변 CCTV 화면 + 기상청 수치를 나란히 놓고 하늘 상태를 교차 확인하는 모달 */
export function CctvModal({ target, source, month, night, onClose }: CctvModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const [its, setIts] = useState<ItsState>(HAS_ITS_KEY ? { status: 'loading' } : { status: 'off' });
  const [camIndex, setCamIndex] = useState(0);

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

  // ITS 키가 있으면 주변 5km 도로 CCTV를 찾습니다
  useEffect(() => {
    if (!HAS_ITS_KEY) return;
    let cancelled = false;
    fetchNearbyCCTV(target.lat, target.lng, { radiusKm: 5, limit: 6 })
      .then((list) => {
        if (!cancelled) setIts({ status: 'ready', list });
      })
      .catch((error: unknown) => {
        if (!cancelled) setIts({ status: 'error', message: describeApiError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [target.lat, target.lng]);

  // 실제 영상: 재난안전대책본부 CCTV(키 불필요) + ITS 도로 CCTV(키가 있을 때)를 가까운 순으로
  const itsCams = its.status === 'ready' ? its.list : [];
  const liveCams = [...findNearbyJejuCctvs(target.lat, target.lng), ...itsCams]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 6);
  const simCams = simulatedCams(target);
  const tabs: CamTab[] = [
    ...liveCams.map((cctv): CamTab => ({ kind: 'live', id: cctv.id, cctv })),
    // 실제 영상이 있으면 시뮬레이션은 비교용으로 하나만 남깁니다
    ...(liveCams.length > 0 ? simCams.slice(0, 1) : simCams).map((cam): CamTab => ({ kind: 'sim', id: cam.id, cam })),
  ];
  const index = Math.min(camIndex, tabs.length - 1);
  const current = tabs[index];
  const useLive = current.kind === 'live';
  const weather = target.weather;
  const grid = weather.grid ?? latLngToKmaGrid(target.lat, target.lng);
  const assessment = assessSpot(weather, target.category);
  const suitability = SUITABILITY_STYLES[assessment.level];
  const camName = current.kind === 'live' ? current.cctv.name : current.cam.name;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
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
            <p className="text-xs font-bold text-rose-500">실시간 CCTV 하늘 검증</p>
            <h2 id={titleId} className="truncate text-lg font-extrabold text-slate-900">
              {target.title}
            </h2>
            <p className="truncate text-sm text-slate-500">{target.subtitle}</p>
          </div>
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label="닫기"
            className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        <div className="overflow-y-auto px-4 py-5 sm:px-6">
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
                      시뮬레이션 화면 · 실제 영상 아님
                    </span>
                  )}
                </div>

                {!useLive && its.status === 'loading' && (
                  <div className="absolute inset-0 grid place-items-center bg-slate-900/70 text-sm font-semibold text-white">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle aria-hidden className="size-5 animate-spin" />
                      주변 도로 CCTV를 찾는 중…
                    </span>
                  </div>
                )}
              </div>

              <div role="group" aria-label="카메라 선택" className="scrollbar-none mt-3 flex gap-2 overflow-x-auto">
                {tabs.map((tab, camPosition) => {
                  const active = camPosition === index;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCamIndex(camPosition)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500',
                        active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                      )}
                    >
                      {tab.kind === 'live' ? (
                        <>
                          <span aria-hidden className={cn('mr-1 inline-block size-1.5 rounded-full align-middle', active ? 'bg-red-400' : 'bg-red-500')} />
                          {tab.cctv.name} · {tab.cctv.distanceKm.toFixed(1)}km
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
                  <h3 className="text-sm font-extrabold text-slate-900">기상청 수치</h3>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-bold',
                      source === 'kma' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
                    )}
                  >
                    {source === 'kma' ? '초단기실황' : '시뮬레이션'}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <Reading label="기온 T1H" value={`${round1(weather.temp)}°C`} />
                  <Reading label="체감온도" value={`${round1(weather.feelsLike)}°C`} />
                  <Reading
                    label="풍속 WSD"
                    value={`${round1(weather.windSpeed)}m/s`}
                    sub={`${windDirLabel(weather.windDir)} · VEC ${Math.round(weather.windDir)}°`}
                  />
                  <Reading label="1시간 강수 RN1" value={`${round1(weather.rain1h)}mm`} />
                  <Reading label="강수형태 PTY" value={precipLabel(weather.precipType)} />
                  <Reading label="습도 REH" value={`${Math.round(weather.humidity)}%`} />
                  <Reading
                    label="하늘상태 SKY"
                    value={skyLabel(weather.sky)}
                    sub={weather.skyEstimated ? '습도·강수로 추정' : undefined}
                  />
                  <Reading label="강수확률 POP" value={weather.pop != null ? `${weather.pop}%` : '—'} />
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  관측 기준 {formatObservedFull(weather.observedAt)} · 격자 nx {grid.nx}, ny {grid.ny}
                  {weather.approximate && ' · 권역 대표 관측값'}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <ShieldCheck aria-hidden className="size-4 text-emerald-600" />
                  교차 검증
                </h3>
                <ol className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                      1
                    </span>
                    <span>
                      기상청 수치:{' '}
                      <b className={cn('font-bold', TONE_STYLES[weather.tone].text)}>{conditionLabel(weather)}</b> ·{' '}
                      {precipSummary(weather)} · 바람 {round1(weather.windSpeed)}m/s
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                      2
                    </span>
                    <span>
                      CCTV 화면:{' '}
                      {useLive
                        ? '실제 CCTV 영상에서 하늘·노면·파도를 직접 확인하세요'
                        : '수치를 바탕으로 그린 시뮬레이션 화면이에요'}
                    </span>
                  </li>
                </ol>
                <div className={cn('mt-3 rounded-xl px-3 py-2 ring-1', suitability.badge)}>
                  <p className="text-sm font-extrabold">
                    판정: {SUITABILITY_EMOJI[assessment.level]} {suitability.label}
                  </p>
                  <p className="mt-0.5 text-xs opacity-85">{assessment.reason}</p>
                </div>
                <ul className="mt-3 space-y-1 text-xs text-slate-500">
                  <li>☀️ 하늘이 밝고 그림자가 또렷하면 → 맑음</li>
                  <li>🌧️ 노면이 번들거리고 빗줄기·와이퍼가 보이면 → 비</li>
                  <li>💨 깃발·나뭇가지·파도가 크게 흔들리면 → 강풍</li>
                </ul>
              </section>
            </div>
          </div>

          <details className="mt-5 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <summary className="flex items-center gap-1.5 font-bold text-slate-800">
              <Info aria-hidden className="size-4 text-sky-600" />
              실제 CCTV 영상 출처 · 더 많은 CCTV 보는 법
            </summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 leading-relaxed">
              <li>
                기본 영상은 제주특별자치도 재난안전대책본부가 공개하는 실시간 CCTV(해안 재해위험지구 12곳 · 산간
                적설감시 7곳) 중 관광지에서 가까운 카메라예요. 인증키 없이 바로 재생돼요.
              </li>
              <li>
                국가교통정보센터(ITS) CCTV 인증키를 <code className="rounded bg-white px-1">.env</code>의{' '}
                <code className="rounded bg-white px-1">VITE_ITS_CCTV_API_KEY</code>에 넣으면 반경 5km 안의 도로
                CCTV도 함께 나와요.
              </li>
              <li>제주 시내·해안도로 교통 CCTV는 제주특별자치도 교통정보센터 누리집에서 더 볼 수 있어요.</li>
            </ol>
            <div className="mt-3 flex flex-wrap gap-2">
              <ExternalButton href="https://bangjae.jeju.go.kr/realtimeinfor/cctv/danger.htm">
                제주 재난안전대책본부 CCTV
              </ExternalButton>
              <ExternalButton href="https://www.its.go.kr">국가교통정보센터</ExternalButton>
              <ExternalButton href="https://www.jejuits.go.kr">제주 교통정보센터</ExternalButton>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

function CamSourceNote({ current, its }: { current: CamTab; its: ItsState }) {
  const itsError =
    its.status === 'error' ? (
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
        <Info aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
        ITS 도로 CCTV는 불러오지 못했어요 ({its.message})
      </p>
    ) : null;

  if (current.kind === 'live') {
    return (
      <>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          <b className="font-bold text-slate-700">실제 영상</b> · {current.cctv.provider} · 관광지에서 약{' '}
          {current.cctv.distanceKm.toFixed(1)}km
          <br />
          감시용 카메라라 관광지 바로 앞 모습은 아닐 수 있어요. 주변 하늘과 바다·노면 상태를 확인하는 용도로 봐 주세요.
        </p>
        {itsError}
      </>
    );
  }
  return (
    <>
      <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
        <Info aria-hidden className="mt-px size-3.5 shrink-0 text-amber-500" />
        기상청 수치로 그린 시뮬레이션 화면이에요. 앞쪽의 빨간 점 탭을 누르면 실제 CCTV 영상을 볼 수 있어요.
      </p>
      {itsError}
    </>
  );
}

function Reading({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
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
