import type { RegionId } from '../types/weather';
import type { Lang } from '../i18n/types';
import type { LatLng } from './jeju';

/**
 * 🌙 밤 여행 모드 — 6개 권역별 야간 관광지 (지도에서 권역을 고르면 그 권역 목록이 나옵니다)
 *
 * ⚠️ 운영 시간은 기획서(사용자 제공) 기준이며 계절·요일·행사에 따라 바뀔 수 있습니다. 화면에도 이 안내를 함께 보여 줍니다.
 * 좌표는 카카오맵 길찾기 목적지로 씁니다. 기획서 좌표를 OpenStreetMap과 대조했고,
 * 크게 어긋난 곳(제주허브동산·선운정사)은 OpenStreetMap 위치로 바꿨습니다. OSM에 없는 곳(제주불빛정원·루나폴)은 기획서 그대로.
 * 한라산 탐방로는 야간 입산이 통제되어, 한라산·산간은 차로 가는 별 관측지만 둡니다.
 */

export type NightCategory = 'market' | 'nightView' | 'lightPark' | 'stars';

export interface NightHours {
  /** 'HH:MM' (KST) */
  open: string;
  /** 'HH:MM', 자정은 '24:00' */
  close: string;
  /** 입장 마감 (없으면 close) */
  lastEntry?: string;
  /** 시간이 ‘조명 켜지는 시간’이면 true (야경 명소) */
  lighting?: boolean;
}

export interface NightSpot {
  id: string;
  regionId: RegionId;
  category: NightCategory;
  /** null: 상시 개방(야외) */
  hours: NightHours | null;
  /** 지붕·실내라 비가 와도 괜찮은 곳 */
  covered: boolean;
  /** 바닷가·다리처럼 바람을 그대로 맞는 곳 */
  windExposed: boolean;
  /** 고지대 도로라 기온이 영하면 길이 얼 수 있는 곳 (1100고지) */
  freezeRisk?: boolean;
  /** [위도, 경도] — 지도 빛 점과 카카오맵 길찾기 목적지 */
  position: LatLng;
  name: Record<Lang, string>;
  note: Record<Lang, string>;
}

export const NIGHT_SPOTS: readonly NightSpot[] = [
  /* ── 제주시권 ── */
  {
    id: 'dongmun-night-market',
    regionId: 'jeju-city',
    category: 'market',
    hours: { open: '18:00', close: '24:00' },
    covered: true,
    windExposed: false,
    position: [33.5121, 126.5283],
    name: {
      ko: '동문재래시장 야시장',
      en: 'Dongmun Market Night Market',
      vi: 'Chợ đêm Dongmun',
      zh: '东门传统市场夜市',
      ja: '東門在来市場 夜市',
      ru: 'Ночной рынок Тонмун',
    },
    note: {
      ko: '실내·아케이드 시장 — 비 오는 밤 추천',
      en: 'Indoor arcade market — great on rainy nights',
      vi: 'Chợ có mái che — hợp đêm mưa',
      zh: '室内拱廊市场，雨夜推荐',
      ja: '屋根付きアーケード市場 — 雨の夜におすすめ',
      ru: 'Крытый рынок — хорош в дождливую ночь',
    },
  },
  {
    id: 'arboretum-night-market',
    regionId: 'jeju-city',
    category: 'market',
    hours: { open: '18:00', close: '22:00' },
    covered: false,
    windExposed: false,
    position: [33.4706, 126.4892],
    name: {
      ko: '수목원길 야시장',
      en: 'Sumogwon-gil Night Market',
      vi: 'Chợ đêm Sumogwon-gil',
      zh: '树木园路夜市',
      ja: '樹木園通り夜市',
      ru: 'Ночной рынок Сумогвон-гиль',
    },
    note: {
      ko: '야외 푸드트럭 야시장 — 비 없는 밤에 추천',
      en: 'Open-air food-truck market — best on dry nights',
      vi: 'Chợ xe đồ ăn ngoài trời — hợp đêm khô ráo',
      zh: '露天美食车夜市，适合不下雨的夜晚',
      ja: '屋外のキッチンカー夜市 — 雨のない夜に',
      ru: 'Фудтраки под открытым небом — в сухую ночь',
    },
  },
  {
    id: 'yongyeon-sanjicheon',
    regionId: 'jeju-city',
    category: 'nightView',
    hours: { open: '18:00', close: '22:00', lighting: true },
    covered: false,
    windExposed: true,
    position: [33.5152, 126.5146],
    name: {
      ko: '용연구름다리 야경',
      en: 'Yongyeon Cloud Bridge at night',
      vi: 'Cầu mây Yongyeon về đêm',
      zh: '龙渊云桥夜景',
      ja: '龍淵雲橋の夜景',
      ru: 'Мост Йонъён ночью',
    },
    note: {
      ko: '조명 켜진 출렁다리와 해안 야경 산책',
      en: 'Lit suspension bridge and a seaside night walk',
      vi: 'Cầu treo lên đèn và dạo biển đêm',
      zh: '灯光吊桥与海边夜景散步',
      ja: 'ライトアップされた吊り橋と海辺の夜景散歩',
      ru: 'Подсвеченный подвесной мост и прогулка у моря',
    },
  },

  /* ── 애월·한림 ── */
  {
    id: 'jeju-light-garden',
    regionId: 'aewol-hallim',
    category: 'lightPark',
    hours: { open: '17:00', close: '24:00' },
    covered: false,
    windExposed: false,
    position: [33.4414, 126.4258],
    name: {
      ko: '제주불빛정원',
      en: 'Jeju Light Garden',
      vi: 'Vườn ánh sáng Jeju',
      zh: '济州灯光庭园',
      ja: '済州プルビッ庭園',
      ru: 'Сад огней Чеджу',
    },
    note: {
      ko: '정원 전체가 LED 조명으로 물드는 빛 테마파크',
      en: 'A garden theme park lit up with LED installations',
      vi: 'Khu vườn chủ đề rực rỡ đèn LED',
      zh: '整座庭园被LED灯光点亮的灯光主题公园',
      ja: '庭園全体がLEDで彩られる光のテーマパーク',
      ru: 'Тематический сад с LED-инсталляциями',
    },
  },
  {
    id: 'seonunjeongsa',
    regionId: 'aewol-hallim',
    category: 'nightView',
    hours: { open: '18:00', close: '22:00', lighting: true },
    covered: false,
    windExposed: false,
    position: [33.4294, 126.3071],
    name: {
      ko: '선운정사 야간조명',
      en: 'Seonunjeongsa Temple night lights',
      vi: 'Chùa Seonunjeongsa lên đèn',
      zh: '禅云精舍夜间灯光',
      ja: '禅雲精舎のライトアップ',
      ru: 'Храм Сонунджонса в ночной подсветке',
    },
    note: {
      ko: '연꽃 LED가 연못에 비치는 조용한 사찰 야경',
      en: 'Quiet temple with lotus LED lights reflected in the pond',
      vi: 'Chùa yên tĩnh, đèn LED hoa sen phản chiếu mặt hồ',
      zh: '莲花LED倒映池中的静谧寺院夜景',
      ja: '蓮のLEDが池に映る静かなお寺の夜景',
      ru: 'Тихий храм, LED-лотосы отражаются в пруду',
    },
  },
  {
    id: 'handam-night',
    regionId: 'aewol-hallim',
    category: 'nightView',
    hours: null,
    covered: false,
    windExposed: true,
    position: [33.4616, 126.3113],
    name: {
      ko: '한담해안산책로 밤바다',
      en: 'Handam Coastal Walk by night',
      vi: 'Biển đêm đường dạo ven biển Handam',
      zh: '涵潭海岸步道夜海',
      ja: '涵潭海岸散策路の夜の海',
      ru: 'Ночное море на тропе Хандам',
    },
    note: {
      ko: '오션뷰 야간 카페 거리와 밤바다 산책',
      en: 'Ocean-view cafés open late and a night-sea stroll',
      vi: 'Phố cà phê view biển mở khuya và dạo biển đêm',
      zh: '海景夜间咖啡街与夜海散步',
      ja: 'オーシャンビューの夜カフェ通りと夜の海散歩',
      ru: 'Кафе с видом на море и прогулка у ночного моря',
    },
  },

  /* ── 성산·구좌 ── */
  {
    id: 'seongsan-port',
    regionId: 'seongsan-gujwa',
    category: 'nightView',
    hours: null,
    covered: false,
    windExposed: true,
    position: [33.4733, 126.9333],
    name: {
      ko: '성산항 & 일출봉 야경',
      en: 'Seongsan Port & Ilchulbong at night',
      vi: 'Cảng Seongsan & núi Ilchulbong về đêm',
      zh: '城山港 & 日出峰夜景',
      ja: '城山港 & 日出峰の夜景',
      ru: 'Порт Сонсан и Ильчхульбон ночью',
    },
    note: {
      ko: '일출봉 실루엣과 밤바다 — 바람이 강한 날은 강풍 주의가 떠요',
      en: 'Ilchulbong silhouette over the night sea — strong-wind alerts shown',
      vi: 'Bóng núi Ilchulbong trên biển đêm — có cảnh báo gió mạnh',
      zh: '日出峰剪影与夜海，风大时会显示强风提醒',
      ja: '日出峰のシルエットと夜の海 — 強風時は注意表示',
      ru: 'Силуэт Ильчхульбон над ночным морем — с предупреждением о ветре',
    },
  },
  {
    id: 'woljeong-night',
    regionId: 'seongsan-gujwa',
    category: 'nightView',
    hours: { open: '18:00', close: '22:00', lighting: true },
    covered: false,
    windExposed: true,
    position: [33.5562, 126.7958],
    name: {
      ko: '월정리 해변 밤거리',
      en: 'Woljeong-ri Beach at night',
      vi: 'Phố đêm bãi biển Woljeong-ri',
      zh: '月汀里海边夜街',
      ja: '月汀里ビーチの夜の街',
      ru: 'Ночная улица у пляжа Вольджон',
    },
    note: {
      ko: '불 켜진 해변 카페 거리를 따라 걷는 밤 산책',
      en: 'Night stroll along the lit-up beachfront café street',
      vi: 'Dạo đêm dọc phố cà phê ven biển lên đèn',
      zh: '沿着灯火通明的海边咖啡街夜间散步',
      ja: '灯りのともる海辺のカフェ通りを夜散歩',
      ru: 'Вечерняя прогулка вдоль освещённых кафе на пляже',
    },
  },

  /* ── 서귀포·중문 ── */
  {
    id: 'cheonjiyeon-night',
    regionId: 'seogwipo-jungmun',
    category: 'nightView',
    hours: { open: '09:00', close: '22:00', lastEntry: '21:20' },
    covered: false,
    windExposed: false,
    position: [33.2468, 126.5544],
    name: {
      ko: '천지연폭포 야간개장',
      en: 'Cheonjiyeon Falls (night opening)',
      vi: 'Thác Cheonjiyeon (mở cửa ban đêm)',
      zh: '天地渊瀑布 夜间开放',
      ja: '天地淵の滝 夜間開放',
      ru: 'Водопад Чхонджиён (вечернее открытие)',
    },
    note: {
      ko: '조명 켜진 계곡 산책로 끝 야간 폭포 — 입장 마감 21:20',
      en: 'Lit gorge path ending at the floodlit falls — last entry 21:20',
      vi: 'Lối đi lên đèn dẫn tới thác chiếu sáng — vào cửa cuối 21:20',
      zh: '灯光峡谷步道尽头的夜间瀑布，最晚入场21:20',
      ja: 'ライトアップされた渓谷の道の先に夜の滝 — 最終入場21:20',
      ru: 'Подсвеченная тропа к водопаду — вход до 21:20',
    },
  },
  {
    id: 'saeyeongyo',
    regionId: 'seogwipo-jungmun',
    category: 'nightView',
    hours: { open: '18:00', close: '22:00', lighting: true },
    covered: false,
    windExposed: true,
    position: [33.2375, 126.5612],
    name: {
      ko: '새연교 & 음악분수',
      en: 'Saeyeongyo Bridge & music fountain',
      vi: 'Cầu Saeyeongyo & đài phun nước nhạc',
      zh: '新缘桥 & 音乐喷泉',
      ja: 'セヨン橋 & 音楽噴水',
      ru: 'Мост Сэёнгё и музыкальный фонтан',
    },
    note: {
      ko: '서귀포항 야경과 조명 다리 — 바닷바람 주의',
      en: 'Seogwipo port night view from a lit bridge — sea wind',
      vi: 'Cảnh đêm cảng Seogwipo từ cây cầu lên đèn — gió biển',
      zh: '灯光桥上看西归浦港夜景，注意海风',
      ja: 'ライトアップ橋から西帰浦港の夜景 — 海風に注意',
      ru: 'Ночной порт Согвипхо с подсвеченного моста — ветер с моря',
    },
  },
  {
    id: 'olle-market',
    regionId: 'seogwipo-jungmun',
    category: 'market',
    hours: { open: '16:30', close: '23:00' },
    covered: true,
    windExposed: false,
    position: [33.2496, 126.5638],
    name: {
      ko: '서귀포 매일올레시장',
      en: 'Seogwipo Maeil Olle Market',
      vi: 'Chợ Maeil Olle Seogwipo',
      zh: '西归浦每日偶来市场',
      ja: '西帰浦毎日オルレ市場',
      ru: 'Рынок Мэиль Олле в Согвипхо',
    },
    note: {
      ko: '실내·아케이드 시장 — 비 오는 밤 추천',
      en: 'Covered arcade market — great on rainy nights',
      vi: 'Chợ có mái che — hợp đêm mưa',
      zh: '有顶棚的拱廊市场，雨夜推荐',
      ja: '屋根付きアーケード市場 — 雨の夜におすすめ',
      ru: 'Крытый рынок — хорош в дождливую ночь',
    },
  },
  {
    id: 'lunafall',
    regionId: 'seogwipo-jungmun',
    category: 'lightPark',
    hours: { open: '20:30', close: '24:00' },
    covered: false,
    windExposed: false,
    position: [33.2797, 126.3986],
    name: {
      ko: '루나폴',
      en: 'Lunafall',
      vi: 'Lunafall',
      zh: 'Lunafall 月光秀',
      ja: 'ルナフォール',
      ru: 'Lunafall',
    },
    note: {
      ko: '숲속을 걷는 나이트 디지털 테마파크',
      en: 'Night-time digital theme park in a forest',
      vi: 'Công viên chủ đề kỹ thuật số ban đêm trong rừng',
      zh: '森林中的夜间数字主题公园',
      ja: '森を歩くナイトデジタルテーマパーク',
      ru: 'Ночной цифровой тематический парк в лесу',
    },
  },

  /* ── 표선·남원 ── */
  {
    id: 'herb-dongsan',
    regionId: 'pyoseon-namwon',
    category: 'lightPark',
    hours: { open: '09:00', close: '22:00' },
    covered: false,
    windExposed: false,
    position: [33.3297, 126.815],
    name: {
      ko: '제주허브동산 별빛놀이',
      en: 'Jeju Herb Dongsan starlight garden',
      vi: 'Vườn thảo mộc Jeju Herb Dongsan (đèn đêm)',
      zh: '济州香草东山 星光游园',
      ja: '済州ハーブ東山 星明かりの庭',
      ru: 'Сад трав Херб Тонсан — вечерние огни',
    },
    note: {
      ko: '미디어파사드와 조명으로 빛나는 야간 정원',
      en: 'Night garden glowing with media façades and lights',
      vi: 'Vườn đêm rực rỡ màn chiếu media façade và đèn',
      zh: '媒体立面与灯光点亮的夜间花园',
      ja: 'メディアファサードと灯りで輝く夜の庭',
      ru: 'Ночной сад с медиафасадами и огнями',
    },
  },
  {
    id: 'lumiverse',
    regionId: 'pyoseon-namwon',
    category: 'lightPark',
    hours: { open: '19:00', close: '23:00' },
    covered: false,
    windExposed: false,
    position: [33.3219, 126.8422],
    name: {
      ko: '빛의섬 루미버스',
      en: 'Island of Light Lumiverse',
      vi: 'Đảo ánh sáng Lumiverse',
      zh: '光之岛 Lumiverse',
      ja: '光の島 ルミバース',
      ru: 'Остров света Lumiverse',
    },
    note: {
      ko: '제주민속촌 야간 개장 빛 테마파크',
      en: 'Light theme park — Jeju Folk Village night opening',
      vi: 'Công viên ánh sáng — Làng dân gian Jeju mở cửa đêm',
      zh: '济州民俗村夜间开放的灯光主题公园',
      ja: '済州民俗村の夜間開放 光のテーマパーク',
      ru: 'Парк света — вечернее открытие Фольклорной деревни',
    },
  },

  /* ── 한라산·산간 (탐방로 대신 차로 가는 별 관측지) ── */
  {
    id: 'byeolbit-nuri',
    regionId: 'hallasan',
    category: 'stars',
    hours: { open: '14:00', close: '22:00' },
    covered: false,
    windExposed: false,
    position: [33.4437, 126.5484],
    name: {
      ko: '제주별빛누리공원',
      en: 'Jeju Byeolbit Nuri Park (observatory)',
      vi: 'Công viên Byeolbit Nuri Jeju (đài thiên văn)',
      zh: '济州星光公园（天文台）',
      ja: '済州星光ヌリ公園（天文台）',
      ru: 'Парк Пёльбит Нури (обсерватория)',
    },
    note: {
      ko: '천문대 공원 — 맑은 밤 별 관측 추천',
      en: 'Observatory park — best for stargazing on clear nights',
      vi: 'Công viên đài thiên văn — nên ngắm sao đêm trời quang',
      zh: '天文台公园，晴朗夜晚推荐观星',
      ja: '天文台のある公園 — 晴れた夜の星空観測に',
      ru: 'Парк с обсерваторией — для звёзд в ясную ночь',
    },
  },
  {
    id: 'gosi-1100-stars',
    regionId: 'hallasan',
    category: 'stars',
    hours: null,
    covered: false,
    windExposed: true,
    freezeRisk: true,
    position: [33.3578, 126.4628],
    name: {
      ko: '1100고지 은하수 스팟',
      en: '1100 Highland Milky Way spot',
      vi: 'Điểm ngắm Ngân Hà 1100 Highland',
      zh: '1100高地 银河观测点',
      ja: '1100高地 天の川スポット',
      ru: 'Плато 1100 — место для Млечного Пути',
    },
    note: {
      ko: '구름이 적고 기온이 영하가 아닐 때 추천 (산간 도로)',
      en: 'Go when skies are clear and it is above freezing (mountain road)',
      vi: 'Nên đi khi ít mây và nhiệt độ trên 0°C (đường núi)',
      zh: '云少且气温高于零度时推荐（山区道路）',
      ja: '雲が少なく氷点下でない夜に（山間道路）',
      ru: 'Ехать, когда ясно и выше нуля (горная дорога)',
    },
  },
];

export const NIGHT_SPOT_BY_ID: Record<string, NightSpot> = Object.fromEntries(NIGHT_SPOTS.map((spot) => [spot.id, spot]));

export const nightSpotsIn = (regionId: RegionId): NightSpot[] => NIGHT_SPOTS.filter((spot) => spot.regionId === regionId);
