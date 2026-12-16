import type { PrecipType, SkyState } from '../types/weather';
import { REGIONS, SPOT_BY_ID } from '../data/jeju';
import { JEJU_REGION_GRID, fetchHourlyForecast, type HourForecast } from '../services/weatherApi';
import { normalizePlaceText, type PlaceMatch } from '../i18n/placeAliases';
import { pad2, toKst } from './format';
import type { AssistantReply } from './assistant';

/** 날씨 도우미: 내일·모레 질문은 지금 날씨가 아니라 기상청 단기예보로 답합니다 */

export type ForecastDay = 'tomorrow' | 'dayAfter';
export type ForecastPart = 'all' | 'morning' | 'afternoon' | 'evening';
/** later: 글피·주말·요일처럼 예보로 답하지 않는 날 */
export type ForecastWhen = { day: ForecastDay; part: ForecastPart } | { day: 'later' };

const HOURS: Record<ForecastPart, readonly [from: number, to: number]> = {
  all: [6, 21],
  morning: [6, 11],
  afternoon: [12, 17],
  evening: [18, 23],
};

const DAY_AFTER = /모레|后天|後天|明後日|明后日|あさって|day after tomorrow|ngay kia|ngay mot|послезавтра/;
/** ‘내 일정’은 내일이 아님 */
const TOMORROW = /내일(?!정(?!오))|낼|明天|明日|明早|明晚|あした|tomorrow|ngay mai|sang mai|chieu mai|toi mai|завтра/;
const LATER =
  /글피|주말|다음주|담주|[월화수목금토일]요일|周末|週末|下周|下週|来週|大后天|しあさって|[月火水木金土日]曜|weekend|next week|\b(mon|tues|wednes|thurs|fri|satur|sun)day|cuoi tuan|tuan sau|выходн|следующ\S* недел|понедельник|вторник|\bсред[ау]|четверг|пятниц|суббот|воскресень/;
const MORNING = /오전|아침|早上|上午|明早|午前|朝|morning|\bsang\b|утр/;
const AFTERNOON = /오후|한낮|下午|午後|昼|afternoon|\bchieu\b|\bднем/;
const EVENING = /저녁|밤|晚|夜|晩|evening|night|toi mai|buoi toi|вечер|ночь/;

/** 낱말 사이를 띄운 비교용 글 + 붙여 쓴 글 (한·중·일) */
function searchable(text: string): string {
  const words = text.split(/[\s\p{P}\p{S}]+/u).map(normalizePlaceText).filter(Boolean);
  return `${words.join(' ')} | ${words.join('')}`;
}

export function detectForecastWhen(text: string): ForecastWhen | null {
  const s = searchable(text);
  const day = DAY_AFTER.test(s) ? 'dayAfter' : TOMORROW.test(s) ? 'tomorrow' : null;
  if (!day) return LATER.test(s) ? { day: 'later' } : null;
  const part = MORNING.test(s) ? 'morning' : AFTERNOON.test(s) ? 'afternoon' : EVENING.test(s) ? 'evening' : 'all';
  return { day, part };
}

interface Summary {
  sky: SkyState;
  min: number;
  max: number;
  pop: number;
  wind: number;
  /** 비·눈이 예보된 첫 시각과 마지막 시각 */
  wet: { type: PrecipType; from: number; to: number } | null;
}

export function summarize(hours: HourForecast[], date: string, part: ForecastPart): Summary | null {
  const [from, to] = HOURS[part];
  const span = hours.filter((h) => h.date === date && h.hour >= from && h.hour <= to);
  if (span.length === 0) return null;
  const temps = span.map((h) => h.temp!);
  const wet = span.filter((h) => h.precipType !== 'none');
  const skies = span.flatMap((h) => (h.sky ? [h.sky] : []));
  const count = (sky: SkyState) => skies.filter((s) => s === sky).length;
  const sky = (['overcast', 'partlyCloudy', 'clear'] as const).reduce((best, next) => (count(next) > count(best) ? next : best));
  return {
    sky,
    min: Math.round(Math.min(...temps)),
    max: Math.round(Math.max(...temps)),
    pop: Math.max(...span.map((h) => h.pop)),
    wind: Math.max(...span.map((h) => h.windSpeed)),
    wet: wet.length > 0 ? { type: wet[0].precipType, from: wet[0].hour, to: wet[wet.length - 1].hour } : null,
  };
}

function dateKey(now: Date, day: ForecastDay): string {
  const k = toKst(new Date(now.getTime() + (day === 'tomorrow' ? 1 : 2) * 86_400_000));
  return `${k.getUTCFullYear()}${pad2(k.getUTCMonth() + 1)}${pad2(k.getUTCDate())}`;
}

const failed: AssistantReply = { render: (t) => t.chat.answers.forecast.failed, actions: [] };

export async function answerForecast(when: ForecastWhen, match: PlaceMatch | null, now: Date): Promise<AssistantReply> {
  if (when.day === 'later') return { render: (t) => t.chat.answers.forecast.later, actions: [] };
  const { day, part } = when;
  const date = dateKey(now, day);

  try {
    if (match) {
      const { regionId, spotId } = match;
      const [lat, lng] = spotId ? SPOT_BY_ID[spotId].position : [JEJU_REGION_GRID[regionId].lat, JEJU_REGION_GRID[regionId].lng];
      const s = summarize(await fetchHourlyForecast(lat, lng), date, part);
      if (!s) return failed;
      return {
        render: (t, place) => {
          const a = t.chat.answers.forecast;
          const line = a.line({
            when: a.when[day][part],
            name: spotId ? place.spotName(spotId) : place.regionName(regionId),
            sky: t.weather.sky[s.sky],
            min: s.min,
            max: s.max,
            pop: s.pop,
            wind: s.wind,
          });
          const rain = s.wet ? a.wet({ kind: t.weather.precip[s.wet.type], from: s.wet.from, to: s.wet.to }) : s.pop >= 60 ? a.maybe : a.dry;
          return `${line} ${rain}`;
        },
        actions: [{ kind: 'spots', regionId }],
      };
    }

    const list = await Promise.all(
      REGIONS.map(async ({ id }) => {
        const { lat, lng } = JEJU_REGION_GRID[id];
        return { id, s: summarize(await fetchHourlyForecast(lat, lng), date, part) };
      }),
    );
    const known = list.flatMap(({ id, s }) => (s ? [{ id, s }] : []));
    if (known.length === 0) return failed;
    return {
      render: (t, place) => {
        const a = t.chat.answers.forecast;
        return a.island(
          a.when[day][part],
          known
            .map(({ id, s }) => {
              const sky = s.wet ? `${t.weather.sky[s.sky]}·${t.weather.precip[s.wet.type]}` : t.weather.sky[s.sky];
              return `${place.regionName(id)} ${sky} ${s.min}~${s.max}°C ☔${s.pop}%`;
            })
            .join(' / '),
        );
      },
      actions: [],
    };
  } catch {
    return failed;
  }
}
