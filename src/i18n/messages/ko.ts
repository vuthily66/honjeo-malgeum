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
    title: '혼저맑음 · 제주 실시간 날씨 대피소 & 여행 가이드',
    description: '비 오는 제주에서 가장 가까운 맑은 곳을 찾아 드려요',
  },

  common: {
    appName: '혼저맑음',
    tagline: '제주 실시간 날씨 대피소 & 여행 가이드',
    skipToContent: '본문으로 건너뛰기',
    language: '언어',
    close: '닫기',
    openNewWindow: '새 창에서 열기',
    retry: '다시 시도',
    refresh: '새로고침',
    current: '현재',
    minutes: (n: number) => `${n}분`,
    aboutMinutes: (n: number) => `추정 ${n}분`,
    byCar: (n: number) => `차로 약 ${n}분(추정)`,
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
    dark: '해 뜬 뒤 방문 추천',
    /** 비 때문에 ‘주의’일 때 caution 대신 */
    wet: '비·눈 주의 (우산 준비)',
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
    afterDark: () => '해가 져서 문을 닫았거나 어두울 수 있어요',
  },

  header: {
    trustLiveTitle: '기상청 실측 날씨예요. CCTV 영상은 자동으로 분석하지 않으니 직접 보고 확인하세요',
    trustShort: '기상청 실황 · CCTV는 직접 확인',
    trustLong: '기상청 초단기실황 날씨 · 해안·산간 CCTV는 직접 보고 확인하세요',
    nowTime: '현재 시각',
    autoRefresh: (time: string) => `관측 ${time} 기준 · 10분마다 자동 갱신`,
    connecting: '실시간 데이터 연결 중…',
    liveOn: '실시간 연동 중',
    apiFallback: '날씨 연결 안 됨',
  },

  hero: {
    whereAreYou: '지금 어디 계세요?',
    locate: '📍 내 위치로 자동 설정',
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
    night: '해가 진 시간이에요 · 야간에는 해안·오름 이동을 줄이고 내일 일정 계획에 참고하세요',
    showSpots: '추천 권역 관광지 보기',
    checkCctv: '실시간 CCTV로 하늘 확인하기',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 현재 위치: ${p.here} → 종합 추천: ${p.dest} (차로 약 ${p.minutes}분, 추정)`,
    toastLocatedSunny: (here: string) => `📍 현재 위치: ${here} · 이미 맑은 곳이에요 ☀️`,
    locating: '위치 확인 중…',
    regionsTitle: '권역별 실시간 날씨',
    regionsHint: '권역을 누르면 관광지를 볼 수 있어요',
    toastLocated: (name: string) => `현재 위치를 ${으로(name)} 설정했어요`,
    gpsProblem: {
      outside: '지금 제주도 밖에 계셔서 지도에 내 위치를 표시하지 않아요',
      denied: '위치 권한이 꺼져 있어 내 위치를 알 수 없어요',
      unsupported: '이 브라우저는 위치 확인을 지원하지 않아요',
      failed: '위치를 찾지 못했어요. 창가나 밖에서 다시 눌러 주세요',
      rough: '위치가 너무 부정확해서 표시하지 않았어요',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `${p.name} 선택 — ${p.cond} ${p.temp}도`,
    cctvAria: (name: string) => `${name} 실시간 CCTV 확인`,
    cctvTitle: '실시간 CCTV로 하늘 확인',
    windSr: '풍속',
    precipSr: '강수',
    recommendedBadge: '☀️ 추천 대피소',
  },

  festival: {
    title: (region: string) => `${region} 행사·축제`,
    legend: '행사·축제',
    pin: (name: string) => `행사·축제: ${name}`,
    ongoing: '진행 중',
    endsToday: '오늘까지',
    startsIn: (days: number) => (days === 1 ? '내일 시작' : `${days}일 후`),
    noneHere: (days: number) => `이 권역에는 ${days}일 안에 열리는 행사가 없어요`,
    noneAnywhere: (days: number) => `앞으로 ${days}일 안에 열리는 제주 행사가 없어요`,
    elsewhere: '다른 권역',
    source: '자료: 한국관광공사 TourAPI · 일정이 바뀔 수 있으니 가기 전에 확인하세요',
    koreanNames: '',
  },
  map: {
    title: '한눈에 보는 제주 날씨 지도',
    hint: '권역을 누르면 아래에 날씨와 추천 관광지가 펼쳐져요',
    spotsHere: '추천 관광지',
    normalView: '일반지도',
    satelliteView: '위성지도',
    aria: '제주 6개 권역 날씨 지도',
    showDetail: '관광지 날씨 보기',
    legendRoute: '추천 이동 경로',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}: ${p.cond}, 기온 ${p.temp}도, 풍속 ${p.wind}m/s, ${p.precip}`,
    pinCurrent: '출발 권역',
    pinRecommended: '☀️ 추천',
    me: '📍 내 위치',
    recenter: '내 위치 다시 찾기',
    closer: '지도 확대',
    farther: '지도 축소',
    zoomOut: '전체 지도 보기',
    legendMe: '내 위치',
    legendMyRoute: '맑은 곳까지 가는 길',
    nearestTitle: '내 위치에서 가장 가까운 맑은 곳',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km}km · 차로 약 ${p.minutes}분 (추정)`,
    noSunny: '지금은 섬 전체에 맑은 관광지가 없어요',
    idle: '내 위치를 켜면 지도에 빨간 점과 가장 가까운 맑은 곳까지 가는 길을 보여 드려요',
    retry: '다시 확인',
    /** 위치 권한 켜는 방법 (기기별) */
    permissionSteps: {
      ios: 'iPhone 설정 → 개인정보 보호 및 보안 → 위치 서비스를 켜고, 쓰는 브라우저(Safari 웹사이트·Chrome 등)에서 ‘앱을 사용하는 동안’과 ‘정확한 위치’를 켜 주세요.',
      android: '주소창 왼쪽 아이콘 → 권한 → 위치를 허용해 주세요. 휴대폰 설정의 위치와 브라우저 앱의 ‘정확한 위치 사용’도 켜 주세요.',
      other: '주소창 왼쪽 아이콘에서 위치를 허용하고, 컴퓨터 설정의 위치 서비스도 켜 주세요. PC는 GPS가 없어 휴대폰이 더 정확해요.',
    },
    roughHint: (km: number) => `대략적인 위치예요. 실제와 ${km}km쯤 다를 수 있어요. 휴대폰에서 ‘정확한 위치’를 켜면 더 정확해요.`,
    showMe: '📍 내 위치 보기',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 가장 가까운 맑은 곳: ${p.spot} (${p.km}km · 차로 약 ${p.minutes}분)`,
    accuracy: (m: number) => `오차 약 ${m}m`,
  },

  detail: {
    regionGroup: '권역 선택',
    eyebrow: '관광지별 상세 날씨',
    grid: (nx: number, ny: number) => `기상청 격자 nx ${nx} · ny ${ny}`,
    sourceKma: '기상청 실시간',
    categoryGroup: '카테고리 필터',
    sortSuitability: '방문 적합도순',
    loading: '관광지별 날씨를 불러오는 중이에요',
    empty: '이 권역에는 해당 카테고리 관광지가 없어요',
    showAll: '전체 보기',
    footnote:
      '방문 적합도는 지형별 기준으로 판단해요 · 해변·오름은 풍속 6m/s부터 주의, 9~10m/s부터 대피 권장 · 숲길은 나무가 바람을 막아 8m/s부터 주의 · 실내 관광지는 비가 와도 둘러볼 수 있어요',
    bannerEscapeLabel: '☀️ 혼저맑음 추천 권역',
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
    /** 네이버·Google 지도 메뉴 버튼 */
    button: '다른 지도',
    kakao: '카카오맵 길찾기',
    fromMe: (km: string) => `내 위치에서 약 ${km}km`,
    straightLine: '직선거리 기준이에요',
    naver: '네이버 지도에서 보기',
    google: 'Google 지도에서 보기',
  },

  cctv: {
    eyebrow: 'CCTV로 하늘 직접 보기',
    /** 영상 상태 (live는 실제로 재생 중일 때만) */
    state: { connecting: '연결 중', live: 'LIVE', paused: '멈춘 화면', off: '연결 안 됨' },
    nowClock: '지금',
    timeNote: '영상에 촬영 시각이 없어 얼마나 늦게 오는지는 알 수 없어요.',
    weatherFor: (name: string) => `날씨 기준: ${name}`,
    loadingIts: '주변 도로 CCTV를 찾는 중…',
    camGroup: '카메라 선택',
    readingsTitle: '기상청 수치',
    readingsLive: '초단기실황',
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
    crossTitle: '영상과 수치를 직접 비교하기',
    crossKma: '기상청 수치:',
    crossCctv: 'CCTV 화면:',
    crossCctvLive: '실제 CCTV 영상에서 하늘·노면·파도를 직접 확인하세요',
    verdict: '기상청 수치로 본 적합도:',
    hints: [
      '☀️ 하늘이 밝고 그림자가 또렷하면 → 맑음',
      '🌧️ 노면이 번들거리고 빗줄기·와이퍼가 보이면 → 비',
      '💨 깃발·나뭇가지·파도가 크게 흔들리면 → 강풍',
    ],
    liveTag: '실제 영상',
    /** 자리표시자 없이 완성된 문장 */
    liveDistance: (km: string) => `관광지에서 약 ${km}km`,
    liveNote: '감시용 카메라라 관광지 바로 앞 모습은 아닐 수 있어요. 주변 하늘과 바다·노면 상태를 확인하는 용도로 봐 주세요.',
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
  },

  player: {
    noHls: '이 브라우저는 HLS 실시간 스트리밍을 지원하지 않아요',
    streamFailed: 'CCTV 스트림을 불러오지 못했어요 (송출 중단 또는 외부 접근 제한)',
    playerFailed: '영상 플레이어를 불러오지 못했어요',
    mixedContent: '이 CCTV는 http 주소라 보안(https) 페이지 안에서는 바로 재생할 수 없어요',
    imageFailed: 'CCTV 이미지를 불러오지 못했어요',
    videoFailed: 'CCTV 영상을 불러오지 못했어요',
    connecting: '영상을 연결하고 있어요. 10초 넘게 걸릴 수 있어요',
    imageAlt: (name: string) => `${name} CCTV 화면`,
  },

  /** 관광지의 도착할 때 날씨와 대신 갈 곳 */
  arrive: {
    none: '도착할 때 예보 없음',
    next: '앞으로 3시간',
    nextNone: '예보 없음',
    hour: (hour: number) => `${hour}시`,
    badNow: '지금 비나 강풍이 있어요',
    instead: '대신 갈 만한 곳',
    indoor: '실내라 비를 피할 수 있어요',
    noAlternative: '지금은 대신 권할 만한 곳을 찾지 못했어요',
  },

  /** 추천 3가지 (홈과 AI 가이드가 함께 씀) */
  rec: {
    title: '추천 3가지',
    overall: '종합 추천',
    best: '지금 날씨가 가장 좋은 곳',
    nearest: '가장 가까운 방문 가능 지역',
    here: '지금 계신 곳',
    basis: '종합 추천은 도착할 때의 예보와 이동 시간까지 봐요. 이동 시간은 추정값이에요.',
    noneClear: '지금 맑은 권역은 없어요.',
    noneVisitable: '지금 출발해도 도착할 때 비나 강풍이 예보된 곳뿐이에요 🌧️ 실내 관광지 위주로 다녀 보세요.',
    now: (p: { cond: string; temp: number }) => `지금 ${p.cond} ${p.temp}°C`,
    arrival: (p: { time: string; cond: string; temp: number; pop: number | null }) =>
      `${p.time} 도착(추정) · 예보 ${p.cond} ${p.temp}°C${p.pop === null ? '' : ` · 강수확률 ${p.pop}%`}`,
    /** 자리표시자: {current} {arrow} {minutes} {dest} {cond} {temp} {emoji} */
    better: '{current}{arrow}도착할 때 날씨까지 보면 차로 약 {minutes} 거리인 {dest} 쪽이 더 나아요. 지금 {cond}({temp}) {emoji}',
    /** 자리표시자: {current} */
    hereBest: '{current} — 이동 시간과 도착할 때 날씨까지 보면 지금은 이곳이 가장 나아요.',
    reasons: {
      clearNow: '지금 하늘이 맑아요',
      clearestNow: '맑지는 않지만 지금 날씨가 가장 나아요',
      clearAtArrival: '도착할 때 맑음 예보예요',
      dryAtArrival: '도착할 때 비·강풍 예보가 없어요',
      dryLater: '이후 3시간은 비 예보가 없어요',
      closest: '비·강풍이 없는 곳 중 가장 가까워요',
      hereOk: '지금 비·강풍이 없어요',
      cold: '추우니 따뜻하게 입으세요',
      noForecast: '예보를 받지 못해 지금 날씨로만 골랐어요',
      badAtArrival: '도착할 때는 비나 강풍 예보가 있어요',
      calm: (wind: number) => `바람이 약해요(${wind}m/s)`,
      breezy: (wind: number) => `바람이 조금 불어요(${wind}m/s)`,
      rainLater: (p: { hour: number; kind: string }) => `${p.hour}시쯤 ${p.kind} 예보가 있어요`,
      popLater: (pop: number) => `그 뒤 강수확률이 ${pop}%까지 올라요`,
    },
  },
  /** 날씨 데이터의 시각과 상태 */
  data: {
    times: (p: { observed: string; fetched: string }) => `관측 ${p.observed} · 업데이트 ${p.fetched}`,
    stale: '오래된 날씨',
    staleHint: '최신 날씨가 아니에요. 새로고침해 주세요.',
    none: '날씨 정보 없음',
    spotsOnly: '날씨를 받지 못해 방문 적합도 없이 관광지만 보여 드려요.',
    chatUnavailable: '지금은 날씨를 불러오지 못해 답할 수 없어요. CCTV는 볼 수 있어요. 예: “중문 CCTV 보여 줘”',
  },
  status: {
    fallbackTitle: '최신 날씨를 불러오지 못해 마지막으로 받은 날씨를 보여 주고 있어요.',
    reason: (reason: string) => `사유: ${reason}`,
    loadingTitle: '기상청 실시간 데이터를 불러오는 중이에요…',
    loadingHint: '잠시만 기다려 주세요',
    unavailableTitle: '지금은 날씨를 불러오지 못했어요',
    unavailableHint: '기상청 실제 날씨만 보여 드려요. 잠시 후 다시 시도해 주세요.',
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
    privacy: '개인정보처리방침',
    terms: '이용약관',
    usageTitle: '이용 안내',
    usage: [
      '이동 시간은 권역 대표 지점 사이 평균 자동차 소요 시간이에요.',
      '산간·해안 날씨는 급변할 수 있으니 출발 전 CCTV로 한 번 더 확인하세요.',
    ],
  },

  /** 관광지 카드 요약 · 앱 전용 할인가 */
  spotInfo: {
    hours: '운영',
    duration: '추천 소요',
    minutes: (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`),
    parkingLabel: '주차',
    parking: { free: '무료 주차', paid: '유료 주차', none: '주차 어려움' },
    freeEntry: '무료 입장',
    off: (percent: number) => `${percent}% OFF`,
    appPrice: '앱 전용가',
    regularPrice: '정가',
    won: (amount: string) => `${amount}원`,
    perAdult: '성인 1인',
    detail: '상세정보',
    book: '할인 티켓 예매',
    bookFree: '무료 — 예매 없이 바로',
    weatherCoupon: (percent: number) => `날씨 쿠폰 +${percent}%`,
    sampleNote: '운영 시간·가격은 데모용 참고 값이에요. 방문 전 공식 안내를 확인하세요.',
    amenities: {
      parkingFree: '#주차무료',
      parkingPaid: '#유료주차',
      stroller: '#유모차가능',
      indoor: '#실내쾌적',
      wheelchair: '#휠체어가능',
      restroom: '#화장실',
      cafe: '#카페',
      nightLights: '#야간조명',
    },
  },

  /** 관광지 상세정보 · 할인 티켓 예매 시트 */
  booking: {
    tabs: { info: '상세정보', ticket: '할인 티켓' },
    intro: '관광지 소개',
    facts: '한눈에 보기',
    price: '입장료',
    weatherPoint: '지금 날씨 추천 포인트',
    points: {
      rainIndoor: '비가 와도 지붕 아래라 쾌적하게 둘러볼 수 있어요',
      rainOutdoor: '지금 비가 와요 — 우산을 챙기거나 가까운 실내 관광지와 함께 보세요',
      windStrong: (wind: number) => `바람이 강해요(${wind}m/s) — 해안·고지대에서는 안전에 유의하세요`,
      calmOutdoor: (wind: number) => `지금 바람이 잔잔해(${wind}m/s) 야외 산책하기 최적이에요`,
      cold: (feels: number) => `체감 ${feels}°로 쌀쌀해요 — 겉옷을 꼭 챙기세요`,
      clearStars: '하늘이 맑아 별 보기 좋은 밤이에요',
      mild: '지금 날씨는 무난해요 — 편하게 다녀오세요',
    },
    amenities: '편의시설',
    cctv: '실시간 CCTV 바로보기',
    date: '방문 날짜',
    today: '오늘',
    todayBadge: '오늘 바로 사용 가능',
    people: '인원',
    types: { adult: '성인', youth: '청소년', child: '어린이' },
    typeAges: { adult: '만 19세 이상', youth: '만 13~18세', child: '만 4~12세' },
    less: (label: string) => `${label} 한 명 빼기`,
    more: (label: string) => `${label} 한 명 더하기`,
    coupons: '날씨 연동 할인 쿠폰',
    couponAuto: '자동 적용',
    couponAvailable: '사용 가능',
    couponOff: '조건 미충족',
    couponNone: '쿠폰 안 씀',
    coupon: {
      escape: { title: '☀️ 혼저맑음 탈출 특가', when: '비 오는 권역에서 맑은 권역 관광지를 예매할 때' },
      rainIndoor: { title: '☔ 비 오는 날 실내 힐링 특가', when: '비가 올 때 실내 관광지를 예매할 때' },
      nightEarly: { title: '🌙 야간 개장 얼리버드 특가', when: '밤 여행 모드 관광지를 예매할 때' },
      points: { title: '☀️ 맑음 포인트 쿠폰', when: '커뮤니티 제보로 모은 맑음 포인트로 교환한 쿠폰이 있을 때' },
    },
    regular: '정가 합계',
    appDiscount: (percent: number) => `앱 전용 할인 (-${percent}%)`,
    couponDiscount: (percent: number) => `날씨 쿠폰 (-${percent}%)`,
    total: '최종 결제 금액',
    saved: (amount: string) => `${amount} 할인받아요`,
    demoNote: '데모 결제예요 — 실제로 돈이 나가지 않고, 발급된 티켓은 실제 입장에 쓸 수 없어요.',
    pay: '간편결제하고 모바일 티켓 받기',
    paying: '결제하는 중…',
    needPeople: '인원을 한 명 이상 골라 주세요',
    freeEntry: '무료 입장이라 티켓 없이 바로 가면 돼요.',
    issued: '모바일 티켓이 발급됐어요!',
    issuedHint: '내 티켓함에 저장됐어요. 현장에서 QR을 보여 주세요.',
    goWallet: '내 티켓함 보기',
  },

  /** 🎟️ 내 티켓함 */
  tickets: {
    title: '내 티켓',
    subtitle: '예매한 관광지 티켓 · 현장에서 QR을 보여 주세요',
    empty: '아직 예매한 티켓이 없어요. 관광지 카드의 ‘할인 티켓 예매’로 시작해 보세요.',
    browse: '관광지 보러 가기',
    count: (n: number) => `${n}장`,
    totalSaved: '지금까지 할인받은 금액',
    active: '사용 가능',
    used: '사용 완료',
    ticketNo: '티켓 번호',
    visitDate: '방문일',
    people: '인원',
    paid: '결제 금액',
    saved: '할인',
    coupon: '적용 쿠폰',
    markUsed: '사용 완료 처리',
    confirmUsed: '한 번 더 누르면 사용 완료',
    usedAt: (time: string) => `${time} 사용 완료`,
    remove: '티켓함에서 지우기',
    demo: 'DEMO · 실제 입장 불가',
    qrLabel: (name: string) => `${name} 입장용 QR 코드 (데모)`,
  },

  /** 💬 커뮤니티 날씨 제보 · ☀️ 맑음 포인트 (DEMO) */
  /** 커뮤니티 제보 공유 · 카카오 로그인 */
  /** 언어 선택 다음의 제주 지도 퍼즐 */
  puzzle: {
    title: '제주 지도를 맞춰 보세요',
    lead: '조각을 끌어다 놓거나, 조각을 누른 뒤 지도에서 자리를 누르세요.',
    tapPlace: (name: string) => `${name}: 지도에서 자리를 눌러 주세요`,
    wrong: ({ name, dir }: { name: string; dir: string }) => `아직 아니에요. ${name}의 자리는 ${dir}이에요.`,
    doneTitle: '제주 지도 완성! 🎉',
    doneLead: '이제 지도에서 내 위치를 찾아볼게요.',
    hereLead: '동서남북이 한눈에 보이죠?',
    finding: '내 위치를 찾는 중이에요. 위치 사용을 물으면 허용해 주세요.',
    youAreHere: '현재 위치',
    sample: '예시 위치',
    sampleNote: '그래서 예시로 제주공항에 핀을 꽂았어요.',
    problem: {
      outside: '지금 제주도 밖에 계세요.',
      denied: '위치 권한이 꺼져 있어요.',
      unsupported: '이 브라우저는 위치 확인을 지원하지 않아요.',
      failed: '위치를 찾지 못했어요.',
      rough: '위치가 너무 부정확해요.',
    },
    go: '이 지역 날씨·명소 보러 가기',
    retry: '내 위치 다시 찾기',
    again: '다시 맞추기',
    skip: '건너뛰기',
    boardAria: '제주도 지도 판',
    trayAria: '퍼즐 조각',
    loading: '날씨를 불러오는 중이에요…',
    noWeather: '지금은 날씨를 불러오지 못했어요.',
    wind: (ms: number) => `바람 초속 ${ms}m`,
    zones: {
      north: { name: '제주시', dir: '북쪽', spots: '공항, 동문시장' },
      east: { name: '성산·구좌', dir: '동쪽', spots: '성산일출봉, 우도' },
      south: { name: '서귀포', dir: '남쪽', spots: '중문, 천지연폭포' },
      west: { name: '애월·한림', dir: '서쪽', spots: '협재해변, 애월 카페거리' },
      center: { name: '한라산', dir: '가운데', spots: '영실, 1100고지' },
    },
  },

  share: {
    subtitle: '여행자들이 지금 보고 있는 하늘을 함께 나눠요',
    langTitle: '언어를 골라 주세요',
    langLead: '다음 화면에서 다시 바꿀 수 있어요.',
    langNext: '다음',
    gateTitle: '맑은 제주로 떠나는',
    gateOr: '또는',
    gateLead: '지금 제주에서 맑은 곳을 찾아보세요. 로그인하면 여행자들과 제보도 나눌 수 있어요.',
    gateSkip: '로그인 없이 둘러보기',
    gateChecking: '로그인하는 중이에요…',
    gateFailed: '로그인하지 못했어요. 다시 눌러 주세요.',
    note: '여기서 올린 제보는 닉네임과 함께 24시간 동안 다른 여행자에게도 보여요. 내 제보는 1시간 동안 내 추천에 반영돼요.',
    account: '제보 나누기 계정',
    prompt: '로그인하면 내 제보를 다른 여행자와 나눌 수 있어요',
    kakao: '카카오 로그인',
    consent: '만 14세 이상만 로그인할 수 있고, 로그인하면 아래 약관과 방침에 동의하게 돼요.',
    terms: '이용약관',
    privacy: '개인정보처리방침',
    nickname: '닉네임',
    nicknameHint: '다른 여행자에게 보이는 이름이에요. 실명은 쓰지 않는 게 좋아요.',
    nicknameFirst: '닉네임을 먼저 정해 주세요',
    save: '저장',
    cancel: '취소',
    changeNickname: '닉네임 바꾸기',
    logout: '로그아웃',
    leave: '회원 탈퇴',
    leaveWarning: '탈퇴하면 계정, 닉네임과 나눈 제보가 모두 지워지고 되돌릴 수 없어요.',
    leaveYes: '탈퇴하기',
    left: '탈퇴했어요. 나눈 제보도 모두 지웠어요.',
    posted: '제보 고마워요! 다른 여행자에게도 보여요.',
    onlyHere: '이 기기에만',
    flag: '신고',
    flagged: '신고했어요. 이 제보는 더 보이지 않아요.',
    dailyLimit: '하루에 나눌 수 있는 제보를 다 썼어요. 내일 다시 올려 주세요.',
    failed: '처리하지 못했어요. 잠시 뒤 다시 해 주세요.',
    loadFailed: '다른 여행자 제보를 불러오지 못했어요',
    signedIn: (name: string) => `${name} 님으로 로그인했어요`,
  },

  community: {
    title: '제주 날씨 제보',
    subtitle: '여행자들이 지금 보고 있는 하늘 · 제보하면 맑음 포인트가 쌓여요',
    demo: 'DEMO · 내 제보와 포인트는 이 기기에만 저장돼요. 다른 여행자 제보는 지금 날씨로 만든 예시예요.',
    points: '내 맑음 포인트',
    pointsValue: (n: number) => `${n}P`,
    redeem: (cost: number, off: number) => `${cost}P로 ${off}% 할인 쿠폰 받기`,
    redeemNeed: (left: number) => `${left}P 더 모으면 할인 쿠폰으로 바꿀 수 있어요`,
    vouchers: (n: number) => `할인 쿠폰 ${n}장 · 티켓 예매할 때 고를 수 있어요`,
    redeemed: '맑음 포인트 쿠폰을 받았어요! 할인 티켓 예매에서 쓸 수 있어요 🎟️',
    subtitleLocal: '지금 내가 본 하늘을 남기면 1시간 동안 내 추천에 바로 반영돼요',
    localNote: '내 제보는 이 기기에만 저장돼요. 다른 여행자와 제보를 나누는 기능은 준비 중이에요.',
    liveHintLocal: '최근 1시간 내 제보 · 누르면 그 권역 제보만 보여요',
    postedLocal: '제보 고마워요! 1시간 동안 추천에 반영할게요.',
    formTitle: '지금 하늘 제보하기',
    region: '권역',
    kindLegend: '지금 날씨',
    kinds: { sunny: '맑아요', cloudy: '흐려요', rain: '비 와요', wind: '바람 강해요' },
    noteLabel: '한 줄 메모 (선택)',
    notePlaceholder: '예: 해안도로 쪽은 해가 쨍해요',
    submit: (points: number) => `제보하고 +${points}P 받기`,
    submitNoPoints: '제보하기',
    posted: (points: number) => `제보 고마워요! +${points}P 적립됐어요 ☀️`,
    postedNoPoints: '제보 고마워요! 오늘 제보 포인트는 다 받았어요.',
    cooldown: (minutes: number) => `같은 권역은 ${minutes}분 뒤에 다시 제보할 수 있어요`,
    helpedToast: (points: number) => `도움돼요! +${points}P`,
    liveTitle: '권역별 실시간 제보',
    liveHint: '최근 1시간 여행자 제보 · 누르면 그 권역 제보만 보여요',
    liveCount: (n: number) => `제보 ${n}건`,
    liveNone: '제보 없음',
    official: (condition: string) => `관측 ${condition}`,
    feedTitle: '최근 제보',
    all: '전체',
    empty: '이 권역에는 아직 제보가 없어요. 첫 제보를 남겨 보세요!',
    justNow: '방금',
    mine: '내 제보',
    sample: '예시',
    helpful: '도움돼요',
    helpfulAria: (n: number, pressed: boolean) => `도움돼요 ${n}명${pressed ? ' · 눌렀어요' : ''}`,
    remove: '내 제보 지우기',
    you: '나',
    nicknames: ['귤 여행자', '올레꾼', '오름러버', '한라봉', '바당산책', '돌담길', '감귤라떼'],
    sampleNotes: {
      sunny: ['해가 쨍해요, 바다색이 예술이에요', '구름 걷히고 파란 하늘 나왔어요', '선글라스 필수! 산책하기 딱 좋아요'],
      cloudy: ['구름은 많은데 비는 안 와요', '흐리지만 걷기엔 괜찮아요', '하늘이 회색이라 사진은 조금 아쉬워요'],
      rain: ['빗방울 굵어졌어요, 우산 챙기세요', '비 와서 카페로 피신했어요 ☕', '도로가 젖어서 운전 조심하세요'],
      wind: ['바람이 엄청 세요, 모자 날아가요', '해안가는 파도가 높아요', '우산 쓰기 힘들 만큼 바람 불어요'],
    },
    rulesTitle: '맑음 포인트 받는 법',
    rules: {
      report: (points: number, cap: number) => `날씨 제보 +${points}P (하루 ${cap}번까지)`,
      helpful: (points: number, cap: number) => `다른 제보에 ‘도움돼요’ +${points}P (하루 ${cap}P까지)`,
      redeem: (cost: number, off: number) => `${cost}P를 할인 티켓 ${off}% 쿠폰으로 교환`,
    },
  },

  /** 날씨 정확도: 지금 하늘 바로 제보 */
  accuracy: {
    ask: (region: string) => `지금 ${region} 하늘이 앱과 다른가요?`,
    askHint: '눌러서 알려 주시면 1시간 동안 추천에 바로 반영해요',
    appShows: (condition: string) => `앱: ${condition}`,
    applied: (points: number) => (points > 0 ? `반영했어요! 추천을 다시 계산했어요 (+${points}P)` : '반영했어요! 추천을 다시 계산했어요'),
    usingReport: (kind: string, ago: string) => `내 제보 반영 중 · ${kind} · ${ago} (1시간 동안)`,
    usingGps: '내 위치(5km 격자)의 기상청 실황으로 보정했어요',
  },

  nav: {
    aria: '주요 화면',
    home: '홈 / 대피소',
    map: '제주 지도',
    cctv: '실시간 CCTV',
    tickets: '내 티켓',
    community: '커뮤니티',
    ai: 'AI 가이드',
  },

  /** 홈 화면 (TravelSafe 느낌의 인사·검색·사진 카드) */
  home: {
    headline1: '맑은 제주를',
    headline2: '찾아 떠나요 !',
    headlineNight1: '오늘 밤 제주,',
    headlineNight2: '어디로 갈까요 ?',
    searchPlaceholder: '관광지·날씨를 물어보세요',
    searchLabel: '도우미에게 물어보기',
    askButton: '묻기',
    spotsTitle: '지금 가기 좋은 관광지',
    spotsHint: '맑고 바람이 약한 곳부터',
    spotsHintNight: '해가 졌어요 · 밤에도 갈 수 있는 곳부터',
    showMore: '더 보기',
    showLess: '접기',
    categoryTitle: '분류 고르기',
    allCategories: '전체',
    destTitle: '오늘의 혼저맑음 추천',
    openMap: '지도에서 보기',
    photoCredits: '사진 출처',
    creditsIntro: '앱 사진은 위키미디어 공용의 자유 라이선스 사진을 줄여 쓴 것입니다. 사진을 누르면 원본과 라이선스를 볼 수 있어요.',
  },

  /** 🌙 밤 여행 모드 (야간 관광지) */
  night: {
    toggleAria: '여행 시간대',
    day: '낮 여행',
    night: '밤 여행',
    suggest: '저녁 시간이에요 🌙 밤 여행 모드로 야시장·야경 명소를 볼까요?',
    suggestOn: '밤 여행 켜기',
    suggestLater: '괜찮아요',
    title: '오늘 밤 제주 야간 관광',
    subtitle: (time: string) => `${time} 기준 · 영업 상태와 밤 날씨로 지금 가기 좋은 순서예요`,
    filterAll: '전체',
    categories: {
      market: '야시장',
      nightView: '야경 명소',
      lightPark: '빛 테마파크',
      stars: '별 관측',
    },
    status: {
      open: '영업중',
      closingSoon: (p: { time: string; minutes: number }) => `입장마감 임박 · ${p.time}까지 (${p.minutes}분 남음)`,
      beforeOpen: (time: string) => `영업 전 · ${time} 오픈`,
      closed: '오늘 영업 종료',
      always: '상시 개방',
    },
    lighting: (close: string) => `조명 ~${close}`,
    lastEntry: (time: string) => `입장 마감 ${time}`,
    alwaysOpen: '야외 · 시간 제한 없음',
    tags: {
      rainPick: '☔ 비 오는 밤 추천',
      rainIndoor: '☔ 우천 시 실내 추천',
      starGood: '✨ 별 보기 좋은 밤',
      starPoor: '☁️ 구름 많아 별 보기 어려움',
      windWarn: '💨 강풍 주의',
      freezeWarn: '🧊 영하 — 산간 도로 결빙 주의',
    },
    nightTemp: '밤 기온',
    feelsLike: (temp: number) => `체감 ${temp}°`,
    wind: '바람',
    cloud: '하늘',
    hoursNote: '운영 시간은 계절·요일·행사에 따라 바뀔 수 있어요. 가기 전에 공식 안내를 확인하세요.',
    hallasanNote: '한라산 탐방로는 야간 입산이 통제돼요. 한라산·산간에는 차로 가는 별 관측지만 보여 드려요.',
    regionTitle: (region: string) => `🌙 ${region} 밤 관광지`,
    regionHint: '지도에서 권역을 누르면 그 권역의 야간 관광지로 바뀌어요',
    regionEmpty: '이 권역에는 야간 관광지가 없어요',
    coords: 'GPS 좌표',
    empty: '이 분류에는 지금 보여 드릴 곳이 없어요',
    mapLegend: '야간 관광지 불빛',
  },

  /** PC에서 여는 폰 목업 화면 (PhoneShell) */
  shell: {
    intro: '휴대폰에 맞춰 만든 앱이라 PC에서는 폰 화면으로 보여 드려요. 화면 속 앱을 그대로 눌러 써 보세요.',
    screens: '화면 바로가기',
    device: '기기',
    pcView: 'PC 화면으로 보기',
    phoneView: '폰 화면으로 보기',
    phoneHint: '휴대폰에서 같은 주소를 열면 화면 가득 쓰고, 홈 화면에 앱처럼 설치할 수도 있어요.',
    frameTitle: (device: string) => `${device} 화면 속 앱`,
  },

  cctvTab: {
    title: '실시간 CCTV',
    hint: '미리보기는 받은 시각의 한 장면이에요. 누르면 영상이 열려요',
    regions: '권역 선택',
    all: '전체',
    near: (from: string) => `${from}에서 가까운 순 · 직선거리`,
    me: '내 위치',
    capturedAt: (time: string) => `${time} 화면`,
    coast: '해안',
    mountain: '산간·도로',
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
      night: '오늘 밤 비 안 맞고 놀 곳은?',
      sunny: '지금 제일 맑은 곳은 어디예요?',
      coastWind: '해변 바람은 얼마나 세요?',
      cctv: '추천 지역 CCTV 보여 줘',
    },
    greeting:
      '혼저옵서예! 지금 제주 어디가 맑은지 혼저맑음이 바로 알려드릴게요 ☀️ 지역별 날씨·바람, CCTV, 오늘 밤 갈 곳까지 글이나 음성으로 물어보세요.',
    /** 아래 답변 함수의 인자는 모두 이미 번역된 이름·날씨 표현입니다 */
    answers: {
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}: ${p.cond}, ${p.temp}°C (체감 ${p.feels}°C), 바람 ${p.wind}m/s, ${p.precip}.`,
      regionGood: '나들이하기 좋은 날씨예요 👍',
      regionCaution: '바람이 있으니 바람막이를 챙기세요.',
      regionCautionWet: '비가 오거나 올 수 있으니 우산을 챙기세요.',
      regionAvoid: '야외 관광은 피하고 실내 위주로 다니세요.',
      regionCold: '추우니 따뜻하게 입으세요. 산간 도로와 탐방로는 얼어 있을 수 있어요 🧊',
      hikeNote: '이 앱은 탐방로 통제 여부를 알 수 없어요. 출발 전에 한라산국립공원 등 공식 안내를 꼭 확인하세요.',
      ferryNote: '배 운항 여부는 이 앱에서 알 수 없어요. 출발 전에 선착장이나 선사에 확인하세요.',
      indoorPicks: (list: string) => `실내 공간이 있는 관광지예요: ${list}. 야외 구간이 있는 곳도 있으니 옷을 챙기세요.`,
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `해변 중 바람이 가장 센 곳은 ${으로(p.spot)} ${p.wind}m/s예요 (${p.verdict}).`,
      coastCalm: (p: { spot: string; wind: number }) => `가장 잔잔한 해변은 ${p.spot}(${p.wind}m/s)이에요.`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.name}의 해변 ${은는(p.spot)} 바람 ${p.wind}m/s예요 (${p.verdict}).`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${은는(p.name)} 지금 ${p.dir} ${p.wind}m/s가 불어요.`,
      rainWhere: (names: string) => `지금 비·눈이 오는 곳: ${names}.`,
      noRain: '지금 섬 안에 비가 오는 곳은 없어요 🙌',
      /** 내일·모레 예보 답변 */
      forecast: {
        when: {
          tomorrow: { all: '내일', morning: '내일 오전', afternoon: '내일 오후', evening: '내일 저녁' },
          dayAfter: { all: '모레', morning: '모레 오전', afternoon: '모레 오후', evening: '모레 저녁' },
        },
        line: (p: { when: string; name: string; sky: string; min: number; max: number; pop: number; wind: number }) =>
          `${p.when} ${p.name} 예보: ${p.sky}, ${p.min}~${p.max}°C, 강수확률 최대 ${p.pop}%, 바람 최대 ${p.wind}m/s.`,
        wet: (p: { kind: string; from: number; to: number }) =>
          `${p.from === p.to ? `${p.from}시쯤` : `${p.from}시~${p.to}시 사이`} ${p.kind} 예보가 있어요 ☔ 우산을 챙기세요.`,
        maybe: '비가 올 가능성이 높으니 우산을 챙기세요 ☔',
        dry: '비 소식은 없어요 🙌',
        island: (when: string, list: string) => `${when} 제주 예보: ${list}`,
        loading: '기상청 예보를 확인하고 있어요…',
        failed: '지금은 예보를 불러오지 못했어요. 잠시 뒤 다시 물어봐 주세요.',
        later: '예보는 내일과 모레까지만 알려드릴 수 있어요. "내일 오전 성산 비 와?"처럼 물어보세요.',
      },
      nightPicks: (list: string) => `오늘 밤 추천 🌙 ${list}`,
      nightRainPicks: (list: string) => `비가 오는 곳이 있어서 비 걱정 없는 곳 위주로 골랐어요 ☔ ${list}`,
      nightNone: '지금은 문을 연 야간 관광지가 없어요. 내일 저녁에 다시 물어봐 주세요 🌙',
      helpNight: '밤에는 "오늘 밤 비 안 맞고 놀 곳은?"처럼 물어보세요 🌙',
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
