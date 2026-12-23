import type { Messages } from '../i18n/messages';
import type { PlaceNames } from '../i18n/context';
import { conditionLabel } from '../i18n/labels';
import { arrivalClock } from './format';
import type { ArrivalWeather, Pick, RecommendReason, Recommendation } from './recommend';
import { STRONG_WIND_MS } from './weatherLogic';

/** 추천(코드) → 화면 언어 문장. 홈 카드와 AI 가이드가 같은 문장을 씁니다 */

export type PickRole = 'overall' | 'best' | 'nearest';
const ROLES: readonly PickRole[] = ['overall', 'best', 'nearest'];

export interface PickGroup {
  roles: PickRole[];
  pick: Pick;
}

/** 같은 권역이 여러 추천에 뽑혔으면 한 줄로 묶습니다 (이유는 겹치지 않게 합침) */
export function groupPicks(rec: Recommendation): PickGroup[] {
  const groups: PickGroup[] = [];
  for (const role of ROLES) {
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

function arrivalCondition(at: ArrivalWeather, t: Messages): string {
  if (at.precipType !== 'none') return t.weather.precip[at.precipType];
  return at.windSpeed >= STRONG_WIND_MS ? t.weather.strongWind : t.weather.sky[at.sky];
}

/** 지금 맑음 10°C */
export const nowText = ({ weather }: Pick, t: Messages) =>
  t.rec.now({ cond: conditionLabel(weather, t), temp: Math.round(weather.temp) });

/** 12:45 도착(추정) · 예보 맑음 11°C · 강수확률 10% (지금 계신 곳이거나 예보가 없으면 null) */
export function arrivalText({ arrival, minutes }: Pick, t: Messages, now: Date): string | null {
  if (!arrival || arrival.from !== 'forecast') return null;
  return t.rec.arrival({
    time: arrivalClock(minutes, now),
    cond: arrivalCondition(arrival, t),
    temp: Math.round(arrival.temp),
    pop: arrival.pop,
  });
}

/** 이동: 차로 약 30분(추정) / 지금 계신 곳 */
export const travelText = ({ minutes }: Pick, t: Messages) => (minutes === 0 ? t.rec.here : t.common.byCar(minutes));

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
