/**
 * 앱 안 사진 (위키미디어 공용 자유 라이선스 + 한국관광공사 공공누리 제1유형). 파일은 public/photos/ — 가로 720px로 줄여 다시 저장했습니다.
 * CC BY · CC BY-SA · 공공누리 사진은 저작자·라이선스 표시가 조건이라 ‘사진 출처’ 화면(PhotoCredits)에 모두 보여 줍니다.
 * 그곳을 찍은 사진만 넣습니다. 없으면 다른 곳 사진 대신 직접 그린 그림을 씁니다 (spotPhoto · nightPhoto).
 */
import type { RegionId } from '../types/weather';
import { withBase } from '../lib/basePath';
import { LOCAL_ART } from './localSpots';

export interface Photo {
  src: string;
  title: string;
  artist: string;
  license: string;
  /** 위키미디어 공용 파일 페이지, 관광공사 사진은 원본 사진 주소 */
  page: string;
}

/** 한국관광공사 TourAPI 사진. 공공누리 제1유형(cpyrhtDivCd = Type1: 출처만 표시하면 줄이거나 잘라 쓸 수 있음)만 넣습니다 */
const tour = (file: string, title: string, resource: string): Photo => ({
  src: withBase(`photos/${file}.jpg`),
  title,
  artist: '한국관광공사',
  license: '공공누리 제1유형',
  page: `https://tong.visitkorea.or.kr/cms/resource/${resource}`,
});

export const PHOTOS: Record<string, Photo> = {
  'region:jeju-city': {
    src: withBase('photos/region-jeju-city.jpg'),
    title: '제주 해안 Yongduam Rock - panoramio.jpg',
    artist: 'Bohao Zhao',
    license: 'CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:%EC%A0%9C%EC%A3%BC_%ED%95%B4%EC%95%88_Yongduam_Rock_-_panoramio.jpg',
  },
  'region:aewol-hallim': {
    src: withBase('photos/region-aewol-hallim.jpg'),
    title: 'Hyeopjae.jpg',
    artist: 'Lcarrion88',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hyeopjae.jpg',
  },
  'region:seongsan-gujwa': {
    src: withBase('photos/region-seongsan-gujwa.jpg'),
    title: 'Seongsan Ilchulbong from the air.jpg',
    // Korea.net 지정 표기. 원본(Flickr)에도 사진가 이름이 없어 ‘사진가 미상’으로 둠
    artist: 'Korea.net / Korean Culture and Information Service (사진가 미상)',
    license: 'CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg',
  },
  'region:seogwipo-jungmun': {
    src: withBase('photos/region-seogwipo-jungmun.jpg'),
    title: 'Daepo Jusangjeolli Cliff 01.jpg',
    artist: 'Bernard Gagnon',
    license: 'CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Daepo_Jusangjeolli_Cliff_01.jpg',
  },
  'region:pyoseon-namwon': {
    src: withBase('photos/region-pyoseon-namwon.jpg'),
    title: '표선해비치해변 (2).jpg',
    artist: 'Jocelyndurrey',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(2).jpg',
  },
  'region:hallasan': {
    src: withBase('photos/region-hallasan.jpg'),
    title: 'The Peak of Hallasan, Baengnokdam 1.jpg',
    artist: 'Joshua0608',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:The_Peak_of_Hallasan,_Baengnokdam_1.jpg',
  },
  'spot:iho-teu': {
    src: withBase('photos/spot-iho-teu.jpg'),
    title: 'Iho Tewoo Beach 01.jpg',
    artist: 'Grapesurgeon',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Iho_Tewoo_Beach_01.jpg',
  },
  'spot:dongmun-market': {
    src: withBase('photos/spot-dongmun-market.jpg'),
    title: 'Jeju dongmun market 3.JPG',
    artist: 'thddbwnd',
    license: 'CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jeju_dongmun_market_3.JPG',
  },
  'spot:hyeopjae': {
    src: withBase('photos/spot-hyeopjae.jpg'),
    title: 'Hyeopjae Beach Scenery.jpg',
    artist: 'Lcarrion88',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hyeopjae_Beach_Scenery.jpg',
  },
  'spot:saebyeol-oreum': {
    src: withBase('photos/spot-saebyeol-oreum.jpg'),
    title: 'Saebyeol Oreum 02.jpg',
    artist: 'Grapesurgeon',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Saebyeol_Oreum_02.jpg',
  },
  'spot:hallim-park': {
    src: withBase('photos/spot-hallim-park.jpg'),
    title: 'Hallim Park, Jeju - Halim2611.jpg',
    artist: 'lumoplank',
    license: 'CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Hallim_Park,_Jeju_-_Halim2611.jpg',
  },
  'spot:seongsan-ilchulbong': {
    src: withBase('photos/spot-seongsan-ilchulbong.jpg'),
    title: 'Hydrangea macrophylla in front of Seongsan Ilchulbong volcano at blue hour in Jeju Island South Korea.jpg',
    artist: 'Basile Morin',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Hydrangea_macrophylla_in_front_of_Seongsan_Ilchulbong_volcano_at_blue_hour_in_Jeju_Island_South_Korea.jpg',
  },
  'spot:seopjikoji': {
    src: withBase('photos/spot-seopjikoji.jpg'),
    title: 'Seopjikoji-ro, Seongsan-eup, Seogwipo-si, Jeju-do, South Korea - panoramio - song songroov.jpg',
    artist: 'song songroov',
    license: 'CC BY 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Seopjikoji-ro,_Seongsan-eup,_Seogwipo-si,_Jeju-do,_South_Korea_-_panoramio_-_song_songroov.jpg',
  },
  'spot:woljeong': {
    src: withBase('photos/spot-woljeong.jpg'),
    title: 'Jeju woljeongri beach 2.jpg',
    artist: 'Sgroey',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jeju_woljeongri_beach_2.jpg',
  },
  'spot:bijarim': {
    src: withBase('photos/spot-bijarim.jpg'),
    title: 'Bijarim nutmeg forest jeju korea 3.jpg',
    artist: 'Sgroey',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Bijarim_nutmeg_forest_jeju_korea_3.jpg',
  },
  'spot:jungmun-saekdal': {
    src: withBase('photos/spot-jungmun-saekdal.jpg'),
    title: 'Beach at Jungmun Tourism Complex.jpg',
    artist: 'Yoo Chung',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Beach_at_Jungmun_Tourism_Complex.jpg',
  },
  'spot:cheonjiyeon': {
    src: withBase('photos/spot-cheonjiyeon.jpg'),
    title: 'Korea-Jeju-Cheonjiyeon Waterfall-01.jpg',
    artist: 'Martin Chen',
    license: 'CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Korea-Jeju-Cheonjiyeon_Waterfall-01.jpg',
  },
  'spot:jusangjeolli': {
    src: withBase('photos/spot-jusangjeolli.jpg'),
    title: 'Daepo Jusangjeolli Cliff 02.jpg',
    artist: 'Bernard Gagnon',
    license: 'CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Daepo_Jusangjeolli_Cliff_02.jpg',
  },
  'spot:yongmeori': {
    src: withBase('photos/spot-yongmeori.jpg'),
    title: 'Sanbang san and Yongmeori Beach (2025-01).jpg',
    artist: 'Sadopaul',
    license: 'CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Sanbang_san_and_Yongmeori_Beach_(2025-01).jpg',
  },
  'spot:camellia-hill': {
    src: withBase('photos/spot-camellia-hill.jpg'),
    title: 'Castanopsis sieboldii (Makino) Hatus, Camellia Hill, Jeju (구실잣밤나무, 제주 카멜리아힐) - panoramio.jpg',
    artist: '골뱅이',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Castanopsis_sieboldii_(Makino)_Hatus,_Camellia_Hill,_Jeju_(%EA%B5%AC%EC%8B%A4%EC%9E%A3%EB%B0%A4%EB%82%98%EB%AC%B4,_%EC%A0%9C%EC%A3%BC_%EC%B9%B4%EB%A9%9C%EB%A6%AC%EC%95%84%ED%9E%90)_-_panoramio.jpg',
  },
  'spot:pyoseon-beach': {
    src: withBase('photos/spot-pyoseon-beach.jpg'),
    title: '표선해비치해변 (3).jpg',
    artist: 'Jocelyndurrey',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(3).jpg',
  },
  'spot:seongeup': {
    src: withBase('photos/spot-seongeup.jpg'),
    title: 'Seongeup Historic Village.jpg',
    artist: 'Trainholic',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Seongeup_Historic_Village.jpg',
  },
  'spot:eorimok': {
    src: withBase('photos/spot-eorimok.jpg'),
    title: 'Wooden staircase steps in the forest of Hallasan Park Eorimok Trail at dusk on Jeju Island in South Korea.jpg',
    artist: 'Basile Morin',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Wooden_staircase_steps_in_the_forest_of_Hallasan_Park_Eorimok_Trail_at_dusk_on_Jeju_Island_in_South_Korea.jpg',
  },
  'spot:yeongsil': {
    src: withBase('photos/spot-yeongsil.jpg'),
    title: 'Wooden staircase along Yeongsil Trail with the mountains of Hallasan Park Jeju Island South Korea.jpg',
    artist: 'Basile Morin',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Wooden_staircase_along_Yeongsil_Trail_with_the_mountains_of_Hallasan_Park_Jeju_Island_South_Korea.jpg',
  },
  'spot:gosi-1100': {
    src: withBase('photos/spot-gosi-1100.jpg'),
    title: '제주1100고지습지.jpg',
    artist: '밍시기',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:%EC%A0%9C%EC%A3%BC1100%EA%B3%A0%EC%A7%80%EC%8A%B5%EC%A7%80.jpg',
  },
  'spot:ecoland': {
    src: withBase('photos/spot-ecoland.jpg'),
    title: 'Jeju Ecoland.jpg',
    artist: 'Christian Bolz',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jeju_Ecoland.jpg',
  },
  'night:dongmun-night-market': {
    src: withBase('photos/night-dongmun-night-market.jpg'),
    title: 'Lobster and crab at Dongmun Market, Jeju.jpg',
    artist: 'Journyes',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Lobster_and_crab_at_Dongmun_Market,_Jeju.jpg',
  },
  'night:yongyeon-sanjicheon': {
    src: withBase('photos/night-yongyeon-sanjicheon.jpg'),
    title: 'Jejuolle-route-17(4).jpg',
    artist: 'Jeju Olle Foundation',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Jejuolle-route-17(4).jpg',
  },
  'night:cheonjiyeon-night': {
    src: withBase('photos/night-cheonjiyeon-night.jpg'),
    title: 'Cheonjiyeon Waterfall at night.jpg',
    artist: 'Yoo Chung',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Cheonjiyeon_Waterfall_at_night.jpg',
  },
  'night:saeyeongyo': {
    src: withBase('photos/night-saeyeongyo.jpg'),
    title: 'Saeyeongyo Bridge 03.jpg',
    artist: 'Bernard Gagnon',
    license: 'CC0',
    page: 'https://commons.wikimedia.org/wiki/File:Saeyeongyo_Bridge_03.jpg',
  },
  'night:olle-market': {
    src: withBase('photos/night-olle-market.jpg'),
    title: 'Seogwipo Maeil Olle Market 03.jpg',
    artist: 'Seefooddiet',
    license: 'CC BY-SA 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Seogwipo_Maeil_Olle_Market_03.jpg',
  },

  // 한국관광공사 TourAPI (공공누리 제1유형)
  'spot:abu-oreum': tour('spot-abu-oreum', '아부오름', '27/3011827_image2_1.jpg'),
  'spot:andeok-valley': tour('spot-andeok-valley', '안덕계곡', '10/4171810_image2_1.jpeg'),
  'spot:boromwat': tour('spot-boromwat', '보롬왓', '58/4112758_image2_1.jpg'),
  'spot:chusa': tour('spot-chusa', '제주추사관', '38/4114738_image2_1.jpg'),
  'spot:donnaeko': tour('spot-donnaeko', '돈내코 원앙폭포', '84/3589084_image2_1.jpg'),
  'spot:eoseungsaengak': tour('spot-eoseungsaengak', '어승생', '72/3555172_image2_1.jpg'),
  'spot:geum-oreum': tour('spot-geum-oreum', '금오름', '35/3352435_image2_1.jpg'),
  'spot:geumneung': tour('spot-geumneung', '금능해수욕장', '/cms/resource_photo/15/3515415_image2_1.jpg'),
  'spot:gimnyeong': tour('spot-gimnyeong', '김녕해수욕장', '80/4107980_image2_1.JPG'),
  'spot:gotjawal-park': tour('spot-gotjawal-park', '제주곶자왈도립공원', '64/4146764_image2_1.jpg'),
  'spot:gunsan': tour('spot-gunsan', '군산오름', '48/3035448_image2_1.jpg'),
  'spot:hado': tour('spot-hado', '하도해변', '/cms/resource_photo/24/3591024_image2_1.jpg'),
  'spot:haenyeo-museum': tour('spot-haenyeo-museum', '제주해녀박물관', '96/4145596_image2_1.jpg'),
  'spot:halla-arboretum': tour('spot-halla-arboretum', '한라수목원', '00/3542000_image2_1.jpg'),
  'spot:halla-ecoforest': tour('spot-halla-ecoforest', '한라생태숲', '22/4129922_image2_1.jpg'),
  'spot:handam': tour('spot-handam', '한담해안산책로', '/cms/resource_photo/66/3587666_image2_1.jpg'),
  'spot:hangpaduri': tour('spot-hangpaduri', '제주 항파두리 항몽 유적', '80/4096680_image2_1.jpg'),
  'spot:healing-forest': tour('spot-healing-forest', '서귀포 치유의 숲', '78/4043678_image2_1.jpg'),
  'spot:honinji': tour('spot-honinji', '혼인지', '52/3543052_image2_1.jpg'),
  'spot:hueree': tour('spot-hueree', '휴애리자연생활공원', '87/4066987_image2_1.jpg'),
  'spot:iseungak': tour('spot-iseungak', '이승이오름 (이승악)', '/cms/resource_photo/12/4070012_image2_1.jpg'),
  'spot:jayeon-sarang': tour('spot-jayeon-sarang', '자연사랑미술관', '93/3547993_image2_1.jpg'),
  'spot:jeju-modern-art': tour('spot-jeju-modern-art', '제주현대미술관', '78/4088678_image2_1.jpg'),
  'spot:jeoji': tour('spot-jeoji', '저지오름(닥몰오름, 새오름)', '16/4171816_image2_1.jpeg'),
  'spot:eongtto': tour('spot-eongtto', '엉또폭포', '58/3536058_image2_1.jpg'),
  'spot:jeongbang': tour('spot-jeongbang', '정방폭포', '/cms/resource_photo/32/3052932_image2_1.jpg'),
  'spot:jeongmul': tour('spot-jeongmul', '정물오름', '/cms/resource_photo/17/3545717_image2_1.jpg'),
  'spot:keuneong': tour('spot-keuneong', '남원 큰엉해안', '91/4170191_image2_1.JPG'),
  'spot:national-museum': tour('spot-national-museum', '국립제주박물관', '19/4110119_image2_1.jpeg'),
  'spot:sagye-coast': tour('spot-sagye-coast', '형제해안도로', '77/3552077_image2_1.jpg'),
  'spot:samyang': tour('spot-samyang', '삼양해안도로', '73/3553473_image2_1.jpg'),
  'spot:saryeoni': tour('spot-saryeoni', '사려니숲길', '18/4072718_image2_1.jpg'),
  'spot:sehwa-beach': tour('spot-sehwa-beach', '세화해수욕장', '79/4107979_image2_1.JPG'),
  'spot:sinchang': tour('spot-sinchang', '신창풍차해안도로', '32/4106532_image2_1.jpg'),
  'spot:soesokkak': tour('spot-soesokkak', '쇠소깍', '33/4120333_image2_1.jpg'),
  'spot:songaksan': tour('spot-songaksan', '송악산둘레길', '78/4064178_image2_1.jpg'),
  'spot:stone-park': tour('spot-stone-park', '제주돌문화공원', '94/4094994_image2_1.jpg'),
  'spot:suwolbong': tour('spot-suwolbong', '수월봉', '/cms/resource_photo/64/2820564_image2_1.jpg'),
  'spot:ttarabi': tour('spot-ttarabi', '따라비오름', '05/3535905_image2_1.jpg'),
  'spot:udo': tour('spot-udo', '우도산호해변 홍조단괴 서빈백사', '74/3011874_image2_1.jpg'),
  'spot:wimi-camellia': tour('spot-wimi-camellia-2', '위미동백나무군락', '14/4267614_image2_1.jpg'),
  'spot:wollyeong': tour('spot-wollyeong', '월령 선인장군락지', '65/4150765_image2_1.jpg'),
  'spot:yongduam': tour('spot-yongduam', '용두암', '/cms/resource_photo/22/4127222_image2_1.jpg'),
  'night:arboretum-night-market': tour('night-arboretum-night-market', '수목원길 야시장', '75/4145975_image2_1.jpg'),
  'night:byeolbit-nuri': tour('night-byeolbit-nuri', '제주별빛누리공원', '87/4234487_image2_1.jpg'),
  'night:gosi-1100-stars': tour('night-gosi-1100-stars', '1100고지습지', '07/3314907_image2_1.jpg'),
  'night:handam-night': tour('spot-handam', '한담해안산책로', '/cms/resource_photo/66/3587666_image2_1.jpg'),
  'night:herb-dongsan': tour('night-herb-dongsan', '제주허브동산', '86/3551486_image2_1.jpg'),
  'night:jeju-light-garden': tour('night-jeju-light-garden', '제주불빛정원', '79/3555479_image2_1.jpg'),
  'night:seongsan-port': tour('night-seongsan-port', '제주 성산항', '00/3550600_image2_1.jpg'),
  'night:seonunjeongsa': tour('night-seonunjeongsa', '선운정사', '50/4150750_image2_1.jpg'),
  'night:woljeong-night': tour('night-woljeong-night', '월정리해안도로', '06/3553606_image2_1.jpg'),
};

/** 쓸 수 있는 사진이 아직 없는 곳의 그림 (로컬 명소의 그림은 localSpots.ts) */
const ART: Record<string, string> = {
  ...LOCAL_ART,
  'jeju-folk-village': 'house',
  seongpanak: 'forest',
  lunafall: 'forest',
  lumiverse: 'house',
};
const artOf = (spotId: string) => (ART[spotId] ? { src: withBase(`art/${ART[spotId]}.svg`) } : undefined);

/** 밤 카드에서 낮처럼 밝아 더 어둡게 덮을 사진 */
const DAYLIGHT = new Set(['gosi-1100-stars', 'herb-dongsan', 'seongsan-port', 'seonunjeongsa', 'woljeong-night']);
export const isNightShot = (spotId: string) => !!PHOTOS[`night:${spotId}`] && !DAYLIGHT.has(spotId);

export const regionPhoto = (regionId: RegionId): Photo => PHOTOS[`region:${regionId}`];

/** 관광지 사진 → 없으면 직접 그린 그림(다른 곳 사진으로 오해하지 않게) → 그림도 없으면 권역 사진 */
export const spotPhoto = (spotId: string, regionId: RegionId): Pick<Photo, 'src'> =>
  PHOTOS[`spot:${spotId}`] ?? artOf(spotId) ?? regionPhoto(regionId);

/** 야간 관광지 사진 → 그림 → 권역 사진 (밤 카드는 어둡게 덮어 씀) */
export const nightPhoto = (spotId: string, regionId: RegionId): Pick<Photo, 'src'> =>
  PHOTOS[`night:${spotId}`] ?? artOf(spotId) ?? regionPhoto(regionId);

/** 출처 목록 (같은 파일은 한 번만) */
/** 라이선스 이름 → 크리에이티브 커먼즈 원문 주소 (CC 라이선스는 원문 링크를 함께 표시해야 함) */
export function licenseUrl(license: string): string | undefined {
  if (license === '공공누리 제1유형') return 'https://www.kogl.or.kr/info/licenseType1.do';
  if (license === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = license.match(/^CC (BY(?:-SA)?) (\d\.\d)$/);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

export const PHOTO_CREDITS: Photo[] = [...new Map(Object.values(PHOTOS).map((photo) => [photo.page, photo])).values()];
