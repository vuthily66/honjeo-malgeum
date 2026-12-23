/**
 * 앱 안 사진 (위키미디어 공용, 자유 라이선스). 파일은 public/photos/ — 가로 720px로 줄여 다시 저장했습니다.
 * CC BY · CC BY-SA 사진은 저작자·라이선스 표시가 조건이라 ‘사진 출처’ 화면(PhotoCredits)에 모두 보여 줍니다.
 * 관광지 사진이 없으면 그 권역 사진을 대신 씁니다 (photoFor).
 */
import type { RegionId } from '../types/weather';
import { withBase } from '../lib/basePath';
import { LOCAL_ART } from './localSpots';

export interface Photo {
  src: string;
  title: string;
  artist: string;
  license: string;
  /** 위키미디어 공용 파일 페이지 (원본·라이선스 전문) */
  page: string;
}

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
};

export const regionPhoto = (regionId: RegionId): Photo => PHOTOS[`region:${regionId}`];

/** 관광지 사진 → 로컬 명소는 직접 그린 그림(다른 곳 사진으로 오해하지 않게) → 없으면 권역 사진 */
export const spotPhoto = (spotId: string, regionId: RegionId): Pick<Photo, 'src'> =>
  PHOTOS[`spot:${spotId}`] ?? (LOCAL_ART[spotId] ? { src: withBase(`art/${LOCAL_ART[spotId]}.svg`) } : regionPhoto(regionId));

/** 야간 관광지 사진 → 없으면 권역 사진 (밤 카드는 어둡게 덮어 씀) */
export const nightPhoto = (spotId: string, regionId: RegionId): Photo => PHOTOS[`night:${spotId}`] ?? regionPhoto(regionId);

/** 출처 목록 (같은 파일은 한 번만) */
/** 라이선스 이름 → 크리에이티브 커먼즈 원문 주소 (CC 라이선스는 원문 링크를 함께 표시해야 함) */
export function licenseUrl(license: string): string | undefined {
  if (license === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = license.match(/^CC (BY(?:-SA)?) (\d\.\d)$/);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : undefined;
}

export const PHOTO_CREDITS: Photo[] = [...new Map(Object.values(PHOTOS).map((photo) => [photo.page, photo])).values()];
