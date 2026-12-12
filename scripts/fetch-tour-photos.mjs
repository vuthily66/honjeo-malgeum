/**
 * 한국관광공사 TourAPI(국문 관광정보 서비스 KorService2)에서 관광지 사진 후보를 찾습니다.
 * 공공누리 제1유형(출처표시만 하면 상업적 이용·변경 가능, cpyrhtDivCd = Type1) 사진만 남깁니다.
 *
 * 준비: 공공데이터포털에서 ‘한국관광공사_국문 관광정보 서비스_GW’ 활용신청 → 일반 인증키(Decoding)를
 *       프로젝트 루트 .env 에 TOUR_API_KEY=... 로 적기 (커밋되지 않음, 앱 화면 코드에는 들어가지 않음)
 *
 *   node scripts/fetch-tour-photos.mjs search [출력폴더]
 *     → 출력폴더/candidates.json, contact.html (후보 썸네일 모아 보기)
 *
 * 사진 고르기·내려받기·줄이기는 candidates.json 을 보고 따로 합니다.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = 'https://apis.data.go.kr/B551011/KorService2';
const JEJU = '50'; // 법정동 시도 코드: 제주특별자치도

/** 앱의 사진 키 → 찾아볼 검색어(앞에서부터) */
export const TARGETS = {
  // 권역 대표 사진: 관광지 카드와 겹치지 않는 풍경으로
  'region:jeju-city': ['용연계곡', '도두봉', '삼양해수욕장'],
  'region:aewol-hallim': ['곽지해수욕장', '애월해안도로', '금능해수욕장'],
  'region:seongsan-gujwa': ['광치기해변', '세화해변', '함덕해수욕장'],
  'region:seogwipo-jungmun': ['외돌개', '산방산', '정방폭포'],
  'region:pyoseon-namwon': ['쇠소깍', '남원큰엉', '위미동백나무군락'],
  'region:hallasan': ['한라산국립공원', '백록담', '윗세오름'],
  // 관광지
  'spot:yongduam': ['용두암'],
  'spot:iho-teu': ['이호테우해수욕장', '이호테우해변'],
  'spot:dongmun-market': ['제주 동문재래시장', '동문재래시장'],
  'spot:saryeoni': ['사려니숲길'],
  'spot:halla-arboretum': ['한라수목원'],
  'spot:hyeopjae': ['협재해수욕장'],
  'spot:handam': ['한담해안산책로'],
  'spot:saebyeol-oreum': ['새별오름'],
  'spot:geum-oreum': ['금오름'],
  'spot:hallim-park': ['한림공원'],
  'spot:seongsan-ilchulbong': ['성산일출봉'],
  'spot:seopjikoji': ['섭지코지'],
  'spot:woljeong': ['월정리해변', '월정리해수욕장'],
  'spot:bijarim': ['비자림'],
  'spot:udo': ['우도', '우도 서빈백사'],
  'spot:jungmun-saekdal': ['중문색달해수욕장', '중문색달해변'],
  'spot:cheonjiyeon': ['천지연폭포'],
  'spot:jusangjeolli': ['대포주상절리', '주상절리대'],
  'spot:yongmeori': ['용머리해안'],
  'spot:camellia-hill': ['카멜리아힐'],
  'spot:pyoseon-beach': ['표선해수욕장', '표선해비치해변'],
  'spot:seongeup': ['성읍민속마을', '제주 성읍마을'],
  'spot:hueree': ['휴애리자연생활공원', '휴애리'],
  'spot:keuneong': ['큰엉해안경승지', '남원큰엉'],
  'spot:jeju-folk-village': ['제주민속촌'],
  'spot:eorimok': ['어리목탐방로', '한라산 어리목'],
  'spot:yeongsil': ['영실탐방로', '한라산 영실'],
  'spot:gosi-1100': ['1100고지 습지', '1100고지'],
  'spot:ecoland': ['에코랜드', '에코랜드 테마파크'],
  'spot:seongpanak': ['성판악탐방로', '한라산 성판악'],
  // 밤 관광지 (밤 사진이 없으면 고르지 않음 → 앱이 권역 사진을 어둡게 씀)
  'night:dongmun-night-market': ['동문재래시장 야시장', '동문재래시장'],
  'night:arboretum-night-market': ['수목원길 야시장', '수목원길야시장'],
  'night:yongyeon-sanjicheon': ['용연구름다리', '산지천'],
  'night:byeolbit-nuri': ['제주별빛누리공원', '별빛누리공원'],
  'night:jeju-light-garden': ['제주불빛정원'],
  'night:seonunjeongsa': ['선운정사'],
  'night:cheonjiyeon-night': ['천지연폭포'],
  'night:saeyeongyo': ['새연교'],
  'night:olle-market': ['서귀포매일올레시장', '서귀포 매일올레시장'],
  'night:lunafall': ['루나폴'],
  'night:herb-dongsan': ['제주허브동산'],
  'night:lumiverse': ['빛의섬 루미버스', '루미버스'],
  'night:seongsan-gwangchigi': ['광치기해변', '성산항'],
};

function serviceKey() {
  const envFile = join(import.meta.dirname, '..', '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const raw = process.env.TOUR_API_KEY?.trim();
  if (!raw) {
    console.error('TOUR_API_KEY 가 없습니다. .env 에 공공데이터포털 일반 인증키(Decoding)를 넣어 주세요.');
    process.exit(1);
  }
  // Encoding 키(%2B 등)를 넣었어도 한 번 풀어서 이중 인코딩을 막음
  return raw.includes('%') ? decodeURIComponent(raw) : raw;
}

async function call(op, params) {
  const url = new URL(`${BASE}/${op}`);
  const all = { serviceKey: KEY, MobileOS: 'ETC', MobileApp: 'JejuWeatherEscape', _type: 'json', numOfRows: '20', pageNo: '1', ...params };
  for (const [k, v] of Object.entries(all)) url.searchParams.set(k, v);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url);
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      // 키 오류 등은 XML 로 옴
      const msg = text.match(/<returnAuthMsg>([^<]+)/)?.[1] ?? text.match(/<resultMsg>([^<]+)/)?.[1] ?? text.slice(0, 160);
      if (attempt < 2 && res.status >= 500) { await sleep(1500); continue; }
      throw new Error(`${op}: ${res.status} ${msg}`);
    }
    const header = body.response?.header;
    if (header && header.resultCode !== '0000') throw new Error(`${op}: ${header.resultCode} ${header.resultMsg}`);
    const items = body.response?.body?.items?.item ?? [];
    return Array.isArray(items) ? items : [items];
  }
  return [];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/[\s()·&\-]/g, '').toLowerCase();

/** 검색 결과 중 검색어와 이름이 가장 가까운 관광지 */
function bestMatch(items, keyword) {
  const k = norm(keyword);
  const score = (it) => {
    const t = norm(it.title ?? '');
    if (t === k) return 3;
    if (t.includes(k) || k.includes(t)) return 2;
    return it.firstimage ? 1 : 0;
  };
  return items.filter((it) => score(it) >= 2).sort((a, b) => score(b) - score(a) || Number(!!b.firstimage) - Number(!!a.firstimage))[0];
}

async function search(outDir) {
  mkdirSync(outDir, { recursive: true });
  const result = {};
  for (const [key, keywords] of Object.entries(TARGETS)) {
    const images = [];
    const seen = new Set();
    for (const keyword of keywords) {
      let items = await call('searchKeyword2', { keyword, lDongRegnCd: JEJU, arrange: 'Q' }).catch((e) => (console.warn(`  ${key} "${keyword}": ${e.message}`), []));
      const item = bestMatch(items, keyword);
      if (!item) continue;
      const add = (img) => {
        if (!img.url || seen.has(img.url)) return;
        seen.add(img.url);
        images.push(img);
      };
      if (item.firstimage && item.cpyrhtDivCd === 'Type1') {
        add({ url: item.firstimage, thumb: item.firstimage2 || item.firstimage, name: item.title, contentId: item.contentid, cpyrht: item.cpyrhtDivCd });
      }
      const details = await call('detailImage2', { contentId: item.contentid, imageYN: 'Y' }).catch((e) => (console.warn(`  ${key} 상세: ${e.message}`), []));
      for (const d of details) {
        if (d.cpyrhtDivCd !== 'Type1') continue;
        add({ url: d.originimgurl, thumb: d.smallimageurl || d.originimgurl, name: d.imgname || item.title, contentId: item.contentid, cpyrht: d.cpyrhtDivCd });
      }
      await sleep(200);
    }
    result[key] = images;
    console.log(`${key.padEnd(34)} 제1유형 후보 ${images.length}장`);
  }
  writeFileSync(join(outDir, 'candidates.json'), JSON.stringify(result, null, 2));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<!doctype html><meta charset="utf-8"><title>관광공사 사진 후보</title>
<style>body{font:13px system-ui;margin:16px}h2{font-size:14px;margin:18px 0 6px}div{display:flex;flex-wrap:wrap;gap:6px}
figure{margin:0;width:180px}img{width:180px;height:120px;object-fit:cover;border-radius:6px;background:#eee}figcaption{font-size:11px;color:#555}</style>
${Object.entries(result)
  .map(([key, imgs]) => `<h2>${esc(key)} (${imgs.length})</h2><div>${imgs
    .map((img, i) => `<figure><img loading="lazy" src="${esc(img.thumb)}"><figcaption>#${i} ${esc(img.name)}</figcaption></figure>`)
    .join('')}</div>`)
  .join('\n')}`;
  writeFileSync(join(outDir, 'contact.html'), html);
  console.log(`\n→ ${join(outDir, 'candidates.json')}\n→ ${join(outDir, 'contact.html')}`);
}

const [cmd = 'search', out] = process.argv.slice(2);
const KEY = serviceKey();
if (cmd === 'search') await search(out ?? join(tmpdir(), 'jeju-tour-photos'));
else console.error(`모르는 명령: ${cmd}`);
