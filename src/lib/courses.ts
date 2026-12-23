import type { DerivedWeather, RegionId } from '../types/weather';
import { SPOT_BY_ID, type LatLng, type Spot } from '../data/jeju';
import { spotInfo } from '../data/spotInfo';
import { kstMonth } from './format';
import { assessVisit, dayOpenState } from './nightLogic';
import { assessSpot, isNightAt } from './weatherLogic';

/**
 * 권역별 날씨 맞춤 코스. 관광지 카드와 같은 방문 적합도(assessVisit)를 그대로 쓰고,
 * 지금 가면 안 되는 곳(비·강풍)이나 문 닫은 곳은 코스에서 뺍니다. 홈의 추천 점수와는 관계없습니다.
 */
export type CourseKind = 'drive' | 'run' | 'oreum' | 'camellia' | 'forest' | 'indoor';
/** 코스를 고른 이유가 된 날씨 */
export type CourseMood = 'clear' | 'cloudy' | 'windy' | 'rain' | 'dark' | 'unknown';

interface Course {
  kind: CourseKind;
  regions: readonly RegionId[];
  stops: readonly string[];
}

const COURSES: readonly Course[] = [
  { kind: 'drive', regions: ['pyoseon-namwon'], stops: ['soesokkak', 'keuneong', 'okdom-village', 'pyoseon-beach'] },
  { kind: 'run', regions: ['pyoseon-namwon'], stops: ['pyoseon-haenyeo', 'pyoseon-beach'] },
  { kind: 'oreum', regions: ['pyoseon-namwon'], stops: ['ttarabi', 'yeongjusan', 'seongeup'] },
  { kind: 'camellia', regions: ['pyoseon-namwon'], stops: ['wimi-camellia', 'hueree', 'sinheung-camellia'] },
  { kind: 'forest', regions: ['pyoseon-namwon'], stops: ['iseungak', 'bulgeun-oreum', 'boromwat'] },
  { kind: 'indoor', regions: ['pyoseon-namwon'], stops: ['jayeon-sarang', 'jeju-folk-village', 'pyoseon-haenyeo'] },

  { kind: 'drive', regions: ['seongsan-gujwa'], stops: ['gimnyeong', 'woljeong', 'sehwa-beach', 'hado'] },
  { kind: 'run', regions: ['seongsan-gujwa'], stops: ['sehwa-beach', 'hado'] },
  { kind: 'oreum', regions: ['seongsan-gujwa'], stops: ['abu-oreum', 'darangswi', 'jimibong'] },
  { kind: 'forest', regions: ['seongsan-gujwa'], stops: ['bijarim', 'honinji'] },
  { kind: 'indoor', regions: ['seongsan-gujwa'], stops: ['manjanggul', 'haenyeo-museum', 'siheung-haenyeo'] },

  { kind: 'drive', regions: ['aewol-hallim'], stops: ['geumneung', 'wollyeong', 'sinchang', 'suwolbong'] },
  { kind: 'run', regions: ['aewol-hallim'], stops: ['handam', 'gwakji'] },
  { kind: 'oreum', regions: ['aewol-hallim'], stops: ['saebyeol-oreum', 'geum-oreum', 'jeongmul'] },
  { kind: 'forest', regions: ['aewol-hallim'], stops: ['hangpaduri', 'hallim-park', 'jeoji'] },
  { kind: 'indoor', regions: ['aewol-hallim', 'seogwipo-jungmun'], stops: ['jeju-modern-art', 'chusa'] },

  { kind: 'drive', regions: ['seogwipo-jungmun'], stops: ['yongmeori', 'sagye-coast', 'songaksan'] },
  { kind: 'run', regions: ['seogwipo-jungmun'], stops: ['sagye-coast', 'songaksan'] },
  { kind: 'oreum', regions: ['seogwipo-jungmun'], stops: ['jejigi', 'bomok-haenyeo', 'jeongbang'] },
  { kind: 'camellia', regions: ['seogwipo-jungmun'], stops: ['camellia-hill', 'andeok-valley'] },
  { kind: 'forest', regions: ['seogwipo-jungmun'], stops: ['gotjawal-park', 'andeok-valley', 'cheonjiyeon'] },

  { kind: 'drive', regions: ['jeju-city'], stops: ['samyang', 'hamdeok', 'gimnyeong'] },
  { kind: 'run', regions: ['jeju-city'], stops: ['dodubong', 'iho-teu'] },
  { kind: 'forest', regions: ['jeju-city'], stops: ['dongbaek-dongsan', 'stone-park', 'saryeoni'] },
  // 한라산에는 비를 피할 실내가 없어 가까운 제주시 코스를 함께 씀
  { kind: 'indoor', regions: ['jeju-city', 'hallasan'], stops: ['national-museum', 'dongmun-market'] },

  { kind: 'oreum', regions: ['hallasan'], stops: ['eoseungsaengak', 'gosi-1100'] },
  { kind: 'forest', regions: ['hallasan'], stops: ['halla-ecoforest', 'saryeoni'] },
  { kind: 'forest', regions: ['hallasan'], stops: ['healing-forest', 'donnaeko'] },
];

/** 날씨마다 먼저 보여 줄 코스 */
const ORDER: Record<CourseMood, readonly CourseKind[]> = {
  clear: ['drive', 'run', 'oreum', 'camellia', 'forest'],
  cloudy: ['camellia', 'forest', 'indoor'],
  windy: ['camellia', 'forest', 'indoor'],
  rain: ['indoor', 'forest'],
  dark: ['drive', 'camellia', 'forest', 'indoor'],
  unknown: ['drive', 'camellia', 'forest', 'indoor'],
};
/** 동백 코스를 보여 주는 달 (애기동백 11월 ~ 토종 동백 3월) */
const CAMELLIA_MONTHS = [11, 12, 1, 2, 3];
const MAX_COURSES = 3;

export interface CoursePick {
  kind: CourseKind;
  stops: Spot[];
  /** 둘러보는 시간 합계(분), 이동 시간은 뺀 값 */
  minutes: number;
}

export function courseMood(weather: DerivedWeather | null, now: Date): CourseMood {
  if (isNightAt(now)) return 'dark';
  if (!weather) return 'unknown';
  if (weather.isPrecipitating) return 'rain';
  const coast = assessSpot(weather, '해변');
  if (coast.reason === 'windy' || coast.reason === 'coastStorm') return 'windy';
  return coast.reason === 'clearCalm' ? 'clear' : 'cloudy';
}

interface CourseContext {
  regionId: RegionId;
  /** 그 권역의 날씨 (받지 못했으면 null) */
  weather: DerivedWeather | null;
  now: Date;
  spotWeather: (spot: Spot) => DerivedWeather | null;
}

export function pickCourses({ regionId, weather, now, spotWeather }: CourseContext): { mood: CourseMood; courses: CoursePick[] } {
  const mood = courseMood(weather, now);
  const order = ORDER[mood];
  const canVisit = (spot: Spot) => {
    if (mood === 'dark') return true; // 다음 날 낮에 갈 곳이라 지금 날씨·영업으로 거르지 않음
    if (dayOpenState(spot.id, now).status === 'closed') return false;
    const own = spotWeather(spot);
    return !own || assessVisit(spot, own, now).level !== 'avoid';
  };
  const courses = COURSES.filter(
    ({ kind, regions }) => regions.includes(regionId) && order.includes(kind) && (kind !== 'camellia' || CAMELLIA_MONTHS.includes(kstMonth(now))),
  )
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
    .map(({ kind, stops: ids }) => {
      const stops = ids.map((id) => SPOT_BY_ID[id]).filter(canVisit);
      return { kind, stops, minutes: stops.reduce((sum, { id }) => sum + spotInfo(id).minutes, 0) };
    })
    // 코스 이름과 다른 곳만 남지 않게: 두 곳 이상일 때만
    .filter(({ stops }) => stops.length >= 2)
    .slice(0, MAX_COURSES);
  return { mood, courses };
}

/** 카카오맵 여러 곳 길찾기 (첫 장소에서 출발해 차례로) */
export const kakaoCourseUrl = (stops: ReadonlyArray<{ name: string; position: LatLng }>) =>
  `https://map.kakao.com/link/by/car/${stops.map(({ name, position: [lat, lng] }) => `${encodeURIComponent(name)},${lat},${lng}`).join('/')}`;
