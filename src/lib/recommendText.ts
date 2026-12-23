import type { Messages } from '../i18n/messages';
import type { PlaceNames } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { arrivalClock } from './format';
import { NIGHT_SPOTS } from '../data/nightSpots';
import type { Alternative, SpotOutlook } from './spotForecast';
import type { ArrivalWeather, Pick, RecommendReason, Recommendation } from './recommend';
import { STRONG_WIND_MS } from './weatherLogic';

/** 추천(코드) → 화면 언어 문장. 홈 카드와 AI 가이드가 같은 문장을 씁니다 */

export type PickRole = 'overall' | 'best' | 'nearest';
export const PICK_ROLES: readonly PickRole[] = ['overall', 'best', 'nearest'];

export interface PickGroup {
  roles: PickRole[];
  pick: Pick;
}

/** 같은 권역이 여러 추천에 뽑혔으면 한 줄로 묶습니다 (이유는 겹치지 않게 합침) */
export function groupPicks(rec: Recommendation): PickGroup[] {
  const groups: PickGroup[] = [];
  for (const role of PICK_ROLES) {
    const pick = rec[role];
    if (!pick) continue;
    const same = groups.find((group) => group.pick.regionId === pick.regionId);
    if (!same) {
      groups.push({ roles: [role], pick });
      continue;
    }
    same.roles.push(role);
    const known = new Set(same.pick.reasons.map((reason) => reason.code));
    // 종합 추천의 바람은 도착할 때 값이라, 지금 바람 이유를 또 붙이지 않습니다
    const windKnown = known.has('calm') || known.has('breezy');
    const extra = pick.reasons.filter(({ code }) => !known.has(code) && !(windKnown && (code === 'calm' || code === 'breezy')));
    same.pick = { ...same.pick, reasons: [...same.pick.reasons, ...extra] };
  }
  return groups;
}

export function reasonText(reason: RecommendReason, t: Messages): string {
  const r = t.rec.reasons;
  switch (reason.code) {
    case 'calm':
    case 'breezy':
      return r[reason.code](Math.round(reason.wind * 10) / 10);
    case 'rainLater':
      return r.rainLater({ hour: reason.hour, kind: t.weather.precip[reason.precipType] });
    case 'popLater':
      return r.popLater(reason.pop);
    default:
      return r[reason.code];
  }
}

/** 홈 카드의 짧은 뱃지 (문장은 reasonText) */
export function tagText(reason: RecommendReason, t: Messages): string {
  const tags = t.rec.tags;
  if (reason.code === 'rainLater') return tags.rainLater({ hour: reason.hour, kind: t.weather.precip[reason.precipType] });
  if (reason.code === 'popLater') return tags.popLater(reason.pop);
  return tags[reason.code];
}

function arrivalCondition(at: ArrivalWeather, t: Messages): string {
  if (at.precipType !== 'none') return t.weather.precip[at.precipType];
  return at.windSpeed >= STRONG_WIND_MS ? t.weather.strongWind : t.weather.sky[at.sky];
}

type ArrivalPart = { arrival: ArrivalWeather | null; minutes: number };

/** 지금 맑음 10°C */
export const nowText = ({ weather }: Pick, t: Messages) =>
  t.rec.now({ cond: conditionLabel(weather, t), temp: Math.round(weather.temp) });

/** 12:45 도착(추정) · 예보 맑음 11°C · 강수확률 10% (지금 계신 곳이거나 예보가 없으면 null) */
export function arrivalText({ arrival, minutes }: ArrivalPart, t: Messages, now: Date): string | null {
  if (!arrival || arrival.from !== 'forecast') return null;
  return t.rec.arrival({
    time: arrivalClock(minutes, now),
    cond: arrivalCondition(arrival, t),
    temp: Math.round(arrival.temp),
    pop: arrival.pop,
  });
}

/** 이동: 차로 약 30분(추정) / 지금 계신 곳 */
export const travelText = ({ minutes }: { minutes: number }, t: Messages) => (minutes === 0 ? t.rec.here : t.common.byCar(minutes));

/** 대신 갈 곳의 이름 (낮·밤 관광지 공용) */
export const alternativeName = ({ kind, id }: Alternative, place: PlaceNames) =>
  kind === 'day' ? place.spotName(id) : (NIGHT_SPOTS.find((spot) => spot.id === id)?.name[place.lang] ?? id);

/** 대신 가도 되는 이유 한 줄: 실내라서 / 도착할 때 예보 / (같은 권역이면) 지금 날씨 */
export function alternativeReason(alternative: Alternative, t: Messages, now: Date): string {
  const { arrival, indoor, minutes, rainLater } = alternative;
  const why = indoor
    ? t.arrive.indoor
    : (arrivalText(alternative, t, now) ?? t.rec.now({ cond: arrivalCondition(arrival, t), temp: Math.round(arrival.temp) }));
  const later = !indoor && rainLater && reasonText({ code: 'rainLater', ...rainLater }, t);
  return [travelText({ minutes }, t), why, later].filter(Boolean).join(' · ');
}

/** 도착할 때 나쁘다는 알림 (지금 계신 권역이면 지금 날씨 이야기) */
export const badText = ({ minutes }: { minutes: number }, t: Messages) => (minutes === 0 ? t.arrive.badNow : t.rec.reasons.badAtArrival);

/** 도착할 때 날씨 한 줄. 지금 계신 권역이면 null, 예보가 없으면 ‘예보 없음’ */
export function outlookText(outlook: SpotOutlook | ArrivalPart, t: Messages, now: Date): string | null {
  if (outlook.minutes === 0) return null;
  return arrivalText(outlook, t, now) ?? t.arrive.none;
}

/** AI 가이드의 추천 답변 (한 줄에 한 권역) */
export function recommendationText(rec: Recommendation, t: Messages, place: PlaceNames, now: Date): string {
  const lines: string[] = [];
  if (rec.allRainy) return t.hero.allRainy;
  if (rec.noneClear) lines.push(t.rec.noneClear);
  if (rec.kind === 'none') lines.push(t.rec.noneVisitable);
  for (const { roles, pick } of groupPicks(rec)) {
    const facts = [travelText(pick, t), nowText(pick, t), arrivalText(pick, t, now)].filter(Boolean).join(' · ');
    lines.push(
      `▪ ${roles.map((role) => t.rec[role]).join(' · ')}: ${place.regionName(pick.regionId)}\n${facts}\n→ ${pick.reasons
        .map((reason) => reasonText(reason, t))
        .join(', ')}`,
    );
  }
  return lines.join('\n');
}
