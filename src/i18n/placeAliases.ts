import type { RegionId } from '../types/weather';
import { REGIONS, SPOT_BY_ID } from '../data/jeju';
import { JEJU_CCTVS } from '../data/jejuCctv';
import { MESSAGES } from './messages';

/**
 * 다국어 지명 매처 (Place Alias Matcher)
 *
 * 음성 인식 결과는 언어마다 지명을 제각각으로 받아 적습니다.
 * "Sơn San", "城山", "ソンサン", "Сонсан" 모두 성산·구좌 권역으로 알아듣도록
 * ① 6개 언어 사전의 공식 표기 ② 발음대로 적은 별칭을 한 색인에 모아 두고,
 * 입력을 정규화한 뒤 가장 긴 별칭부터 찾습니다.
 */

export interface PlaceMatch {
  regionId: RegionId;
  /** 관광지 이름으로 찾았을 때만 */
  spotId?: string;
  /** 정규화된 일치 문자열 (의도 판별에서 지명 부분을 지울 때 씀) */
  alias: string;
}

/** 소리 나는 대로 적은 별칭 · 한자 이표기 · 흔한 줄임말 */
const PHONETIC_ALIASES: Record<RegionId, string[]> = {
  'jeju-city': [
    '제주시', '제주 시내', '제주시내', '시내', '탑동', '공항', '제주공항',
    'jeju city', 'jeju-si', 'jejusi', 'cheju city', 'jeju downtown', 'jeju airport',
    'thành phố jeju', 'tp jeju', 'thành phố tế châu', 'tế châu thị', 'che ju si',
    '济州市', '濟州市', '济州机场', '济州市区',
    '済州市', 'チェジュ市', 'チェジュシ', 'チェジュ空港',
    'город чеджу', 'чеджу-си', 'чеджуси', 'город чечжу', 'аэропорт чеджу',
  ],
  'aewol-hallim': [
    '애월', '한림', '협재', '금능', '애월읍', '한림읍',
    'aewol', 'ae wol', 'hallim', 'han lim', 'hyeopjae', 'hyupjae',
    'nhai nguyệt', 'gia nguyệt', 'ai nguyệt', 'hàn lâm', 'e uôn', 'ê uôn', 'a uôn', 'ha lim',
    '涯月', '翰林', '挟才', '狭才', '协才',
    'エウォル', 'エウォル邑', 'ハンリム', 'ヒョプチェ',
    'эволь', 'эвол', 'эвель', 'халлим', 'халим', 'хёпчже',
  ],
  'seongsan-gujwa': [
    '성산', '구좌', '성산일출봉', '일출봉', '세화', '김녕', '월정리', '종달리',
    'seongsan', 'sungsan', 'seong san', 'song san', 'gujwa', 'gu jwa', 'ilchulbong', 'sunrise peak',
    'sơn san', 'son san', 'xơn xan', 'thành sơn', 'thanh son', 'cựu tả', 'cưu tả', 'gu chua',
    '城山', '城山日出峰', '日出峰', '旧左', '舊左',
    'ソンサン', 'ソンサン日出峰', 'クジャ', '城山日出峰',
    'сонсан', 'сонсан ильчхульбон', 'сонгсан', 'сонсань', 'куджва', 'кучва', 'гуджва',
  ],
  'seogwipo-jungmun': [
    '서귀포', '중문', '서귀포시', '중문관광단지',
    'seogwipo', 'sogwipo', 'seoguipo', 'seo gwi po', 'jungmun', 'chungmun', 'jung mun',
    'tây quy phố', 'tây qui phố', 'xơ quy pô', 'sơ quy pô', 'trung văn', 'chung mun',
    '西归浦', '西歸浦', '中文旅游区', '中文观光园区',
    '西帰浦', 'ソギポ', 'ソグィポ', 'チュンムン', '中文観光団地',
    'согвипхо', 'согвипо', 'согвипхо', 'согуипхо', 'чунмун', 'чунгмун', 'джунмун',
  ],
  'pyoseon-namwon': [
    '표선', '남원', '표선면', '남원읍', '위미', '쇠소깍',
    'pyoseon', 'pyo seon', 'pyosun', 'namwon', 'nam won',
    'biểu thiện', 'bieu thien', 'pi-ô-xơn', 'pyô xơn', 'nam nguyên', 'nam uôn',
    '表善', '南元',
    'ピョソン', 'ナムウォン',
    'пхёсон', 'пхесон', 'пёсон', 'пьосон', 'намвон', 'намуон',
  ],
  hallasan: [
    '한라산', '한라', '산간', '백록담', '윗세오름', '영실', '성판악', '1100고지',
    'hallasan', 'halla', 'halla mountain', 'mount halla', 'mt halla', 'baengnokdam', 'yeongsil',
    'hán nã sơn', 'hán na sơn', 'hán la sơn', 'núi halla', 'núi hallasan', 'ha la san',
    '汉拿山', '漢拿山', '漢拏山', '汉挐山', '白鹿潭',
    'ハルラサン', 'ハンラサン', '漢拏山', '白鹿潭',
    'халласан', 'халла', 'гора халла', 'халлясан', 'ханласан', 'пэннокдам',
  ],
};

/** 우도는 성산·구좌 권역에 속합니다 */
const UDO_ALIASES = ['우도', 'udo', 'u do', 'đảo udo', 'ngưu đảo', '牛岛', '牛島', 'ウド', 'удо', 'остров удо'];

/**
 * 비교용 정규화:
 * NFKC(전각·호환 문자 통일) → 소문자 → NFD 후 라틴·키릴 결합 부호만 제거(ơ→o, ё→е, й→и)
 * → đ→d → NFC로 다시 조합(한글·가나 보존) → 공백·문장부호 제거
 */
export function normalizePlaceText(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .normalize('NFC')
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

interface AliasEntry {
  alias: string;
  regionId: RegionId;
  spotId?: string;
}

let index: AliasEntry[] | null = null;

/** 너무 짧은 라틴 별칭은 다른 낱말 속에 우연히 들어 있을 수 있어 뺍니다 */
function usable(alias: string): boolean {
  if (!alias) return false;
  const latinOrCyrillic = /^[\p{Script=Latin}\p{Script=Cyrillic}\d]+$/u.test(alias);
  return latinOrCyrillic ? alias.length >= 3 : alias.length >= 2;
}

function buildIndex(): AliasEntry[] {
  const seen = new Map<string, AliasEntry>();
  const add = (raw: string, regionId: RegionId, spotId?: string) => {
    const alias = normalizePlaceText(raw);
    // 같은 별칭이 겹치면 권역 이름을 관광지 이름보다 우선합니다
    if (!usable(alias) || (seen.has(alias) && !seen.get(alias)!.spotId)) return;
    seen.set(alias, { alias, regionId, spotId });
  };

  for (const messages of Object.values(MESSAGES)) {
    const { places } = messages;
    for (const [spotId, spot] of Object.entries(places.spots)) {
      const regionId = SPOT_BY_ID[spotId]?.regionId;
      if (regionId) add(spot.name, regionId, spotId);
    }
    for (const cctv of JEJU_CCTVS) {
      const name = places.cctvs[cctv.id];
      if (name) add(name, cctv.regionId);
    }
    add(places.udo, 'seongsan-gujwa');
    for (const region of REGIONS) {
      const text = places.regions[region.id];
      if (!text) continue;
      add(text.name, region.id);
      // "애월·한림" → "애월", "한림" 따로도 알아듣기
      for (const part of text.name.split(/[·・/,，、]/)) add(part, region.id);
    }
  }
  for (const region of REGIONS) {
    for (const alias of PHONETIC_ALIASES[region.id]) add(alias, region.id);
  }
  for (const alias of UDO_ALIASES) add(alias, 'seongsan-gujwa');

  // 가장 긴 별칭이 먼저 오도록 정렬 → "城山日出峰"이 "城山"보다, "한라산"이 "한라"보다 먼저 맞음
  return [...seen.values()].sort((a, b) => b.alias.length - a.alias.length);
}

/** 문장 속에서 제주 지명을 찾아 권역(필요하면 관광지)으로 돌려줍니다 */
export function matchPlace(text: string): PlaceMatch | null {
  const normalized = normalizePlaceText(text);
  if (!normalized) return null;
  index ??= buildIndex();
  const hit = index.find((entry) => normalized.includes(entry.alias));
  return hit ? { regionId: hit.regionId, spotId: hit.spotId, alias: hit.alias } : null;
}
