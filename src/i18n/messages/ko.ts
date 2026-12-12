import { REGIONS, SPOTS } from '../../data/jeju';
import { JEJU_CCTVS } from '../../data/jejuCctv';
import { josa } from '../../lib/format';
import type { PlaceTexts } from '../types';

/*
 * 한국어 원문 사전 — 다른 언어 사전은 이 객체와 같은 모양(Messages)이어야 합니다.
 *
 * 규칙
 *  - `{name}`처럼 중괄호로 감싼 자리표시자는 화면에서 강조 글씨·숫자 등으로 바뀝니다. 번역문에도 같은 이름 그대로 두세요.
 *  - 함수로 된 항목은 인자를 받아 문장을 만듭니다. (한국어는 받침에 맞는 조사를 붙이려고 함수를 씁니다)
 *  - 장소 이름(places)은 data/jeju.ts · data/jejuCctv.ts의 원문에서 만들어집니다.
 */

const 은는 = (word: string) => `${word}${josa(word, '은/는')}`;
const 으로 = (word: string) => `${word}${josa(word, '으로/로')}`;

const places: PlaceTexts = {
  regions: Object.fromEntries(
    REGIONS.map((region) => [region.id, { name: region.name, direction: region.direction, description: region.description }]),
  ) as PlaceTexts['regions'],
  spots: Object.fromEntries(
    SPOTS.map((spot) => [
      spot.id,
      { name: spot.name, description: spot.description, tip: spot.tip, seasonal: spot.seasonal?.text },
    ]),
  ),
  cctvs: Object.fromEntries(JEJU_CCTVS.map((cctv) => [cctv.id, cctv.name])),
  udo: '우도',
};

export const ko = {
  meta: {
    title: '제주 맑음 대피소 · Jeju Weather Escape',
    description: '비 오는 제주에서 가장 가까운 맑은 곳을 찾아 드려요',
  },

  common: {
    appName: '제주 맑음 대피소',
    tagline: '지금 비 와도 25분만 가면 햇빛 쨍쨍!',
    skipToContent: '본문으로 건너뛰기',
    language: '언어',
    close: '닫기',
    openNewWindow: '새 창에서 열기',
    retry: '다시 시도',
    refresh: '새로고침',
    current: '현재',
    minutes: (n: number) => `${n}분`,
    aboutMinutes: (n: number) => `약 ${n}분`,
    byCar: (n: number) => `차로 약 ${n}분`,
    arriveAt: (time: string) => `${time} 도착`,
    places: (n: number) => `${n}곳`,
    observedAt: (time: string) => `관측 ${time} 기준`,
  },

  /** 일요일부터 */
  weekdays: ['일', '월', '화', '수', '목', '금', '토'],

  weather: {
    sky: { clear: '맑음', partlyCloudy: '구름많음', overcast: '흐림' },
    precip: {
      none: '없음',
      rain: '비',
      rainSnow: '비/눈',
      snow: '눈',
      shower: '소나기',
      drizzle: '빗방울',
      drizzleSnow: '빗방울·눈날림',
      snowFlurry: '눈날림',
    },
    strongWind: '강풍',
    withStrongWind: (base: string) => `${base}·강풍`,
    noPrecip: '강수 없음',
    precipAmount: (label: string, mm: number) => `${label} ${mm}mm`,
    tone: { sunny: '맑음', cloudy: '구름·흐림', rainy: '비·강풍' },
    /** 북쪽부터 시계 방향 16방위 */
    windDirs: ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'],
    windFrom: (dir: string) => `${dir}풍`,
    windSpeed: (value: number) => `풍속 ${value}m/s`,
    wind: (value: number) => `바람 ${value}m/s`,
    humidity: (value: number) => `습도 ${value}%`,
  },

  category: { 해변: '해변', 오름: '오름', 숲길: '숲길', '실내/전시': '실내/전시', all: '전체' },

  suitability: {
    good: '지금 가기 딱 좋음',
    caution: '바람 주의 (우비 권장)',
    avoid: '우천·강풍 대피 권장',
  },

  /** 관광지 방문 적합도 판정 이유. wind(m/s) · rain(mm/h) · pop(%) */
  assess: {
    indoorDanger: (p: { wind: number }) => `폭우·강풍(${p.wind}m/s)으로 이동 자체가 위험해요`,
    indoorRain: () => '실내 관람은 OK · 주차장에서 걸어갈 땐 우산을 챙기세요',
    indoorWindy: (p: { wind: number }) => `바람이 강해요(${p.wind}m/s) · 실내 위주로 둘러보세요`,
    indoorGood: () => '실내 관람지라 날씨 걱정이 적어요',
    forestLightRain: (p: { rain: number }) =>
      `약한 비${p.rain > 0 ? ` (${p.rain}mm/h)` : ''} · 숲이 비바람을 막아 줘 우비면 충분해요`,
    snowing: () => '눈이 내리고 있어요 · 길이 미끄럽고 시야가 나빠요',
    raining: (p: { rain: number }) => `비가 내리고 있어요${p.rain > 0 ? ` (${p.rain}mm/h)` : ''}`,
    coastStorm: (p: { wind: number }) => `해안 강풍 ${p.wind}m/s · 파도와 물보라가 거세요`,
    ridgeStorm: (p: { wind: number }) => `강풍 ${p.wind}m/s · 능선·정상부가 위험해요`,
    forestStorm: (p: { wind: number }) => `강풍 ${p.wind}m/s · 나뭇가지 낙하에 주의하세요`,
    windy: (p: { wind: number }) => `바람 ${p.wind}m/s · 바람막이와 우비를 챙기세요`,
    highPop: (p: { pop: number }) => `강수확률 ${p.pop}% · 우비를 챙겨 가세요`,
    clearCalm: () => '맑고 바람이 잔잔해요 · 지금이 기회예요',
    cloudyOk: () => '구름은 있어도 비·바람 걱정은 없어요',
  },

  scenario: {
    A: {
      tagline: '제주시 비 · 서귀포 맑음',
      description: '북서 계절풍이 한라산 북쪽에 비구름을 쌓고, 산 너머 남쪽은 맑게 갠 ‘산북 비 · 산남 맑음’ 패턴',
    },
    B: {
      tagline: '동부 비 · 서부 맑음',
      description: '남쪽을 지나는 저기압의 동풍이 동부 해안에 비를 뿌리고, 한라산 서쪽은 비그늘이 되어 맑은 패턴',
    },
  },

  header: {
    modeGroup: '데이터 모드 · 시나리오 테스트',
    live: '실시간',
    liveCaption: '기상청 API',
    scenario: (id: string) => `시나리오 ${id}`,
    liveDisabled: '.env 파일에 VITE_KMA_API_KEY를 넣으면 실시간 모드를 쓸 수 있어요',
    trustLiveTitle: '기상청 초단기실황 수치와 해안·도로 CCTV 화면으로 날씨를 교차 확인합니다',
    trustSimTitle: '실시간 모드에서는 기상청 초단기실황 수치와 해안·도로 CCTV 화면으로 날씨를 교차 확인합니다',
    trustShort: '기상청 실황 + 해안·도로 CCTV 검증',
    trustLong: '기상청 초단기실황 API 연동 + 제주 주요 해안·도로 실시간 CCTV 검증됨',
    nowTime: '현재 시각',
    autoRefresh: (time: string) => `관측 ${time} 기준 · 10분마다 자동 갱신`,
    connecting: '실시간 데이터 연결 중…',
    liveOn: '실시간 연동 중',
    apiFallback: 'API 미연결 → 시뮬레이션',
    simTitle: 'API 키 없이도 바로 테스트할 수 있는 가상 데이터예요. 실제 관측값이 아닙니다.',
    simPill: (id: string) => `시뮬레이션 데이터 · 시나리오 ${id}`,
  },

  hero: {
    whereAreYou: '지금 어디 계세요?',
    locate: '📍 내 위치로 자동 설정',
    regionOption: (p: { name: string; direction: string; cond: string; temp: number }) =>
      `${p.name} (${p.direction}) · ${p.cond} ${p.temp}°C`,
    /** 자리표시자: {name} {cond} {temp} {wind} {emoji} */
    currentPart: (name: string) => `현재 {name}${josa(name, '은/는')} {cond}({temp}, {wind}) {emoji}`,
    /** 자리표시자: {current} {shelter} */
    stay: '{current} — 지금 계신 곳이 바로 {shelter}예요!',
    shelterWord: '맑음 대피소',
    /** 자리표시자: {current} {arrow} {minutes} {dest} {cond} {temp} {emoji} */
    escape: (p: { destName: string; destCond: string; urgent: boolean }) =>
      `{current}{arrow}차로 약 {minutes} 거리인 {dest}${josa(p.destName, '은/는')} {cond}({temp}) {emoji}${josa(
        p.destCond,
        '으로/로',
      )} ${p.urgent ? '지금 바로 떠나보세요!' : '햇살 찾아 떠나보세요!'}`,
    dry: (p: { destName: string; destCond: string }) =>
      `{current}{arrow}맑은 곳은 없지만, 차로 약 {minutes} 거리인 {dest}${josa(p.destName, '은/는')} 비 없이 {cond}({temp}) {emoji}${josa(
        p.destCond,
        '이에요/예요',
      )}. 비를 피해 이동해 보세요!`,
    allRainy: '지금은 섬 전체에 비·강풍이 이어지고 있어요 🌧️ 실내 관광지 위주로 일정을 잡아보세요.',
    noneHere: '{current} — 지금 맑은 권역은 없지만 이곳은 비 소식이 없어요. 가까운 관광지부터 둘러보세요.',
    /** 자리표시자: {name} {desc} {time} */
    subline: '{name} · {desc} · 지금 출발하면 {time} 도착 예정',
    goodNow: '지금 가기 좋은 곳: {names}',
    night: '해가 진 시간이에요 · 야간에는 해안·오름 이동을 줄이고 내일 일정 계획에 참고하세요',
    showSpots: '추천 권역 관광지 보기',
    checkCctv: '실시간 CCTV로 하늘 확인하기',
    routeTitle: '맑음 대피 경로',
    here: '지금 여기',
    shelter: '추천 대피소',
    islandNow: '섬 전체 지금',
    overviewTitle: '권역별 지금 날씨',
    altStay: '가까운 다른 맑은 곳',
    altDry: '다른 후보',
    altEscape: '다른 맑은 곳',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 현재 위치: ${p.here} → 가장 가까운 맑은 곳은 ${p.dest} (차로 약 ${p.minutes}분)`,
    toastLocatedSunny: (here: string) => `📍 현재 위치: ${here} · 이미 맑은 곳이에요 ☀️`,
    locating: '위치 확인 중…',
    regionsTitle: '권역별 실시간 날씨',
    regionsHint: '카드를 누르면 아래 관광지 날씨가 바뀌어요',
    travelFrom: (name: string) => `이동 시간은 ${name} 출발 기준`,
    toastLocated: (name: string) => `현재 위치를 ${으로(name)} 설정했어요`,
    gpsFallback: {
      outside: '제주도 밖에 계셔서 제주국제공항(제주시권)을 기본 위치로 보여 드려요',
      denied: '위치 권한이 꺼져 있어 제주국제공항(제주시권)을 기본 위치로 보여 드려요',
      unsupported: '이 브라우저는 위치 확인을 지원하지 않아 제주국제공항(제주시권)을 기본 위치로 보여 드려요',
      failed: '위치를 아직 찾지 못해 제주국제공항(제주시권)을 기본 위치로 보여 드려요',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `${p.name} 선택 — ${p.cond} ${p.temp}도`,
    cctvAria: (name: string) => `${name} 실시간 CCTV 확인`,
    cctvTitle: '실시간 CCTV로 하늘 확인',
    windSr: '풍속',
    precipSr: '강수',
    currentBadge: '📍 현재 위치',
    recommendedBadge: '☀️ 추천 대피소',
  },

  map: {
    title: '한눈에 보는 제주 날씨 지도',
    hint: '권역이나 핀을 누르면 아래에 관광지별 날씨가 펼쳐져요',
    aria: '제주 6개 권역 날씨 지도',
    showDetail: '관광지 날씨 보기',
    selected: '선택한 권역',
    legendRoute: '추천 이동 경로',
    legendCctv: 'CCTV 확인 가능',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}: ${p.cond}, 기온 ${p.temp}도, 풍속 ${p.wind}m/s, ${p.precip}`,
    pinCurrent: '📍 현재 위치',
    pinRecommended: '☀️ 추천',
    me: '📍 내 위치',
    meDefault: '📍 제주공항 (기본 위치)',
    meTest: '📍 내 위치 (테스트)',
    recenter: '내 위치 다시 찾기',
    zoomOut: '전체 지도 보기',
    gpsTest: 'GPS 테스트 위치',
    gpsSources: { gps: '실제 내 GPS', airport: '제주시 (제주공항)', jungmun: '중문' },
    legendMe: '내 위치',
    legendMyRoute: '맑은 곳까지 가는 길',
    nearestTitle: '내 위치에서 가장 가까운 맑은 곳',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km}km · 차로 약 ${p.minutes}분`,
    noSunny: '지금은 섬 전체에 맑은 관광지가 없어요',
    idle: '내 위치를 켜면 지도에 파란 점과 가장 가까운 맑은 곳까지 가는 길을 보여 드려요',
    showMe: '📍 내 위치 보기',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 가장 가까운 맑은 곳: ${p.spot} (${p.km}km · 차로 약 ${p.minutes}분)`,
    toastTest: (name: string) => `🧪 테스트 위치: ${name}`,
    accuracy: (m: number) => `오차 약 ${m}m`,
  },

  detail: {
    regionGroup: '권역 선택',
    eyebrow: '관광지별 상세 날씨',
    grid: (nx: number, ny: number) => `기상청 격자 nx ${nx} · ny ${ny}`,
    sourceKma: '기상청 실시간',
    sourceSim: '시뮬레이션',
    categoryGroup: '카테고리 필터',
    sortSuitability: '방문 적합도순',
    loading: '관광지별 날씨를 불러오는 중이에요',
    empty: '이 권역에는 해당 카테고리 관광지가 없어요',
    showAll: '전체 보기',
    footnote:
      '방문 적합도는 지형별 기준으로 판단해요 · 해변·오름은 풍속 6m/s부터 주의, 9~10m/s부터 대피 권장 · 숲길은 나무가 바람을 막아 8m/s부터 주의 · 실내 관광지는 비가 와도 둘러볼 수 있어요',
    bannerEscapeLabel: '☀️ 추천 맑음 대피소',
    bannerDryLabel: '🌤️ 비 없는 대피처',
    /** 자리표시자: {label} {from} {minutes} {time} */
    bannerRecommended: '{label} — {from}에서 차로 약 {minutes}, 지금 출발하면 {time} 도착 예정이에요.',
    /** 자리표시자: {name} {cond} {minutes} {dest} */
    bannerCurrentRainy: (p: { name: string; dest: string }) =>
      `지금 계신 {name}${josa(p.name, '은/는')} {cond} 상태라 야외 관광지는 피하는 게 좋아요. 실내 관광지를 고르거나 차로 약 {minutes} 거리의 {dest}${josa(
        p.dest,
        '으로/로',
      )} 이동해 보세요.`,
    viewSpots: (name: string) => `${name} 관광지 보기`,
    bannerAllRainy: '섬 전체가 비·강풍이에요. 🟡 실내 관광지를 우선으로 둘러보세요.',
    /** 자리표시자: {shelter} */
    bannerCurrentSunny: '지금 계신 곳이 바로 {shelter}예요 ☀️ 가까운 관광지부터 둘러보세요!',
    /** 자리표시자: {name} {cond} */
    bannerCurrentCloudy: (name: string) => `지금 계신 {name}${josa(name, '은/는')} {cond} · 비 소식은 없어요.`,
    /** 자리표시자: {name} {cond} {from} {minutes} */
    bannerOtherRainy: (name: string) =>
      `{name}${josa(name, '은/는')} 지금 {cond} 상태예요 ({from}에서 차로 약 {minutes}). 실내·숲길 위주로 추천해요.`,
    /** 자리표시자: {from} {minutes} {time} */
    bannerOther: '{from}에서 차로 약 {minutes} · 지금 출발하면 {time} 도착 예정이에요.',
  },

  spotCard: {
    inRegion: '지금 계신 권역',
    temp: '기온',
    feels: '체감',
    wind: '풍속',
    pop: '강수확률',
    approximate: '관광지 격자 조회에 실패해 권역 대표 관측값을 보여드려요',
    cctv: '📹 실시간 CCTV 확인',
  },

  directions: {
    button: '🗺️ 길찾기',
    kakao: '카카오맵 길찾기',
    naver: '네이버 지도에서 보기',
    google: 'Google 지도에서 보기',
  },

  cctv: {
    eyebrow: '실시간 CCTV 하늘 검증',
    loadingIts: '주변 도로 CCTV를 찾는 중…',
    camGroup: '카메라 선택',
    simBadge: '시뮬레이션 화면 · 실제 영상 아님',
    readingsTitle: '기상청 수치',
    readingsLive: '초단기실황',
    readingsSim: '시뮬레이션',
    labels: {
      temp: '기온 T1H',
      feels: '체감온도',
      wind: '풍속 WSD',
      rain: '1시간 강수 RN1',
      pty: '강수형태 PTY',
      reh: '습도 REH',
      sky: '하늘상태 SKY',
      pop: '강수확률 POP',
    },
    skyEstimated: '습도·강수로 추정',
    observed: (p: { time: string; nx: number; ny: number }) => `관측 기준 ${p.time} · 격자 nx ${p.nx}, ny ${p.ny}`,
    approximate: ' · 권역 대표 관측값',
    crossTitle: '교차 검증',
    crossKma: '기상청 수치:',
    crossCctv: 'CCTV 화면:',
    crossCctvLive: '실제 CCTV 영상에서 하늘·노면·파도를 직접 확인하세요',
    crossCctvSim: '수치를 바탕으로 그린 시뮬레이션 화면이에요',
    verdict: '판정:',
    hints: [
      '☀️ 하늘이 밝고 그림자가 또렷하면 → 맑음',
      '🌧️ 노면이 번들거리고 빗줄기·와이퍼가 보이면 → 비',
      '💨 깃발·나뭇가지·파도가 크게 흔들리면 → 강풍',
    ],
    liveTag: '실제 영상',
    /** 자리표시자 없이 완성된 문장 */
    liveDistance: (km: string) => `관광지에서 약 ${km}km`,
    liveNote: '감시용 카메라라 관광지 바로 앞 모습은 아닐 수 있어요. 주변 하늘과 바다·노면 상태를 확인하는 용도로 봐 주세요.',
    simNote: '기상청 수치로 그린 시뮬레이션 화면이에요. 앞쪽의 빨간 점 탭을 누르면 실제 CCTV 영상을 볼 수 있어요.',
    itsError: (message: string) => `ITS 도로 CCTV는 불러오지 못했어요 (${message})`,
    providerJeju: (kind: string) => `제주 재난안전대책본부 · ${kind}`,
    providerIts: '국가교통정보센터 도로 CCTV',
    kinds: { coast: '해안 재해위험지구', mountain: '산간 적설감시' },
    guideTitle: '실제 CCTV 영상 출처 · 더 많은 CCTV 보는 법',
    guide1:
      '기본 영상은 제주특별자치도 재난안전대책본부가 공개하는 실시간 CCTV(해안 재해위험지구 12곳 · 산간 적설감시 7곳) 중 관광지에서 가까운 카메라예요. 인증키 없이 바로 재생돼요.',
    /** 자리표시자: {env} {key} (코드 글씨로 표시) */
    guide2: '국가교통정보센터(ITS) CCTV 인증키를 {env}의 {key}에 넣으면 반경 5km 안의 도로 CCTV도 함께 나와요.',
    guide3: '제주 시내·해안도로 교통 CCTV는 제주특별자치도 교통정보센터 누리집에서 더 볼 수 있어요.',
    linkBangjae: '제주 재난안전대책본부 CCTV',
    linkIts: '국가교통정보센터',
    linkJejuIts: '제주 교통정보센터',
    sim: {
      toward: (title: string) => `${title} 방면`,
      entryRoad: (region: string) => `${region} 진입 도로`,
      coast: (region: string) => `${region} 해안`,
      town: (region: string) => `${region} 시가지`,
      ridge: '산간 능선',
      forest: '숲길 입구',
      road: (region: string) => `${region} 도로`,
      sceneAria: '시뮬레이션 CCTV 화면',
    },
  },

  player: {
    noHls: '이 브라우저는 HLS 실시간 스트리밍을 지원하지 않아요',
    streamFailed: 'CCTV 스트림을 불러오지 못했어요 (송출 중단 또는 외부 접근 제한)',
    playerFailed: '영상 플레이어를 불러오지 못했어요',
    mixedContent: '이 CCTV는 http 주소라 보안(https) 페이지 안에서는 바로 재생할 수 없어요',
    imageFailed: 'CCTV 이미지를 불러오지 못했어요',
    videoFailed: 'CCTV 영상을 불러오지 못했어요',
    imageAlt: (name: string) => `${name} CCTV 화면`,
  },

  status: {
    fallbackTitle: '실시간 데이터를 불러오지 못해 시뮬레이션(시나리오 A)으로 전환했어요.',
    reason: (reason: string) => `사유: ${reason}`,
    loadingTitle: '기상청 실시간 데이터를 불러오는 중이에요…',
    loadingHint: '응답이 없으면 시뮬레이션 데이터로 자동 전환돼요',
  },

  /** API 오류 코드별 안내. 모르는 코드는 원문 메시지를 그대로 보여줍니다 */
  apiErrors: {
    NO_KEY: 'API 인증키가 설정되지 않았어요',
    TIMEOUT: 'API 응답 시간이 초과됐어요',
    NETWORK: '네트워크 오류로 API에 연결하지 못했어요',
    NO_DATA: 'API 응답에 관측값이 없어요',
    BAD_RESPONSE: 'API 응답을 해석할 수 없어요 (인증키·프록시 설정을 확인하세요)',
    AUTH: '인증키가 등록되지 않았거나 잘못됐어요 (활용 신청 승인 여부를 확인하세요)',
    HTTP: (status: string) => `API 서버가 HTTP ${status}로 응답했어요`,
    UNKNOWN: '알 수 없는 오류가 발생했어요',
  },

  footer: {
    about:
      '한라산을 사이에 두고 날씨가 크게 갈리는 제주의 국지성 날씨를 이용해, 비 오는 곳에서 가장 가까운 맑은 곳으로 안내합니다.',
    sourcesTitle: '데이터 출처',
    sourceKma: '기상청 단기예보 조회서비스 — 초단기실황 · 초단기예보 · 단기예보',
    sourceJejuCctv: '제주특별자치도 재난안전대책본부 실시간 CCTV',
    sourceIts: '국가교통정보센터(ITS) CCTV 오픈API',
    connected: '(연결됨)',
    notSet: '(키 미설정)',
    usageTitle: '이용 안내',
    usage: [
      '시뮬레이션 모드의 수치는 실제 관측값이 아니에요.',
      '이동 시간은 권역 대표 지점 사이 평균 자동차 소요 시간이에요.',
      '산간·해안 날씨는 급변할 수 있으니 출발 전 CCTV로 한 번 더 확인하세요.',
    ],
  },

  nav: {
    aria: '주요 화면',
    home: '홈 / 대피소',
    map: '제주 지도',
    cctv: '실시간 CCTV',
    ai: 'AI 가이드',
  },

  cctvTab: {
    title: '실시간 CCTV',
    hint: '해안·산간 카메라를 눌러 지금 하늘과 바다를 바로 확인하세요',
    coast: '해안 카메라',
    mountain: '산간·도로 카메라',
    open: (name: string) => `${name} CCTV 열기`,
  },

  install: {
    title: '앱처럼 설치하기',
    body: '홈 화면에 추가하면 주소창 없이 앱처럼 바로 열려요.',
    installButton: '설치',
    /** 자리표시자: {share} (공유 아이콘) */
    iosSteps: 'Safari 아래쪽 {share} 공유 버튼 → ‘홈 화면에 추가’를 누르세요.',
    /** 자리표시자: {menu} (메뉴 아이콘) */
    androidSteps: '브라우저 메뉴 {menu} → ‘홈 화면에 추가’ 또는 ‘앱 설치’를 누르세요.',
  },

  chat: {
    open: 'AI 날씨 도우미 열기',
    title: 'AI 날씨 도우미',
    subtitle: '글이나 음성으로 물어보세요',
    placeholder: '예: 지금 제일 맑은 곳은?',
    send: '보내기',
    micStart: '음성으로 질문하기',
    micStop: '듣기 멈추기',
    listening: '듣고 있어요… 말씀하세요',
    voiceOn: '답변 소리로 듣기: 켜짐',
    voiceOff: '답변 소리로 듣기: 꺼짐',
    stopSpeaking: '읽기 멈추기',
    noMic: '이 브라우저는 음성 인식을 지원하지 않아요 (Chrome·Edge·Safari 권장)',
    micDenied: '마이크 권한이 꺼져 있어요. 브라우저 주소창의 권한 설정을 확인해 주세요',
    micError: '음성을 알아듣지 못했어요. 다시 말씀해 주세요',
    noVoice: '이 기기에 해당 언어 음성이 없어 기본 음성으로 읽어요',
    you: '나',
    bot: '도우미',
    quick: {
      sunny: '지금 제일 맑은 곳은 어디예요?',
      coastWind: '해변 바람은 얼마나 세요?',
      cctv: '추천 지역 CCTV 보여 줘',
    },
    greeting:
      '안녕하세요! 제주 날씨 도우미예요 ☀️ 지금 맑은 곳, 지역별 날씨·바람, CCTV를 글이나 음성으로 물어보세요.',
    simNote: '(시뮬레이션 데이터 기준이에요)',
    /** 아래 답변 함수의 인자는 모두 이미 번역된 이름·날씨 표현입니다 */
    answers: {
      sunniest: (p: { name: string; cond: string; temp: number; wind: number; minutes: number | null; from: string }) =>
        `지금 가장 맑은 곳은 ${p.name}${josa(p.name, '이에요/예요')} ☀️ ${p.cond}, ${p.temp}°C, 바람 ${p.wind}m/s.${
          p.minutes ? ` ${p.from}에서 차로 약 ${p.minutes}분이에요.` : ''
        }`,
      stayHere: (p: { name: string; cond: string; temp: number }) =>
        `지금 계신 ${은는(p.name)} 이미 ${p.cond}(${p.temp}°C)이에요 ☀️ 가까운 관광지부터 둘러보세요!`,
      noSunny: (p: { name: string; cond: string; temp: number }) =>
        `지금 맑은 곳은 없어요. 그나마 날씨가 나은 곳은 ${p.name}(${p.cond}, ${p.temp}°C)이에요.`,
      allRainy: '지금은 섬 전체에 비나 강풍이 있어요 🌧️ 실내 관광지를 추천해요.',
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}: ${p.cond}, ${p.temp}°C (체감 ${p.feels}°C), 바람 ${p.wind}m/s, ${p.precip}.`,
      regionGood: '나들이하기 좋은 날씨예요 👍',
      regionCaution: '바람이 있으니 바람막이를 챙기세요.',
      regionAvoid: '야외 관광은 피하고 실내 위주로 다니세요.',
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `해변 중 바람이 가장 센 곳은 ${으로(p.spot)} ${p.wind}m/s예요 (${p.verdict}).`,
      coastCalm: (p: { spot: string; wind: number }) => `가장 잔잔한 해변은 ${p.spot}(${p.wind}m/s)이에요.`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.name}의 해변 ${은는(p.spot)} 바람 ${p.wind}m/s예요 (${p.verdict}).`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${은는(p.name)} 지금 ${p.dir} ${p.wind}m/s가 불어요.`,
      rainWhere: (names: string) => `지금 비·눈이 오는 곳: ${names}.`,
      noRain: '지금 섬 안에 비가 오는 곳은 없어요 🙌',
      cctvOpening: (name: string) => `${name} 주변 실시간 CCTV를 열게요 📹`,
      showingRegion: (name: string) => `${name} 관광지별 날씨를 아래에 펼쳤어요.`,
      help:
        '이렇게 물어보세요: "지금 제일 맑은 곳은?", "성산 날씨 어때?", "해변 바람 세?", "중문 CCTV 보여 줘", "비 오는 곳 있어?"',
    },
    actions: {
      openCctv: (name: string) => `📹 ${name} CCTV`,
      showSpots: (name: string) => `${name} 관광지 보기`,
    },
  },

  places,
};

/** 모든 언어 사전이 따라야 하는 모양 */
export type Messages = typeof ko;
