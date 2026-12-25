import type { RegionId, SpotCategory } from '../types/weather';
import type { SpotText } from '../i18n/types';
import type { Spot } from './jeju';

/**
 * 제주 곳곳의 로컬 명소 (동백꽃 · 해녀 식당 · 숨은 오름 · 해안도로 등). data/jeju.ts의 SPOTS 뒤에 붙습니다.
 * 이름·소개는 6개 언어를 한자리에 적습니다. 좌표는 오픈스트리트맵, 운영 정보는 관광 안내 글을 참고했습니다 (spotInfo.ts).
 */
type SpotLang = 'ko' | 'en' | 'vi' | 'zh' | 'ja' | 'ru';
type Line = Record<SpotLang, string>;

/** 여러 곳이 같이 쓰는 도움말 */
const TIPS = {
  monday: { ko: '월요일은 쉬는 날이에요', en: 'Closed on Mondays', vi: 'Nghỉ thứ Hai', zh: '周一休馆', ja: '月曜日は休みです', ru: 'По понедельникам закрыто' },
  call: { ko: '영업시간이 바뀔 수 있으니 가기 전에 전화로 확인해 주세요', en: 'Hours may change, so call before you go', vi: 'Giờ mở cửa có thể thay đổi, hãy gọi hỏi trước khi đi', zh: '营业时间可能变动，出发前请先打电话确认', ja: '営業時間は変わることがあるので、行く前に電話で確認してください', ru: 'Часы работы могут меняться: позвоните перед поездкой' },
  break: { ko: '15~17시는 쉬는 시간일 수 있어요. 가기 전에 전화로 확인해 주세요', en: 'May close for a break from 15:00 to 17:00, so call before you go', vi: 'Có thể nghỉ từ 15 đến 17 giờ, hãy gọi hỏi trước khi đi', zh: '15点至17点可能休息，出发前请先打电话确认', ja: '15〜17時は休憩の場合があります。行く前に電話で確認してください', ru: 'С 15 до 17 часов возможен перерыв: позвоните перед поездкой' },
  cave: { ko: '매달 첫째 수요일은 쉬어요. 동굴 안은 서늘해서 겉옷이 필요해요', en: 'Closed on the first Wednesday of each month. It is cool inside, so bring a jacket', vi: 'Nghỉ thứ Tư đầu tiên mỗi tháng. Trong hang mát lạnh, nên mang áo khoác', zh: '每月第一个周三休息。洞内较凉，请带外套', ja: '毎月第1水曜日は休みです。洞窟の中は涼しいので上着が必要です', ru: 'Закрыто в первую среду месяца. Внутри прохладно, возьмите куртку' },
  shoes: { ko: '돌길이라 운동화가 꼭 필요하고, 일찍 입장을 마감해요', en: 'Rocky paths: trainers are a must, and last entry is early', vi: 'Đường đá nên cần giày thể thao, và ngừng nhận khách khá sớm', zh: '石头路必须穿运动鞋，且较早停止入场', ja: '石の道なので運動靴が必須です。入場は早めに締め切られます', ru: 'Тропы каменистые: нужны кроссовки, вход прекращают рано' },
  windy: { ko: '바람을 막아 줄 곳이 없어요. 바람이 센 날은 피해 주세요', en: 'No shelter from the wind, so avoid windy days', vi: 'Không có chỗ chắn gió, nên tránh ngày gió mạnh', zh: '没有挡风的地方，大风天请避开', ja: '風をさえぎる場所がありません。風の強い日は避けてください', ru: 'Укрыться от ветра негде: не ходите в ветреный день' },
  waves: { ko: '파도가 높은 날은 바닷가 가까이 가지 마세요', en: 'Keep away from the shore when waves are high', vi: 'Đừng đến sát bờ khi sóng lớn', zh: '浪大时请不要靠近海边', ja: '波が高い日は海辺に近づかないでください', ru: 'Не подходите к воде, когда высокие волны' },
  toilet: { ko: '화장실이 없으니 미리 다녀오세요', en: 'There is no toilet here, so go beforehand', vi: 'Ở đây không có nhà vệ sinh, hãy đi trước', zh: '这里没有洗手间，请提前去', ja: 'トイレがないので、先に済ませてください', ru: 'Туалета нет, сходите заранее' },
  noParking: { ko: '주차장이 없어 마을에서 걸어가야 해요', en: 'No car park, so walk from the village', vi: 'Không có bãi đỗ xe, phải đi bộ từ làng', zh: '没有停车场，需从村里步行', ja: '駐車場がないので、村から歩きます', ru: 'Парковки нет, идите пешком из деревни' },
  quiet: { ko: '주민이 사는 마을이에요. 조용히 걸어 주세요', en: 'People live in this village, so please walk quietly', vi: 'Đây là làng có người dân sinh sống, hãy đi nhẹ nói khẽ', zh: '这里有村民居住，请安静游览', ja: '住民が暮らす村です。静かに歩いてください', ru: 'Здесь живут люди, пожалуйста, не шумите' },
  reserve: { ko: '예약이 필요할 수 있어요. 가기 전에 확인해 주세요', en: 'Booking may be required, so check before you go', vi: 'Có thể cần đặt trước, hãy kiểm tra trước khi đi', zh: '可能需要预约，出发前请确认', ja: '予約が必要な場合があります。行く前に確認してください', ru: 'Может понадобиться запись: уточните заранее' },
  winter: { ko: '겨울에는 미끄러워요. 아이젠을 챙기고 통제 여부를 확인해 주세요', en: 'Slippery in winter: bring crampons and check for closures', vi: 'Mùa đông trơn trượt: mang đinh bám giày và kiểm tra lệnh cấm', zh: '冬季路滑，请带冰爪并确认是否封路', ja: '冬は滑ります。アイゼンを持ち、規制を確認してください', ru: 'Зимой скользко: возьмите кошки и узнайте, открыта ли тропа' },
  afterRain: { ko: '한라산 쪽에 큰비(약 70mm 이상)가 온 뒤에만 물이 흘러요. 폭우 중에는 가지 말고, 비가 약해진 뒤 통제 여부를 확인해 주세요', en: 'Water flows only after heavy rain (about 70mm or more) on the Hallasan side. Do not go during a downpour: wait until it eases and check for closures', vi: 'Chỉ có nước sau khi mưa lớn (khoảng 70mm trở lên) ở phía núi Hallasan. Đừng đi khi đang mưa to, hãy đợi mưa ngớt và kiểm tra có bị cấm vào không', zh: '只有汉拿山一带下大雨（约70毫米以上）后才有水流。暴雨时请勿前往，雨势减弱后请确认是否管制', ja: '漢拏山側に大雨（約70mm以上）が降った後だけ水が流れます。豪雨の最中は行かず、弱まってから規制を確認してください', ru: 'Вода течёт только после сильного дождя (около 70 мм и больше) в районе Халласана. Не ходите туда в ливень: дождитесь, пока он ослабнет, и узнайте, открыт ли проход' },
} satisfies Record<string, Line>;

const CAMELLIA_NOW: Line = { ko: '동백꽃이 피는 때예요 🌺', en: 'Camellias are usually in bloom now 🌺', vi: 'Đang mùa hoa trà nở 🌺', zh: '现在是山茶花期 🌺', ja: 'いまは椿の咲く時期です 🌺', ru: 'Сейчас время цветения камелий 🌺' };

/** 자기 사진이 없는 곳에 쓰는 그림 (public/art) */
export type SpotArt = 'coast' | 'oreum' | 'forest' | 'camellia' | 'haenyeo' | 'house';

interface Row {
  id: string;
  regionId: RegionId;
  category: SpotCategory;
  at: readonly [number, number];
  elevation: number;
  art: SpotArt;
  tip?: keyof typeof TIPS;
  /** 동백꽃이 피는 달 */
  camellia?: readonly number[];
  /** 언어별 [이름, 소개] */
  text: Record<SpotLang, readonly [name: string, description: string]>;
}

const NAMWON = 'pyoseon-namwon', EAST = 'seongsan-gujwa', WEST = 'aewol-hallim', SOUTH = 'seogwipo-jungmun', NORTH = 'jeju-city', HALLA = 'hallasan';

const ROWS: readonly Row[] = [
  /* ── 표선·남원 ── */
  { id: 'wimi-camellia', regionId: NAMWON, category: '숲길', at: [33.2729, 126.675], elevation: 40, art: 'camellia', tip: 'quiet', camellia: [1, 2, 3], text: {
    ko: ['위미동백나무군락', '바닷바람을 막으려고 심은 동백나무가 울창한 마을 숲'],
    en: ['Wimi Camellia Grove', 'A dense village grove of camellias planted as a windbreak'],
    vi: ['Rừng hoa trà Wimi', 'Rừng hoa trà rậm rạp trong làng, trồng để chắn gió biển'],
    zh: ['为美山茶树群落', '为挡海风而种下的茂密山茶村林'],
    ja: ['為美椿群落', '海風を防ぐために植えられた椿が茂る村の森'],
    ru: ['Камелиевая роща Вими', 'Густая деревенская роща камелий, посаженных от морского ветра'] } },
  { id: 'sinheung-camellia', regionId: NAMWON, category: '숲길', at: [33.3198, 126.7447], elevation: 100, art: 'camellia', tip: 'quiet', camellia: [1, 2, 3], text: {
    ko: ['신흥리 동백마을', '약 300년 된 동백나무 숲이 있는 조용한 마을'],
    en: ['Sinheung-ri Camellia Village', 'A quiet village with a camellia grove about 300 years old'],
    vi: ['Làng hoa trà Sinheung-ri', 'Ngôi làng yên tĩnh có rừng hoa trà khoảng 300 năm tuổi'],
    zh: ['新兴里山茶村', '拥有约300年山茶树林的宁静村庄'],
    ja: ['新興里 椿の村', '約300年の椿の森がある静かな村'],
    ru: ['Деревня камелий Синхын-ри', 'Тихая деревня с камелиевой рощей, которой около 300 лет'] } },
  { id: 'soesokkak', regionId: NAMWON, category: '해변', at: [33.2526, 126.6235], elevation: 10, art: 'coast', tip: 'waves', text: {
    ko: ['쇠소깍', '민물과 바닷물이 만나는 푸른 물웅덩이와 바위 계곡'],
    en: ['Soesokkak Estuary', 'A deep blue pool in a rocky valley where fresh water meets the sea'],
    vi: ['Cửa sông Soesokkak', 'Vực nước xanh giữa khe đá, nơi nước ngọt gặp nước biển'],
    zh: ['牛沼河口', '淡水与海水交汇的碧蓝深潭与岩石溪谷'],
    ja: ['スェソカク（牛沼河口）', '真水と海水が出合う青い淵と岩の渓谷'],
    ru: ['Устье Свесоккак', 'Синяя заводь среди скал, где пресная вода встречается с морем'] } },
  { id: 'okdom-village', regionId: NAMWON, category: '실내/전시', at: [33.2875, 126.7495], elevation: 5, art: 'haenyeo', tip: 'break', text: {
    ko: ['태흥2리 옥돔마을 식당', '어촌계가 운영하는 옥돔·해산물 식당'],
    en: ['Taeheung 2-ri Okdom Village Diner', 'Tilefish and seafood served by the village fishing co-op'],
    vi: ['Quán làng cá Okdom Taeheung 2-ri', 'Quán cá đầu vuông và hải sản do hợp tác xã ngư dân mở'],
    zh: ['泰兴2里玉鲷村餐厅', '渔村合作社经营的玉鲷、海鲜餐厅'],
    ja: ['泰興2里 アマダイ村食堂', '漁村契が営むアマダイと海鮮の食堂'],
    ru: ['Кафе рыбацкой деревни Тхэхын-2-ри', 'Окдом (кафельник) и морепродукты от рыбацкого кооператива'] } },
  { id: 'pyoseon-haenyeo', regionId: NAMWON, category: '실내/전시', at: [33.3034, 126.8072], elevation: 5, art: 'haenyeo', tip: 'break', text: {
    ko: ['표선세화해녀의집', '바다를 보며 해녀 마을의 해산물을 맛보는 식당'],
    en: ['Pyoseon Sehwa Haenyeo House', 'Seaside diner serving seafood from a haenyeo village'],
    vi: ['Nhà hải nữ Pyoseon Sehwa', 'Quán ven biển phục vụ hải sản của làng hải nữ'],
    zh: ['表善细花海女之家', '面朝大海品尝海女村海鲜的餐厅'],
    ja: ['表善細花 海女の家', '海を眺めながら海女の村の海鮮を味わう食堂'],
    ru: ['Дом хэнё Пхёсон-Сехва', 'Кафе у моря с морепродуктами деревни ныряльщиц'] } },
  { id: 'ttarabi', regionId: NAMWON, category: '오름', at: [33.3882, 126.7525], elevation: 342, art: 'oreum', tip: 'toilet', text: {
    ko: ['따라비오름', '분화구 세 개가 이어지는 가시리의 억새 오름'],
    en: ['Ttarabi Oreum', 'Silver-grass cone in Gasi-ri with three linked craters'],
    vi: ['Ttarabi Oreum', 'Ngọn đồi cỏ lau ở Gasi-ri với ba miệng núi lửa nối nhau'],
    zh: ['多罗非岳', '加时里的芒草小火山，三个火山口相连'],
    ja: ['タラビオルム', '三つの火口が連なる、加時里のススキのオルム'],
    ru: ['Орым Ттараби', 'Холм в Каси-ри с тремя соединёнными кратерами и серебристой травой'] } },
  { id: 'yeongjusan', regionId: NAMWON, category: '오름', at: [33.4046, 126.7963], elevation: 326, art: 'oreum', tip: 'windy', text: {
    ko: ['영주산', '성읍마을 뒤, 탁 트인 풀밭 능선을 오르는 오름'],
    en: ['Yeongjusan', 'Open grassy ridge walk behind Seongeup village'],
    vi: ['Yeongjusan', 'Đồi cỏ thoáng đãng phía sau làng Seongeup'],
    zh: ['瀛洲山', '城邑村后方，沿开阔草坡登顶的小火山'],
    ja: ['瀛州山（ヨンジュサン）', '城邑村の裏、開けた草の尾根を登るオルム'],
    ru: ['Ёнчжусан', 'Холм за деревней Соныпп с открытым травяным гребнем'] } },
  { id: 'iseungak', regionId: NAMWON, category: '오름', at: [33.3402, 126.6223], elevation: 539, art: 'forest', tip: 'toilet', text: {
    ko: ['이승악오름', '남원 신례리, 삼나무 숲길을 품은 한적한 오름'],
    en: ['Iseungak Oreum', 'A secluded cone in Sillye-ri, Namwon, wrapped in cedar forest'],
    vi: ['Iseungak Oreum', 'Ngọn đồi vắng ở Sillye-ri, Namwon, có đường rừng tuyết tùng'],
    zh: ['狸升岳', '南元新礼里，被杉树林环抱的幽静小火山'],
    ja: ['イスンアクオルム', '南元・新礼里、杉の森の道がある静かなオルム'],
    ru: ['Орым Исынак', 'Уединённый холм в Силле-ри (Намвон) с тропой среди криптомерий'] } },
  { id: 'boromwat', regionId: NAMWON, category: '숲길', at: [33.4129, 126.7526], elevation: 330, art: 'forest', tip: 'call', text: {
    ko: ['보롬왓', '계절마다 다른 꽃과 메밀이 피는 넓은 밭'],
    en: ['Boromwat', 'Wide fields of buckwheat and flowers that change with the season'],
    vi: ['Boromwat', 'Cánh đồng rộng với kiều mạch và hoa thay đổi theo mùa'],
    zh: ['风之田 Boromwat', '随季节开放不同花卉与荞麦的广阔田野'],
    ja: ['ボロムワッ', '季節ごとに花とソバが咲く広い畑'],
    ru: ['Поромват', 'Широкие поля гречихи и цветов, меняющиеся по сезонам'] } },
  { id: 'bulgeun-oreum', regionId: NAMWON, category: '숲길', at: [33.4022, 126.6776], elevation: 480, art: 'forest', tip: 'reserve', text: {
    ko: ['붉은오름자연휴양림', '삼나무 숲 사이로 산책로가 이어지는 휴양림'],
    en: ['Bulgeun Oreum Recreation Forest', 'Recreation forest with trails through tall cedars'],
    vi: ['Rừng nghỉ dưỡng Bulgeun Oreum', 'Khu rừng nghỉ dưỡng có lối đi giữa hàng tuyết tùng'],
    zh: ['赤岳自然休养林', '步道穿行于杉树林间的休养林'],
    ja: ['赤いオルム自然休養林', '杉林の中に散策路が続く休養林'],
    ru: ['Лесной парк Пульгын-орым', 'Лес отдыха с тропами среди высоких криптомерий'] } },
  { id: 'jayeon-sarang', regionId: NAMWON, category: '실내/전시', at: [33.3554, 126.7716], elevation: 110, art: 'house', tip: 'call', text: {
    ko: ['자연사랑미술관', '폐교를 고쳐 제주 사진을 전시하는 가시리 갤러리'],
    en: ['Jayeonsarang Photo Gallery', 'Jeju photographs in a former school in Gasi-ri'],
    vi: ['Phòng ảnh Jayeonsarang', 'Triển lãm ảnh Jeju trong ngôi trường cũ ở Gasi-ri'],
    zh: ['自然之爱美术馆', '由加时里废校改建、展出济州摄影的画廊'],
    ja: ['自然愛美術館', '加時里の廃校を改装した、済州の写真ギャラリー'],
    ru: ['Фотогалерея Чаёнсаран', 'Фотографии Чеджу в бывшей школе деревни Каси-ри'] } },

  /* ── 성산·구좌 ── */
  { id: 'haenyeo-museum', regionId: EAST, category: '실내/전시', at: [33.5236, 126.8634], elevation: 15, art: 'haenyeo', tip: 'monday', text: {
    ko: ['해녀박물관', '제주 해녀의 삶과 물질 도구를 보여 주는 박물관'],
    en: ['Haenyeo Museum', 'The life and diving tools of Jeju’s women divers'],
    vi: ['Bảo tàng Hải nữ', 'Cuộc sống và dụng cụ lặn của hải nữ Jeju'],
    zh: ['海女博物馆', '展示济州海女生活与潜水工具的博物馆'],
    ja: ['海女博物館', '済州の海女の暮らしと道具を紹介する博物館'],
    ru: ['Музей хэнё', 'Жизнь и снаряжение ныряльщиц Чеджу'] } },
  { id: 'manjanggul', regionId: EAST, category: '실내/전시', at: [33.5283, 126.7701], elevation: 80, art: 'house', tip: 'cave', text: {
    ko: ['만장굴', '비가 와도 걸을 수 있는 거대한 용암 동굴'],
    en: ['Manjanggul Lava Tube', 'A huge lava tube you can walk through even when it rains'],
    vi: ['Hang dung nham Manjanggul', 'Hang dung nham khổng lồ, trời mưa vẫn đi được'],
    zh: ['万丈窟', '雨天也能步行游览的巨大熔岩洞'],
    ja: ['万丈窟', '雨の日も歩ける巨大な溶岩洞窟'],
    ru: ['Лавовая пещера Манчжангуль', 'Огромная лавовая пещера, где можно гулять и в дождь'] } },
  { id: 'gimnyeong', regionId: EAST, category: '해변', at: [33.5576, 126.7592], elevation: 3, art: 'coast', text: {
    ko: ['김녕해수욕장', '하얀 모래와 검은 바위가 어우러진 조용한 바다'],
    en: ['Gimnyeong Beach', 'Quiet beach of white sand and black rock'],
    vi: ['Bãi biển Gimnyeong', 'Bãi biển yên tĩnh với cát trắng và đá đen'],
    zh: ['金宁海水浴场', '白沙与黑岩相映的安静海滩'],
    ja: ['金寧海水浴場', '白い砂と黒い岩が美しい静かな海'],
    ru: ['Пляж Кимнён', 'Тихий пляж с белым песком и чёрными скалами'] } },
  { id: 'sehwa-beach', regionId: EAST, category: '해변', at: [33.525, 126.8604], elevation: 3, art: 'coast', text: {
    ko: ['세화해변', '해안도로 옆 에메랄드빛 바다, 해녀 마을과 가까운 곳'],
    en: ['Sehwa Beach', 'Emerald water beside the coast road, close to a haenyeo village'],
    vi: ['Bãi biển Sehwa', 'Biển xanh ngọc bên đường ven biển, gần làng hải nữ'],
    zh: ['细花海滩', '海岸公路旁的翡翠色大海，邻近海女村'],
    ja: ['細花海辺', '海岸道路沿いのエメラルド色の海。海女の村もすぐ'],
    ru: ['Пляж Сехва', 'Изумрудное море у прибрежной дороги, рядом деревня хэнё'] } },
  { id: 'hado', regionId: EAST, category: '해변', at: [33.5131, 126.8995], elevation: 3, art: 'coast', text: {
    ko: ['하도해변', '물이 얕고 한적한 구좌의 바다'],
    en: ['Hado Beach', 'A calm, shallow and uncrowded beach in Gujwa'],
    vi: ['Bãi biển Hado', 'Bãi biển nông và vắng ở Gujwa'],
    zh: ['下道海滩', '旧左邑水浅人少的海滩'],
    ja: ['下道海辺', '旧左にある、浅くて静かな海'],
    ru: ['Пляж Хадо', 'Мелкий и малолюдный пляж в Куджва'] } },
  { id: 'jimibong', regionId: EAST, category: '오름', at: [33.4993, 126.9024], elevation: 165, art: 'oreum', tip: 'windy', text: {
    ko: ['지미봉', '종달리 마을 너머 우도와 성산일출봉이 보이는 오름'],
    en: ['Jimibong', 'Cone above Jongdal-ri with views of Udo and Seongsan'],
    vi: ['Jimibong', 'Đồi trên làng Jongdal-ri, nhìn ra Udo và Seongsan'],
    zh: ['地尾峰', '终达里旁的小火山，可远眺牛岛与城山日出峰'],
    ja: ['地尾峰（チミボン）', '終達里の村の先に牛島と城山日出峰が見えるオルム'],
    ru: ['Чимибон', 'Холм над Чондаль-ри с видом на Удо и Сонсан'] } },
  { id: 'darangswi', regionId: EAST, category: '오름', at: [33.4777, 126.8215], elevation: 382, art: 'oreum', tip: 'windy', text: {
    ko: ['다랑쉬오름', '둥글고 깊은 분화구로 이름난 구좌의 오름'],
    en: ['Darangswi Oreum', 'Gujwa cone known for its round, deep crater'],
    vi: ['Darangswi Oreum', 'Ngọn đồi ở Gujwa nổi tiếng với miệng núi lửa tròn và sâu'],
    zh: ['月郎峰', '以圆而深的火山口闻名的旧左小火山'],
    ja: ['タランシオルム（月郎峰）', '丸く深い火口で知られる旧左のオルム'],
    ru: ['Орым Тарансви', 'Холм в Куджва с круглым и глубоким кратером'] } },
  { id: 'abu-oreum', regionId: EAST, category: '오름', at: [33.4476, 126.7797], elevation: 301, art: 'oreum', tip: 'windy', text: {
    ko: ['아부오름', '짧게 올라 분화구 안 삼나무 숲을 내려다보는 오름'],
    en: ['Abu Oreum', 'A short climb to look down on cedars growing inside the crater'],
    vi: ['Abu Oreum', 'Leo ngắn là nhìn thấy hàng tuyết tùng trong miệng núi lửa'],
    zh: ['阿父岳', '短途登顶即可俯瞰火山口内杉树林的小火山'],
    ja: ['アブオルム', '短い登りで、火口の中の杉林を見下ろせるオルム'],
    ru: ['Орым Абу', 'Короткий подъём, а внутри кратера растут криптомерии'] } },
  { id: 'honinji', regionId: EAST, category: '숲길', at: [33.4154, 126.8945], elevation: 30, art: 'forest', text: {
    ko: ['혼인지', '제주 세 신인의 혼인 전설이 깃든 연못과 정원 산책길'],
    en: ['Honinji Pond', 'Pond and garden walk tied to Jeju’s founding wedding legend'],
    vi: ['Ao Honinji', 'Ao và vườn dạo gắn với truyền thuyết hôn lễ khai quốc của Jeju'],
    zh: ['婚姻池', '流传济州三神人成婚传说的池塘与花园步道'],
    ja: ['婚姻池', '済州の三神人の婚姻伝説が残る池と庭の散歩道'],
    ru: ['Пруд Хонинджи', 'Пруд и сад, связанные с легендой о свадьбе основателей Чеджу'] } },
  { id: 'siheung-haenyeo', regionId: EAST, category: '실내/전시', at: [33.478, 126.9082], elevation: 5, art: 'haenyeo', tip: 'call', text: {
    ko: ['시흥해녀의집', '조개죽으로 이름난 성산 바닷가 해녀 식당'],
    en: ['Siheung Haenyeo House', 'Seaside haenyeo diner in Seongsan known for clam porridge'],
    vi: ['Nhà hải nữ Siheung', 'Quán hải nữ ven biển Seongsan nổi tiếng với cháo nghêu'],
    zh: ['始兴海女之家', '以蛤蜊粥闻名的城山海边海女餐厅'],
    ja: ['始興海女の家', '貝粥で知られる城山の海辺の海女食堂'],
    ru: ['Дом хэнё Сихын', 'Кафе ныряльщиц у моря в Сонсане, известное кашей с моллюсками'] } },

  /* ── 애월·한림 (한경 포함) ── */
  { id: 'gwakji', regionId: WEST, category: '해변', at: [33.4512, 126.3051], elevation: 3, art: 'coast', text: {
    ko: ['곽지해수욕장', '한담해안산책로와 이어지는 넓은 모래 해변'],
    en: ['Gwakji Beach', 'Wide sandy beach at the end of the Handam coastal walk'],
    vi: ['Bãi biển Gwakji', 'Bãi cát rộng nối với đường dạo biển Handam'],
    zh: ['郭支海水浴场', '与汉潭海岸步道相连的宽阔沙滩'],
    ja: ['郭支海水浴場', '漢潭海岸散策路につながる広い砂浜'],
    ru: ['Пляж Квакчи', 'Широкий песчаный пляж, куда выходит прибрежная тропа Хандам'] } },
  { id: 'geumneung', regionId: WEST, category: '해변', at: [33.3918, 126.2384], elevation: 3, art: 'coast', text: {
    ko: ['금능해수욕장', '비양도가 보이는, 협재 바로 옆의 얕은 바다'],
    en: ['Geumneung Beach', 'Shallow water next to Hyeopjae, facing Biyangdo island'],
    vi: ['Bãi biển Geumneung', 'Biển nông cạnh Hyeopjae, nhìn ra đảo Biyangdo'],
    zh: ['金陵海水浴场', '紧邻挟才、可望见飞扬岛的浅海'],
    ja: ['金陵海水浴場', '飛揚島が見える、挟才のすぐ隣の浅い海'],
    ru: ['Пляж Кымнын', 'Мелководье рядом с Хёпчжэ с видом на остров Пиянъдо'] } },
  { id: 'wollyeong', regionId: WEST, category: '해변', at: [33.3775, 126.2147], elevation: 5, art: 'coast', text: {
    ko: ['월령리 선인장군락', '검은 바위 사이로 선인장이 자라는 바닷가 나무 산책길'],
    en: ['Wollyeong-ri Cactus Colony', 'Seaside boardwalk where wild cacti grow among black rocks'],
    vi: ['Bãi xương rồng Wollyeong-ri', 'Lối gỗ ven biển, xương rồng dại mọc giữa đá đen'],
    zh: ['月令里仙人掌群落', '黑岩间长满仙人掌的海边木栈道'],
    ja: ['月令里サボテン群落', '黒い岩の間にサボテンが育つ海辺の木道'],
    ru: ['Кактусы Воллён-ри', 'Настил у моря, где среди чёрных скал растут дикие кактусы'] } },
  { id: 'sinchang', regionId: WEST, category: '해변', at: [33.3411, 126.1725], elevation: 5, art: 'coast', tip: 'windy', text: {
    ko: ['신창풍차해안도로', '바다 위 풍력발전기를 따라 달리는 노을 해안도로'],
    en: ['Sinchang Windmill Coast Road', 'Sunset coast road lined with turbines standing in the sea'],
    vi: ['Đường biển cối xay gió Sinchang', 'Đường ven biển ngắm hoàng hôn dọc hàng tua-bin gió'],
    zh: ['新昌风车海岸公路', '沿海上风车行驶、欣赏晚霞的海岸公路'],
    ja: ['新昌風車海岸道路', '海の上の風車に沿って走る夕日の海岸道路'],
    ru: ['Дорога ветряков Синчхан', 'Прибрежная дорога вдоль ветряков в море, красивые закаты'] } },
  { id: 'suwolbong', regionId: WEST, category: '오름', at: [33.2946, 126.1632], elevation: 78, art: 'oreum', tip: 'windy', text: {
    ko: ['수월봉', '화산재 절벽과 차귀도 노을을 보는 낮은 봉우리'],
    en: ['Suwolbong Peak', 'Low peak with volcanic-ash cliffs and sunset views of Chagwido'],
    vi: ['Đỉnh Suwolbong', 'Đỉnh thấp có vách tro núi lửa, ngắm hoàng hôn Chagwido'],
    zh: ['水月峰', '可看火山灰断崖与遮归岛晚霞的低矮山峰'],
    ja: ['水月峰', '火山灰の断崖と遮帰島の夕日が見える低い峰'],
    ru: ['Пик Сувольбон', 'Невысокий пик со скалами из пепла и закатом над Чагвидо'] } },
  { id: 'jeoji', regionId: WEST, category: '오름', at: [33.3341, 126.2509], elevation: 239, art: 'forest', text: {
    ko: ['저지오름', '숲 그늘을 따라 한 바퀴 도는 한경의 숲 오름'],
    en: ['Jeoji Oreum', 'Forested cone in Hangyeong with a shady loop trail'],
    vi: ['Jeoji Oreum', 'Ngọn đồi rừng ở Hangyeong với đường vòng rợp bóng cây'],
    zh: ['楮旨岳', '沿树荫环行一圈的翰京森林小火山'],
    ja: ['楮旨オルム', '木陰の道を一周する、翰京の森のオルム'],
    ru: ['Орым Чоджи', 'Лесистый холм в Хангёне с тенистой круговой тропой'] } },
  { id: 'jeongmul', regionId: WEST, category: '오름', at: [33.3385, 126.3296], elevation: 466, art: 'oreum', tip: 'windy', text: {
    ko: ['정물오름', '금오름 옆, 서쪽 들판이 넓게 보이는 한적한 오름'],
    en: ['Jeongmul Oreum', 'Quiet neighbour of Geum Oreum with wide views of the west'],
    vi: ['Jeongmul Oreum', 'Đồi vắng cạnh Geum Oreum, nhìn rộng ra đồng cỏ phía tây'],
    zh: ['井水岳', '今岳旁的幽静小火山，可眺望西部原野'],
    ja: ['チョンムルオルム', '今オルムの隣、西の野原を広く見渡せる静かなオルム'],
    ru: ['Орым Чонмуль', 'Тихий сосед Кым-орыма с широким видом на запад острова'] } },
  { id: 'hangpaduri', regionId: WEST, category: '숲길', at: [33.4526, 126.4082], elevation: 160, art: 'forest', text: {
    ko: ['항파두리 항몽유적지', '고려 삼별초의 흙성과 계절 꽃밭을 걷는 유적지'],
    en: ['Hangpaduri Fortress Site', 'Goryeo-era earthen fort with seasonal flower fields'],
    vi: ['Di tích Hangpaduri', 'Thành đất thời Goryeo cùng cánh đồng hoa theo mùa'],
    zh: ['缸坡头里抗蒙遗址', '漫步高丽三别抄土城与四季花田的遗址'],
    ja: ['缸坡頭里抗蒙遺跡地', '高麗・三別抄の土城と季節の花畑を歩く遺跡'],
    ru: ['Крепость Ханпхадури', 'Земляная крепость эпохи Корё и сезонные цветочные поля'] } },
  { id: 'jeju-modern-art', regionId: WEST, category: '실내/전시', at: [33.3397, 126.2658], elevation: 130, art: 'house', tip: 'monday', text: {
    ko: ['제주현대미술관', '저지문화예술인마을 안의 미술관'],
    en: ['Jeju Museum of Contemporary Art', 'Art museum inside the Jeoji artists’ village'],
    vi: ['Bảo tàng Nghệ thuật Đương đại Jeju', 'Bảo tàng trong làng nghệ sĩ Jeoji'],
    zh: ['济州现代美术馆', '位于楮旨文化艺术人村的美术馆'],
    ja: ['済州現代美術館', '楮旨文化芸術人村にある美術館'],
    ru: ['Музей современного искусства Чеджу', 'Музей в деревне художников Чоджи'] } },

  /* ── 서귀포·중문 (안덕·대정 포함) ── */
  { id: 'jeongbang', regionId: SOUTH, category: '해변', at: [33.2449, 126.5715], elevation: 20, art: 'coast', tip: 'waves', text: {
    ko: ['정방폭포', '바다로 바로 떨어지는 시원한 폭포'],
    en: ['Jeongbang Waterfall', 'A waterfall that drops straight toward the sea'],
    vi: ['Thác Jeongbang', 'Thác nước đổ thẳng ra phía biển'],
    zh: ['正房瀑布', '直接泻向大海的壮观瀑布'],
    ja: ['正房滝', '海へ直接落ちる豪快な滝'],
    ru: ['Водопад Чонбан', 'Водопад, падающий прямо к морю'] } },
  { id: 'eongtto', regionId: SOUTH, category: '숲길', at: [33.26843, 126.49996], elevation: 240, art: 'forest', tip: 'afterRain', text: {
    ko: ['엉또폭포', '큰비가 온 뒤에만 나타나는 높이 50m의 폭포'],
    en: ['Eongtto Falls', 'A 50m waterfall that appears only after heavy rain'],
    vi: ['Thác Eongtto', 'Thác cao 50m chỉ xuất hiện sau khi mưa lớn'],
    zh: ['Eongtto瀑布', '只在大雨过后出现的50米高瀑布'],
    ja: ['オントポッポ（オント滝）', '大雨の後だけ現れる高さ50mの滝'],
    ru: ['Водопад Онтто', 'Водопад высотой 50 м, который появляется только после сильного дождя'] } },
  { id: 'jejigi', regionId: SOUTH, category: '오름', at: [33.2418, 126.6093], elevation: 92, art: 'oreum', tip: 'noParking', text: {
    ko: ['제지기오름', '보목포구와 섶섬이 내려다보이는 작은 마을 오름'],
    en: ['Jejigi Oreum', 'Small village cone overlooking Bomok port and Seopseom islet'],
    vi: ['Jejigi Oreum', 'Đồi nhỏ trong làng nhìn xuống cảng Bomok và đảo Seopseom'],
    zh: ['贮藏岳 Jejigi', '俯瞰甫木浦口与森岛的村中小火山'],
    ja: ['チェジギオルム', '甫木の港とソプ島を見下ろす村の小さなオルム'],
    ru: ['Орым Чеджиги', 'Небольшой холм над портом Помок и островком Сопсом'] } },
  { id: 'bomok-haenyeo', regionId: SOUTH, category: '실내/전시', at: [33.2392, 126.6069], elevation: 5, art: 'haenyeo', tip: 'call', text: {
    ko: ['보목해녀의집', '보목포구 옆, 자리물회로 이름난 해녀 식당'],
    en: ['Bomok Haenyeo House', 'Haenyeo diner by Bomok port known for cold raw damselfish soup'],
    vi: ['Nhà hải nữ Bomok', 'Quán hải nữ cạnh cảng Bomok, nổi tiếng món gỏi cá nước lạnh'],
    zh: ['甫木海女之家', '甫木浦口旁，以雀鲷冷汤生鱼片闻名的海女餐厅'],
    ja: ['甫木海女の家', '甫木港のそば、スズメダイの水刺身で知られる海女食堂'],
    ru: ['Дом хэнё Помок', 'Кафе у порта Помок, известное холодным супом с сырой рыбой'] } },
  { id: 'gunsan', regionId: SOUTH, category: '오름', at: [33.2531, 126.3702], elevation: 334, art: 'oreum', tip: 'windy', text: {
    ko: ['군산오름', '산방산과 한라산이 함께 보이는 안덕의 전망 오름'],
    en: ['Gunsan Oreum', 'Andeok viewpoint facing both Sanbangsan and Hallasan'],
    vi: ['Gunsan Oreum', 'Điểm ngắm cảnh ở Andeok, thấy cả Sanbangsan và Hallasan'],
    zh: ['军山岳', '可同时眺望山房山与汉拿山的安德观景小火山'],
    ja: ['軍山オルム', '山房山と漢拏山が一緒に見える安徳の展望オルム'],
    ru: ['Орым Кунсан', 'Смотровой холм в Андоке: видны и Санбансан, и Халласан'] } },
  { id: 'andeok-valley', regionId: SOUTH, category: '숲길', at: [33.2573, 126.3525], elevation: 60, art: 'forest', text: {
    ko: ['안덕계곡', '바위 절벽과 상록수 숲 사이로 물이 흐르는 계곡'],
    en: ['Andeok Valley', 'Stream valley between rock walls and evergreen forest'],
    vi: ['Thung lũng Andeok', 'Khe suối giữa vách đá và rừng thường xanh'],
    zh: ['安德溪谷', '溪水流过岩壁与常绿林的溪谷'],
    ja: ['安徳渓谷', '岩壁と常緑樹の森の間を水が流れる渓谷'],
    ru: ['Долина Андок', 'Ручей между скальными стенами и вечнозелёным лесом'] } },
  { id: 'sagye-coast', regionId: SOUTH, category: '해변', at: [33.2246, 126.2993], elevation: 5, art: 'coast', text: {
    ko: ['사계해안', '산방산과 형제섬을 보며 달리는 해안도로'],
    en: ['Sagye Coast', 'Coast road with views of Sanbangsan and the Hyeongjeseom islets'],
    vi: ['Bờ biển Sagye', 'Đường ven biển nhìn ra Sanbangsan và đảo Hyeongjeseom'],
    zh: ['沙溪海岸', '一路可望山房山与兄弟岛的海岸公路'],
    ja: ['沙渓海岸', '山房山と兄弟島を眺めて走る海岸道路'],
    ru: ['Побережье Сагё', 'Прибрежная дорога с видом на Санбансан и острова Хёнджесом'] } },
  { id: 'songaksan', regionId: SOUTH, category: '해변', at: [33.2043, 126.2893], elevation: 40, art: 'coast', tip: 'windy', text: {
    ko: ['송악산 둘레길', '마라도와 가파도가 보이는 해안 절벽 산책길'],
    en: ['Songaksan Trail', 'Clifftop walk with views of Marado and Gapado'],
    vi: ['Đường vòng Songaksan', 'Lối đi trên vách biển, nhìn ra Marado và Gapado'],
    zh: ['松岳山环山路', '可望见马罗岛与加波岛的海崖步道'],
    ja: ['松岳山トゥルレ道', '馬羅島と加波島が見える海岸絶壁の散歩道'],
    ru: ['Тропа Сонаксан', 'Прогулка по обрыву с видом на Марадо и Капхадо'] } },
  { id: 'chusa', regionId: SOUTH, category: '실내/전시', at: [33.25, 126.2783], elevation: 40, art: 'house', tip: 'monday', text: {
    ko: ['제주추사관', '추사 김정희의 글씨와 유배 생활을 보는 전시관'],
    en: ['Jeju Chusa Memorial Hall', 'Calligraphy and exile years of the scholar Kim Jeong-hui'],
    vi: ['Nhà lưu niệm Chusa Jeju', 'Thư pháp và những năm lưu đày của học giả Kim Jeong-hui'],
    zh: ['济州秋史馆', '展示秋史金正喜书法与流放生活的展馆'],
    ja: ['済州秋史館', '秋史・金正喜の書と流刑時代を紹介する展示館'],
    ru: ['Мемориал Чхуса', 'Каллиграфия и годы ссылки учёного Ким Джонхи'] } },
  { id: 'gotjawal-park', regionId: SOUTH, category: '숲길', at: [33.2832, 126.2736], elevation: 120, art: 'forest', tip: 'shoes', text: {
    ko: ['제주곶자왈도립공원', '용암 바위 위에 자란 제주만의 숲, 곶자왈'],
    en: ['Jeju Gotjawal Provincial Park', 'Gotjawal: Jeju’s own forest growing over lava rock'],
    vi: ['Công viên Gotjawal Jeju', 'Gotjawal, khu rừng riêng có của Jeju mọc trên đá dung nham'],
    zh: ['济州Gotjawal道立公园', '生长在熔岩之上、济州独有的森林'],
    ja: ['済州コッチャワル道立公園', '溶岩の上に育った済州ならではの森'],
    ru: ['Парк Коччаваль', 'Коччаваль — особый лес Чеджу, выросший на лаве'] } },

  /* ── 제주시권 (조천 포함) ── */
  { id: 'hamdeok', regionId: NORTH, category: '해변', at: [33.5432, 126.6699], elevation: 3, art: 'coast', text: {
    ko: ['함덕해수욕장', '서우봉 옆, 얕고 맑은 에메랄드빛 바다'],
    en: ['Hamdeok Beach', 'Clear, shallow emerald water beside Seoubong hill'],
    vi: ['Bãi biển Hamdeok', 'Biển xanh ngọc trong và nông bên đồi Seoubong'],
    zh: ['咸德海水浴场', '犀牛峰旁清澈的翡翠色浅海'],
    ja: ['咸徳海水浴場', '犀牛峰の隣、浅く澄んだエメラルド色の海'],
    ru: ['Пляж Хамдок', 'Чистое изумрудное мелководье у холма Соубон'] } },
  { id: 'dodubong', regionId: NORTH, category: '오름', at: [33.508, 126.4684], elevation: 65, art: 'oreum', text: {
    ko: ['도두봉', '공항과 바다가 함께 보이는, 짧게 오르는 봉우리'],
    en: ['Dodubong Peak', 'A short climb with views of the airport and the sea'],
    vi: ['Đỉnh Dodubong', 'Leo ngắn, nhìn thấy cả sân bay và biển'],
    zh: ['道头峰', '短途登顶，可同时看到机场与大海'],
    ja: ['道頭峰', '空港と海が一緒に見える、短く登れる峰'],
    ru: ['Пик Тодубон', 'Короткий подъём с видом на аэропорт и море'] } },
  { id: 'samyang', regionId: NORTH, category: '해변', at: [33.5265, 126.586], elevation: 3, art: 'coast', text: {
    ko: ['삼양해수욕장', '검은 모래가 깔린 동네 바다'],
    en: ['Samyang Black Sand Beach', 'Neighbourhood beach with black volcanic sand'],
    vi: ['Bãi cát đen Samyang', 'Bãi biển địa phương với cát núi lửa đen'],
    zh: ['三阳黑沙海滩', '铺满黑色火山沙的社区海滩'],
    ja: ['三陽海水浴場', '黒い砂が広がる地元の海'],
    ru: ['Пляж Самян', 'Местный пляж с чёрным вулканическим песком'] } },
  { id: 'national-museum', regionId: NORTH, category: '실내/전시', at: [33.5135, 126.5489], elevation: 40, art: 'house', tip: 'monday', text: {
    ko: ['국립제주박물관', '제주의 역사와 문화를 무료로 보는 박물관'],
    en: ['Jeju National Museum', 'Free museum on Jeju’s history and culture'],
    vi: ['Bảo tàng Quốc gia Jeju', 'Bảo tàng miễn phí về lịch sử và văn hóa Jeju'],
    zh: ['国立济州博物馆', '免费了解济州历史与文化的博物馆'],
    ja: ['国立済州博物館', '済州の歴史と文化を無料で見られる博物館'],
    ru: ['Национальный музей Чеджу', 'Бесплатный музей истории и культуры Чеджу'] } },
  { id: 'stone-park', regionId: NORTH, category: '숲길', at: [33.4497, 126.6592], elevation: 370, art: 'forest', tip: 'monday', text: {
    ko: ['제주돌문화공원', '제주 돌과 설문대할망 이야기를 걸으며 보는 공원'],
    en: ['Jeju Stone Park', 'Walk among Jeju stones and the legend of Seolmundae Halmang'],
    vi: ['Công viên Đá Jeju', 'Dạo giữa đá Jeju và truyền thuyết bà Seolmundae'],
    zh: ['济州石文化公园', '边走边看济州石头与雪门台婆婆传说的公园'],
    ja: ['済州石文化公園', '済州の石とソルムンデハルマンの物語を歩いて見る公園'],
    ru: ['Парк камней Чеджу', 'Прогулка среди камней Чеджу и легенд о Сольмундэ'] } },
  { id: 'dongbaek-dongsan', regionId: NORTH, category: '숲길', at: [33.5097, 126.7157], elevation: 140, art: 'camellia', camellia: [3, 4], text: {
    ko: ['선흘 동백동산', '동백나무와 습지를 품은 선흘리 곶자왈 숲'],
    en: ['Seonheul Dongbaek Dongsan', 'Gotjawal forest in Seonheul with camellias and wetlands'],
    vi: ['Rừng Dongbaek Dongsan Seonheul', 'Rừng gotjawal ở Seonheul có hoa trà và đầm nước'],
    zh: ['善屹冬柏东山', '善屹里的Gotjawal森林，拥有山茶树与湿地'],
    ja: ['善屹 椿の丘（トンベクトンサン）', '椿と湿地を抱く善屹里のコッチャワルの森'],
    ru: ['Лес Тонбэк-тонсан', 'Лес коччаваль в Сонхыле с камелиями и болотцами'] } },

  /* ── 한라산·산간 ── */
  { id: 'eoseungsaengak', regionId: HALLA, category: '오름', at: [33.3966, 126.4893], elevation: 1169, art: 'oreum', tip: 'winter', text: {
    ko: ['어승생악', '어리목에서 짧게 올라 한라산을 마주 보는 오름'],
    en: ['Eoseungsaengak', 'A short climb from Eorimok, facing Hallasan'],
    vi: ['Eoseungsaengak', 'Leo ngắn từ Eorimok, đối diện núi Hallasan'],
    zh: ['御乘生岳', '从御里牧短途登顶，正对汉拿山'],
    ja: ['御乗生岳（オスンセンアク）', 'オリモクから短く登り、漢拏山を正面に見るオルム'],
    ru: ['Осынсэнак', 'Короткий подъём от Оримока с видом на Халласан'] } },
  { id: 'halla-ecoforest', regionId: HALLA, category: '숲길', at: [33.4309, 126.5984], elevation: 600, art: 'forest', text: {
    ko: ['한라생태숲', '한라산 나무와 풀을 편하게 걸으며 보는 숲'],
    en: ['Halla Eco-Forest', 'Easy walks among the trees and plants of Hallasan'],
    vi: ['Rừng sinh thái Halla', 'Đi dạo nhẹ nhàng giữa cây cỏ của Hallasan'],
    zh: ['汉拿生态林', '轻松漫步，观赏汉拿山草木的森林'],
    ja: ['漢拏生態林', '漢拏山の木や草を見ながら楽に歩ける森'],
    ru: ['Эколес Халла', 'Лёгкие прогулки среди деревьев и трав Халласана'] } },
  { id: 'donnaeko', regionId: HALLA, category: '숲길', at: [33.3001, 126.5828], elevation: 280, art: 'forest', text: {
    ko: ['돈내코', '상록수 숲을 지나 원앙폭포로 가는 계곡'],
    en: ['Donnaeko Valley', 'Evergreen valley leading to Wonang Falls'],
    vi: ['Thung lũng Donnaeko', 'Thung lũng rừng thường xanh dẫn đến thác Wonang'],
    zh: ['敦乃克溪谷', '穿过常绿林通往鸳鸯瀑布的溪谷'],
    ja: ['トンネコ渓谷', '常緑樹の森を抜けて鴛鴦滝へ向かう渓谷'],
    ru: ['Долина Тоннэко', 'Вечнозелёная долина с тропой к водопаду Вонан'] } },
  { id: 'healing-forest', regionId: HALLA, category: '숲길', at: [33.2905, 126.5304], elevation: 320, art: 'forest', tip: 'reserve', text: {
    ko: ['서귀포 치유의숲', '편백나무 사이를 천천히 걷는 산림 휴양 숲'],
    en: ['Seogwipo Healing Forest', 'Slow walks among tall cypress trees'],
    vi: ['Rừng trị liệu Seogwipo', 'Đi bộ thong thả giữa rừng bách cao'],
    zh: ['西归浦治愈之林', '在扁柏林间慢慢散步的森林'],
    ja: ['西帰浦 癒やしの森', 'ヒノキの間をゆっくり歩く森'],
    ru: ['Целебный лес Согвипхо', 'Неспешные прогулки среди высоких кипарисовиков'] } },
];

export const LOCAL_SPOTS: readonly Spot[] = ROWS.map(({ id, regionId, category, at, elevation, tip, camellia, text }) => ({
  id,
  regionId,
  name: text.ko[0],
  category,
  position: at,
  elevation,
  description: text.ko[1],
  tip: tip && TIPS[tip].ko,
  seasonal: camellia && { months: camellia, text: CAMELLIA_NOW.ko },
}));

export const LOCAL_ART: Record<string, SpotArt> = Object.fromEntries(ROWS.map(({ id, art }) => [id, art]));

/** 다른 언어 사전(places.spots)에 넣을 이름·소개 */
export const localSpotTexts = (lang: SpotLang): Record<string, SpotText> =>
  Object.fromEntries(
    ROWS.map(({ id, tip, camellia, text }) => [
      id,
      { name: text[lang][0], description: text[lang][1], tip: tip && TIPS[tip][lang], seasonal: camellia && CAMELLIA_NOW[lang] },
    ]),
  );
