import type { Messages } from './ko';

/*
 * Tiếng Việt — cùng cấu trúc với ko.ts (Messages).
 * Giữ nguyên các chỗ giữ chỗ trong ngoặc nhọn như `{name}`.
 */

export const vi: Messages = {
  meta: {
    title: 'Honjeo Malgeum · Bản đồ Thời tiết Trực tiếp & Du lịch Jeju',
    description: 'Tìm nơi có nắng gần nhất khi Jeju đang mưa',
  },

  common: {
    appName: 'Honjeo Malgeum',
    tagline: 'Bản đồ Thời tiết Trực tiếp & Du lịch Jeju',
    skipToContent: 'Chuyển đến nội dung chính',
    language: 'Ngôn ngữ',
    close: 'Đóng',
    openNewWindow: 'Mở trong cửa sổ mới',
    retry: 'Thử lại',
    refresh: 'Làm mới',
    current: 'Hiện tại',
    minutes: (n: number) => `${n} phút`,
    aboutMinutes: (n: number) => `khoảng ${n} phút`,
    byCar: (n: number) => `khoảng ${n} phút lái xe`,
    arriveAt: (time: string) => `đến lúc ${time}`,
    places: (n: number) => `${n} điểm`,
    observedAt: (time: string) => `Quan trắc lúc ${time}`,
  },

  /** Bắt đầu từ Chủ nhật */
  weekdays: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],

  weather: {
    sky: { clear: 'Nắng', partlyCloudy: 'Nhiều mây', overcast: 'Âm u' },
    precip: {
      none: 'Không',
      rain: 'Mưa',
      rainSnow: 'Mưa/Tuyết',
      snow: 'Tuyết',
      shower: 'Mưa rào',
      drizzle: 'Mưa phùn',
      drizzleSnow: 'Mưa phùn·Tuyết',
      snowFlurry: 'Tuyết nhẹ',
    },
    strongWind: 'Gió mạnh',
    withStrongWind: (base: string) => `${base}·Gió mạnh`,
    noPrecip: 'Không mưa',
    precipAmount: (label: string, mm: number) => `${label} ${mm}mm`,
    tone: { sunny: 'Nắng', cloudy: 'Mây·Âm u', rainy: 'Mưa·Gió mạnh' },
    /** 16 hướng, bắt đầu từ Bắc theo chiều kim đồng hồ */
    windDirs: [
      'Bắc',
      'Bắc Đông Bắc',
      'Đông Bắc',
      'Đông Đông Bắc',
      'Đông',
      'Đông Đông Nam',
      'Đông Nam',
      'Nam Đông Nam',
      'Nam',
      'Nam Tây Nam',
      'Tây Nam',
      'Tây Tây Nam',
      'Tây',
      'Tây Tây Bắc',
      'Tây Bắc',
      'Bắc Tây Bắc',
    ],
    windFrom: (dir: string) => `gió ${dir}`,
    windSpeed: (value: number) => `Tốc độ gió ${value}m/s`,
    wind: (value: number) => `Gió ${value}m/s`,
    humidity: (value: number) => `Độ ẩm ${value}%`,
  },

  category: { 해변: 'Bãi biển', 오름: 'Oreum (núi lửa)', 숲길: 'Đường rừng', '실내/전시': 'Trong nhà', all: 'Tất cả' },

  suitability: {
    good: 'Đi ngay rất hợp',
    caution: 'Chú ý gió (mang áo mưa)',
    avoid: 'Mưa·gió mạnh – nên tránh',
  },

  assess: {
    indoorDanger: (p: { wind: number }) => `Mưa lớn·gió mạnh (${p.wind}m/s), di chuyển rất nguy hiểm`,
    indoorRain: () => 'Tham quan trong nhà OK · Nhớ mang ô khi đi bộ từ bãi đỗ xe',
    indoorWindy: (p: { wind: number }) => `Gió mạnh (${p.wind}m/s) · Nên tham quan trong nhà`,
    indoorGood: () => 'Điểm tham quan trong nhà, không lo thời tiết',
    forestLightRain: (p: { rain: number }) =>
      `Mưa nhẹ${p.rain > 0 ? ` (${p.rain}mm/h)` : ''} · Rừng chắn mưa gió, chỉ cần áo mưa`,
    snowing: () => 'Đang có tuyết · Đường trơn, tầm nhìn kém',
    raining: (p: { rain: number }) => `Đang mưa${p.rain > 0 ? ` (${p.rain}mm/h)` : ''}`,
    coastStorm: (p: { wind: number }) => `Gió mạnh ven biển ${p.wind}m/s · Sóng và bọt nước dữ dội`,
    ridgeStorm: (p: { wind: number }) => `Gió mạnh ${p.wind}m/s · Sườn núi và đỉnh rất nguy hiểm`,
    forestStorm: (p: { wind: number }) => `Gió mạnh ${p.wind}m/s · Cẩn thận cành cây rơi`,
    windy: (p: { wind: number }) => `Gió ${p.wind}m/s · Mang áo gió và áo mưa`,
    highPop: (p: { pop: number }) => `Khả năng mưa ${p.pop}% · Nhớ mang áo mưa`,
    clearCalm: () => 'Trời nắng, gió nhẹ · Đi ngay kẻo lỡ!',
    cloudyOk: () => 'Có mây nhưng không lo mưa gió',
  },

  scenario: {
    A: {
      tagline: 'TP Jeju mưa · Seogwipo nắng',
      description:
        'Gió mùa Tây Bắc dồn mây mưa vào sườn bắc Hallasan, còn phía nam bên kia núi thì quang đãng – kiểu “Bắc núi mưa · Nam núi nắng”',
    },
    B: {
      tagline: 'Phía Đông mưa · Phía Tây nắng',
      description:
        'Gió đông từ vùng áp thấp đi qua phía nam gây mưa ở bờ biển phía đông, còn phía tây Hallasan nằm trong vùng khuất mưa nên trời nắng',
    },
  },

  header: {
    modeGroup: 'Chế độ dữ liệu · Thử kịch bản',
    live: 'Trực tiếp',
    liveCaption: 'API KMA',
    scenario: (id: string) => `Kịch bản ${id}`,
    liveDisabled: 'Thêm KMA_API_KEY vào file .env để dùng chế độ trực tiếp',
    trustLiveTitle: 'Đối chiếu thời tiết bằng số liệu quan trắc tức thời của KMA và CCTV ven biển·đường bộ',
    trustSimTitle: 'Ở chế độ trực tiếp, thời tiết được đối chiếu bằng số liệu quan trắc tức thời của KMA và CCTV ven biển·đường bộ',
    trustShort: 'Số liệu KMA + CCTV ven biển·đường bộ',
    trustLong: 'Kết nối API quan trắc tức thời KMA + xác minh bằng CCTV trực tiếp ven biển·đường bộ Jeju',
    nowTime: 'Giờ hiện tại',
    autoRefresh: (time: string) => `Quan trắc lúc ${time} · Tự cập nhật mỗi 10 phút`,
    connecting: 'Đang kết nối dữ liệu trực tiếp…',
    liveOn: 'Đang cập nhật trực tiếp',
    apiFallback: 'Chưa kết nối API → Mô phỏng',
    simTitle: 'Dữ liệu giả lập để thử ngay mà không cần API key. Không phải số liệu quan trắc thực.',
    simPill: (id: string) => `Dữ liệu mô phỏng · Kịch bản ${id}`,
  },

  hero: {
    whereAreYou: 'Bạn đang ở đâu?',
    locate: '📍 Tự động đặt vị trí của tôi',
    regionOption: (p: { name: string; direction: string; cond: string; temp: number }) =>
      `${p.name} (${p.direction}) · ${p.cond} ${p.temp}°C`,
    /** Chỗ giữ chỗ: {name} {cond} {temp} {wind} {emoji} */
    currentPart: (_name: string) => 'Hiện tại ở {name}: {cond} ({temp}, {wind}) {emoji}',
    /** Chỗ giữ chỗ: {current} {shelter} */
    stay: '{current} — Nơi bạn đang ở chính là {shelter}!',
    shelterWord: 'điểm trốn mưa',
    /** Chỗ giữ chỗ: {current} {arrow} {minutes} {dest} {cond} {temp} {emoji} */
    escape: (p: { destName: string; destCond: string; urgent: boolean }) =>
      `{current}{arrow}{dest} (khoảng {minutes} lái xe) đang {cond} ({temp}) {emoji}. ${
        p.urgent ? 'Lên đường ngay thôi!' : 'Đi đón nắng thôi!'
      }`,
    dry: (_p: { destName: string; destCond: string }) =>
      '{current}{arrow}Chưa có nơi nắng, nhưng {dest} (khoảng {minutes} lái xe) không mưa, trời {cond} ({temp}) {emoji}. Hãy di chuyển để tránh mưa!',
    allRainy: 'Toàn đảo đang mưa·gió mạnh 🌧️ Hãy ưu tiên các điểm tham quan trong nhà.',
    noneHere: '{current} — Hiện không vùng nào nắng, nhưng ở đây không mưa. Hãy tham quan các điểm gần bạn.',
    /** Chỗ giữ chỗ: {name} {desc} {time} */
    subline: '{name} · {desc} · Đi ngay sẽ đến lúc {time}',
    goodNow: 'Nên đi ngay: {names}',
    night: 'Trời đã tối · Ban đêm nên hạn chế ra biển·leo oreum, hãy dùng thông tin này để lên lịch cho ngày mai',
    showSpots: 'Xem điểm tham quan gợi ý',
    checkCctv: 'Xem bầu trời qua CCTV',
    routeTitle: 'Lộ trình trốn mưa',
    here: 'Bạn ở đây',
    shelter: 'Điểm trốn mưa',
    islandNow: 'Toàn đảo lúc này',
    overviewTitle: 'Thời tiết từng vùng',
    altStay: 'Nơi nắng khác gần đây',
    altDry: 'Lựa chọn khác',
    altEscape: 'Nơi nắng khác',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 Bạn đang ở ${p.here} → nơi nắng gần nhất: ${p.dest} (khoảng ${p.minutes} phút lái xe)`,
    toastLocatedSunny: (here: string) => `📍 Bạn đang ở ${here} · ở đây đang nắng ☀️`,
    locating: 'Đang xác định vị trí…',
    regionsTitle: 'Thời tiết trực tiếp theo vùng',
    regionsHint: 'Chạm vào thẻ để xem thời tiết các điểm tham quan bên dưới',
    travelFrom: (name: string) => `Thời gian di chuyển tính từ ${name}`,
    toastLocated: (name: string) => `Đã đặt vị trí hiện tại là ${name}`,
    gpsFallback: {
      outside: 'Bạn đang ở ngoài đảo Jeju nên tạm đặt vị trí tại Sân bay Quốc tế Jeju (Thành phố Jeju)',
      denied: 'Quyền vị trí đang tắt nên tạm đặt vị trí tại Sân bay Quốc tế Jeju (Thành phố Jeju)',
      unsupported: 'Trình duyệt không hỗ trợ định vị nên tạm đặt vị trí tại Sân bay Quốc tế Jeju (Thành phố Jeju)',
      failed: 'Chưa tìm được vị trí nên tạm đặt tại Sân bay Quốc tế Jeju (Thành phố Jeju)',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `Chọn ${p.name} — ${p.cond} ${p.temp} độ`,
    cctvAria: (name: string) => `Xem CCTV trực tiếp ${name}`,
    cctvTitle: 'Xem bầu trời qua CCTV',
    windSr: 'Tốc độ gió',
    precipSr: 'Lượng mưa',
    currentBadge: '📍 Bạn ở đây',
    recommendedBadge: '☀️ Nên đến',
  },

  festival: {
    title: (region: string) => `Sự kiện & lễ hội ở ${region}`,
    legend: 'Sự kiện & lễ hội',
    pin: (name: string) => `Sự kiện: ${name}`,
    ongoing: 'Đang diễn ra',
    endsToday: 'Kết thúc hôm nay',
    startsIn: (days: number) => (days === 1 ? 'Bắt đầu ngày mai' : `Sau ${days} ngày`),
    noneHere: (days: number) => `Khu vực này không có sự kiện nào trong ${days} ngày tới`,
    noneAnywhere: (days: number) => `Không có sự kiện nào ở Jeju trong ${days} ngày tới`,
    elsewhere: 'Khu vực khác',
    source: 'Nguồn: TourAPI của Tổ chức Du lịch Hàn Quốc · Lịch có thể thay đổi, hãy kiểm tra trước khi đi',
    koreanNames: 'Tên sự kiện hiển thị bằng tiếng Hàn.',
  },
  map: {
    title: 'Bản đồ thời tiết Jeju',
    hint: 'Chạm vào vùng hoặc ghim để xem thời tiết từng điểm bên dưới',
    aria: 'Bản đồ thời tiết 6 vùng của Jeju',
    showDetail: 'Xem thời tiết điểm tham quan',
    selected: 'Vùng đã chọn',
    legendRoute: 'Lộ trình gợi ý',
    legendCctv: 'Có CCTV',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}: ${p.cond}, nhiệt độ ${p.temp} độ, gió ${p.wind}m/s, ${p.precip}`,
    pinCurrent: '📍 Bạn ở đây',
    pinRecommended: '☀️ Gợi ý',
    me: '📍 Vị trí của bạn',
    meDefault: '📍 Sân bay Jeju (mặc định)',
    meTest: '📍 Vị trí của bạn (thử)',
    recenter: 'Định vị lại vị trí của tôi',
    zoomOut: 'Xem toàn bộ bản đồ',
    gpsSources: { gps: 'GPS thật', airport: 'Thành phố Jeju (Sân bay)', jungmun: 'Jungmun' },
    legendMe: 'Vị trí của bạn',
    legendMyRoute: 'Đường tới nơi nắng',
    nearestTitle: 'Nơi nắng gần bạn nhất',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km} km · khoảng ${p.minutes} phút lái xe`,
    noSunny: 'Hiện chưa có điểm du lịch nào nắng trên toàn đảo',
    idle: 'Bật vị trí để thấy chấm xanh và đường tới nơi nắng gần nhất trên bản đồ',
    showMe: '📍 Hiện vị trí của tôi',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 Nơi nắng gần nhất: ${p.spot} (${p.km} km · khoảng ${p.minutes} phút lái xe)`,
    toastTest: (name: string) => `🧪 Vị trí thử: ${name}`,
    accuracy: (m: number) => `sai số ~${m} m`,
  },

  detail: {
    regionGroup: 'Chọn vùng',
    eyebrow: 'Thời tiết từng điểm tham quan',
    grid: (nx: number, ny: number) => `Lưới KMA nx ${nx} · ny ${ny}`,
    sourceKma: 'KMA trực tiếp',
    sourceSim: 'Mô phỏng',
    categoryGroup: 'Lọc theo loại',
    sortSuitability: 'Theo mức phù hợp',
    loading: 'Đang tải thời tiết các điểm tham quan',
    empty: 'Vùng này không có điểm thuộc loại này',
    showAll: 'Xem tất cả',
    footnote:
      'Mức phù hợp được đánh giá theo địa hình · Bãi biển·oreum: chú ý từ gió 6m/s, nên tránh từ 9~10m/s · Đường rừng có cây chắn gió nên chú ý từ 8m/s · Điểm trong nhà vẫn tham quan được khi mưa',
    bannerEscapeLabel: '☀️ Honjeo Malgeum gợi ý',
    bannerDryLabel: '🌤️ Nơi không mưa',
    /** Chỗ giữ chỗ: {label} {from} {minutes} {time} */
    bannerRecommended: '{label} — khoảng {minutes} lái xe từ {from}, đi ngay sẽ đến lúc {time}.',
    /** Chỗ giữ chỗ: {name} {cond} {minutes} {dest} */
    bannerCurrentRainy: (_p: { name: string; dest: string }) =>
      '{name}, nơi bạn đang ở, đang {cond} nên tránh các điểm ngoài trời. Hãy chọn điểm trong nhà hoặc lái xe khoảng {minutes} đến {dest}.',
    viewSpots: (name: string) => `Xem điểm tham quan ${name}`,
    bannerAllRainy: 'Toàn đảo đang mưa·gió mạnh. 🟡 Hãy ưu tiên các điểm trong nhà.',
    /** Chỗ giữ chỗ: {shelter} */
    bannerCurrentSunny: 'Nơi bạn đang ở chính là {shelter} ☀️ Hãy tham quan các điểm gần nhất!',
    /** Chỗ giữ chỗ: {name} {cond} */
    bannerCurrentCloudy: (_name: string) => '{name}, nơi bạn đang ở: {cond} · Không có mưa.',
    /** Chỗ giữ chỗ: {name} {cond} {from} {minutes} */
    bannerOtherRainy: (_name: string) =>
      '{name} đang {cond} (khoảng {minutes} lái xe từ {from}). Gợi ý các điểm trong nhà·đường rừng.',
    /** Chỗ giữ chỗ: {from} {minutes} {time} */
    bannerOther: 'Khoảng {minutes} lái xe từ {from} · Đi ngay sẽ đến lúc {time}.',
  },

  spotCard: {
    inRegion: 'Vùng bạn đang ở',
    temp: 'Nhiệt độ',
    feels: 'Cảm giác',
    wind: 'Gió',
    pop: 'Khả năng mưa',
    approximate: 'Không lấy được dữ liệu lưới của điểm này nên hiển thị số liệu đại diện của vùng',
    cctv: '📹 Xem CCTV trực tiếp',
  },

  directions: {
    /** 네이버·Google 지도 메뉴 버튼 */
    button: 'Bản đồ khác',
    kakao: 'Chỉ đường KakaoMap',
    fromMe: (km: string) => `Cách bạn khoảng ${km} km`,
    fromPlace: (km: string, place: string) => `Cách ${place} khoảng ${km} km`,
    straightLine: 'Khoảng cách đường chim bay',
    naver: 'Xem trên Naver Map',
    google: 'Xem trên Google Maps',
  },

  cctv: {
    eyebrow: 'Kiểm tra bầu trời qua CCTV',
    loadingIts: 'Đang tìm CCTV đường bộ gần đó…',
    camGroup: 'Chọn camera',
    simBadge: 'Hình mô phỏng · Không phải video thật',
    readingsTitle: 'Số liệu KMA',
    readingsLive: 'Quan trắc tức thời',
    readingsSim: 'Mô phỏng',
    labels: {
      temp: 'Nhiệt độ T1H',
      feels: 'Cảm giác',
      wind: 'Gió WSD',
      rain: 'Mưa 1 giờ RN1',
      pty: 'Dạng mưa PTY',
      reh: 'Độ ẩm REH',
      sky: 'Bầu trời SKY',
      pop: 'Khả năng mưa POP',
    },
    skyEstimated: 'Ước tính từ độ ẩm·mưa',
    observed: (p: { time: string; nx: number; ny: number }) => `Quan trắc lúc ${p.time} · lưới nx ${p.nx}, ny ${p.ny}`,
    approximate: ' · số liệu đại diện vùng',
    crossTitle: 'Đối chiếu',
    crossKma: 'Số liệu KMA:',
    crossCctv: 'Hình CCTV:',
    crossCctvLive: 'Tự kiểm tra bầu trời, mặt đường và sóng biển trên video CCTV thật',
    crossCctvSim: 'Hình mô phỏng được vẽ từ số liệu',
    verdict: 'Kết luận:',
    hints: [
      '☀️ Trời sáng, bóng đổ rõ → Nắng',
      '🌧️ Mặt đường loáng nước, thấy hạt mưa·cần gạt → Mưa',
      '💨 Cờ·cành cây·sóng lay mạnh → Gió mạnh',
    ],
    liveTag: 'Video thật',
    liveDistance: (km: string) => `Cách điểm tham quan khoảng ${km}km`,
    liveNote:
      'Đây là camera giám sát nên có thể không quay đúng điểm tham quan. Hãy dùng để xem bầu trời, biển và mặt đường xung quanh.',
    simNote: 'Hình mô phỏng vẽ từ số liệu KMA. Chạm vào tab có chấm đỏ phía trước để xem video CCTV thật.',
    itsError: (message: string) => `Không tải được CCTV đường bộ ITS (${message})`,
    providerJeju: (kind: string) => `Trụ sở Phòng chống Thiên tai Jeju · ${kind}`,
    providerIts: 'CCTV đường bộ – Trung tâm Thông tin Giao thông Quốc gia',
    kinds: { coast: 'Vùng nguy cơ thiên tai ven biển', mountain: 'Giám sát tuyết vùng núi' },
    guideTitle: 'Nguồn video CCTV · Cách xem thêm CCTV',
    guide1:
      'Video mặc định là camera gần điểm tham quan nhất trong số CCTV trực tiếp do Trụ sở Phòng chống Thiên tai tỉnh Jeju công khai (12 điểm ven biển nguy cơ thiên tai · 7 điểm giám sát tuyết vùng núi). Phát ngay, không cần khóa xác thực.',
    guide2:
      'Thêm khóa CCTV của Trung tâm Thông tin Giao thông Quốc gia (ITS) vào {key} trong {env} để xem thêm CCTV đường bộ trong bán kính 5km.',
    guide3: 'Xem thêm CCTV giao thông nội thành·đường ven biển Jeju trên trang của Trung tâm Thông tin Giao thông Jeju.',
    linkBangjae: 'CCTV Phòng chống Thiên tai Jeju',
    linkIts: 'Trung tâm Thông tin Giao thông Quốc gia',
    linkJejuIts: 'Trung tâm Thông tin Giao thông Jeju',
    sim: {
      toward: (title: string) => `Hướng ${title}`,
      entryRoad: (region: string) => `Đường vào ${region}`,
      coast: (region: string) => `Bờ biển ${region}`,
      town: (region: string) => `Phố ${region}`,
      ridge: 'Sườn núi',
      forest: 'Lối vào đường rừng',
      road: (region: string) => `Đường ${region}`,
      sceneAria: 'Hình CCTV mô phỏng',
    },
  },

  player: {
    noHls: 'Trình duyệt không hỗ trợ phát trực tiếp HLS',
    streamFailed: 'Không tải được luồng CCTV (đã ngừng phát hoặc bị hạn chế truy cập từ bên ngoài)',
    playerFailed: 'Không tải được trình phát video',
    mixedContent: 'CCTV này dùng địa chỉ http nên không phát được trong trang bảo mật (https)',
    imageFailed: 'Không tải được ảnh CCTV',
    videoFailed: 'Không tải được video CCTV',
    imageAlt: (name: string) => `Hình CCTV ${name}`,
  },

  status: {
    fallbackTitle: 'Không tải được dữ liệu trực tiếp, đã chuyển sang mô phỏng (Kịch bản A).',
    reason: (reason: string) => `Lý do: ${reason}`,
    loadingTitle: 'Đang tải dữ liệu trực tiếp từ KMA…',
    loadingHint: 'Nếu không có phản hồi, ứng dụng sẽ tự chuyển sang dữ liệu mô phỏng',
  },

  apiErrors: {
    NO_KEY: 'Chưa cài đặt khóa API',
    TIMEOUT: 'API phản hồi quá thời gian chờ',
    NETWORK: 'Lỗi mạng, không kết nối được API',
    NO_DATA: 'Phản hồi API không có số liệu quan trắc',
    BAD_RESPONSE: 'Không đọc được phản hồi API (kiểm tra khóa xác thực·cài đặt proxy)',
    AUTH: 'Khóa xác thực chưa được đăng ký hoặc không đúng (kiểm tra đơn đăng ký sử dụng đã được duyệt chưa)',
    HTTP: (status: string) => `Máy chủ API trả về HTTP ${status}`,
    UNKNOWN: 'Đã xảy ra lỗi không xác định',
  },

  footer: {
    about:
      'Thời tiết Jeju thường khác hẳn nhau ở hai bên núi Hallasan. Ứng dụng tận dụng điều đó để dẫn bạn từ nơi đang mưa đến nơi có nắng gần nhất.',
    sourcesTitle: 'Nguồn dữ liệu',
    sourceKma: 'Dịch vụ dự báo ngắn hạn KMA — quan trắc tức thời · dự báo cực ngắn · dự báo ngắn hạn',
    sourceJejuCctv: 'CCTV trực tiếp – Trụ sở Phòng chống Thiên tai tỉnh Jeju',
    sourceIts: 'Open API CCTV – Trung tâm Thông tin Giao thông Quốc gia (ITS)',
    connected: '(đã kết nối)',
    notSet: '(chưa có khóa)',
    privacy: 'Chính sách quyền riêng tư (EN)',
    terms: 'Điều khoản sử dụng (EN)',
    usageTitle: 'Lưu ý',
    usage: [
      'Số liệu ở chế độ mô phỏng không phải quan trắc thực.',
      'Thời gian di chuyển là thời gian lái xe trung bình giữa các điểm đại diện của vùng.',
      'Thời tiết vùng núi·ven biển thay đổi nhanh, hãy kiểm tra lại qua CCTV trước khi đi.',
    ],
  },

  spotInfo: {
    hours: 'Giờ mở',
    duration: 'Thời gian gợi ý',
    minutes: (m: number) => (m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`),
    parkingLabel: 'Đỗ xe',
    parking: { free: 'Đỗ xe miễn phí', paid: 'Đỗ xe có phí', none: 'Khó đỗ xe' },
    freeEntry: 'Vào cửa miễn phí',
    off: (percent: number) => `GIẢM ${percent}%`,
    appPrice: 'Giá trên app',
    regularPrice: 'Giá gốc',
    won: (amount: string) => `${amount} ₩`,
    perAdult: 'Người lớn',
    detail: 'Chi tiết',
    book: 'Đặt vé giảm giá',
    bookFree: 'Miễn phí — vào thẳng',
    weatherCoupon: (percent: number) => `Mã thời tiết +${percent}%`,
    sampleNote: 'Giờ mở cửa và giá vé là giá trị mẫu cho bản demo. Hãy kiểm tra thông tin chính thức trước khi đi.',
    amenities: {
      parkingFree: '#ĐỗXeMiễnPhí',
      parkingPaid: '#ĐỗXeCóPhí',
      stroller: '#ĐẩyXeEmBé',
      indoor: '#TrongNhàThoảiMái',
      wheelchair: '#XeLăn',
      restroom: '#NhàVệSinh',
      cafe: '#QuánCàPhê',
      nightLights: '#ĐènĐêm',
    },
  },

  booking: {
    tabs: { info: 'Chi tiết', ticket: 'Vé giảm giá' },
    intro: 'Giới thiệu',
    facts: 'Tóm tắt',
    price: 'Giá vé',
    weatherPoint: 'Gợi ý theo thời tiết hiện tại',
    points: {
      rainIndoor: 'Trời mưa nhưng có mái che nên vẫn tham quan thoải mái',
      rainOutdoor: 'Trời đang mưa — hãy mang ô hoặc kết hợp với điểm trong nhà gần đó',
      windStrong: (wind: number) => `Gió mạnh (${wind} m/s) — cẩn thận ở ven biển và vùng cao`,
      calmOutdoor: (wind: number) => `Gió đang nhẹ (${wind} m/s) — rất hợp để dạo ngoài trời`,
      cold: (feels: number) => `Cảm giác như ${feels}° — nhớ mang áo ấm`,
      clearStars: 'Trời quang — đêm nay rất hợp để ngắm sao',
      mild: 'Thời tiết đang ổn — chúc bạn đi chơi vui',
    },
    amenities: 'Tiện ích',
    cctv: 'Xem CCTV trực tiếp',
    date: 'Ngày tham quan',
    today: 'Hôm nay',
    todayBadge: 'Dùng được ngay hôm nay',
    people: 'Số người',
    types: { adult: 'Người lớn', youth: 'Thanh thiếu niên', child: 'Trẻ em' },
    typeAges: { adult: 'Từ 19 tuổi', youth: '13–18 tuổi', child: '4–12 tuổi' },
    less: (label: string) => `Bớt một ${label.toLowerCase()}`,
    more: (label: string) => `Thêm một ${label.toLowerCase()}`,
    coupons: 'Mã giảm giá theo thời tiết',
    couponAuto: 'Tự động áp dụng',
    couponAvailable: 'Dùng được',
    couponOff: 'Chưa đủ điều kiện',
    couponNone: 'Không dùng mã',
    coupon: {
      escape: { title: '☀️ Ưu đãi thoát mưa Honjeo Malgeum', when: 'Khi nơi bạn đang mưa và bạn đặt vé ở khu vực trời quang' },
      rainIndoor: { title: '☔ Ưu đãi thư giãn trong nhà ngày mưa', when: 'Khi đặt vé điểm trong nhà lúc trời mưa' },
      nightEarly: { title: '🌙 Ưu đãi đặt sớm mở cửa đêm', when: 'Khi đặt vé điểm của chế độ Du lịch đêm' },
      points: { title: '☀️ Phiếu Điểm Malgeum', when: 'Khi bạn có phiếu đổi từ Điểm Malgeum tích trong cộng đồng' },
    },
    regular: 'Tổng giá gốc',
    appDiscount: (percent: number) => `Giảm giá app (-${percent}%)`,
    couponDiscount: (percent: number) => `Mã thời tiết (-${percent}%)`,
    total: 'Tổng thanh toán',
    saved: (amount: string) => `Bạn tiết kiệm ${amount}`,
    demoNote: 'Đây là thanh toán demo — không trừ tiền thật, và vé không dùng được để vào cửa thật.',
    pay: 'Thanh toán nhanh & nhận vé điện thoại',
    paying: 'Đang xử lý…',
    needPeople: 'Hãy chọn ít nhất một người',
    freeEntry: 'Vào cửa miễn phí — không cần vé, cứ đến thẳng.',
    issued: 'Vé điện thoại đã được phát hành!',
    issuedHint: 'Đã lưu vào Vé của tôi. Hãy đưa mã QR tại cổng vào.',
    goWallet: 'Mở Vé của tôi',
  },

  tickets: {
    title: 'Vé của tôi',
    subtitle: 'Vé đã đặt · đưa mã QR tại cổng vào',
    empty: 'Chưa có vé nào. Hãy bắt đầu bằng nút “Đặt vé giảm giá” trên thẻ địa điểm.',
    browse: 'Xem địa điểm',
    count: (n: number) => `${n} vé`,
    totalSaved: 'Tổng tiền đã tiết kiệm',
    active: 'Còn hiệu lực',
    used: 'Đã dùng',
    ticketNo: 'Mã vé',
    visitDate: 'Ngày tham quan',
    people: 'Số người',
    paid: 'Đã trả',
    saved: 'Tiết kiệm',
    coupon: 'Mã giảm giá',
    markUsed: 'Đánh dấu đã dùng',
    confirmUsed: 'Bấm lần nữa để xác nhận',
    usedAt: (time: string) => `Đã dùng ${time}`,
    remove: 'Xóa khỏi ví vé',
    demo: 'DEMO · KHÔNG DÙNG ĐỂ VÀO CỬA',
    qrLabel: (name: string) => `Mã QR vào cửa ${name} (demo)`,
  },

  /** 💬 Báo cáo thời tiết cộng đồng · ☀️ Điểm Malgeum (DEMO) */
  community: {
    title: 'Báo cáo thời tiết Jeju',
    subtitle: 'Bầu trời du khách đang thấy · Báo cáo để tích Điểm Malgeum',
    demo: 'DEMO · Báo cáo và điểm của bạn chỉ lưu trên thiết bị này. Báo cáo của du khách khác là ví dụ tạo từ thời tiết hiện tại.',
    points: 'Điểm Malgeum của tôi',
    pointsValue: (n: number) => `${n}P`,
    redeem: (cost: number, off: number) => `Đổi ${cost}P lấy phiếu giảm ${off}%`,
    redeemNeed: (left: number) => `Thêm ${left}P nữa là đổi được phiếu giảm giá`,
    vouchers: (n: number) => `${n} phiếu giảm giá · chọn khi đặt vé`,
    redeemed: 'Bạn đã nhận phiếu Điểm Malgeum! Dùng khi đặt vé giảm giá 🎟️',
    subtitleLocal: 'Ghi lại bầu trời bạn đang thấy — gợi ý sẽ dùng ngay trong 1 giờ',
    localNote: 'Báo cáo của bạn chỉ được lưu trên thiết bị này. Tính năng chia sẻ báo cáo với du khách khác sắp ra mắt.',
    liveHintLocal: 'Báo cáo của bạn trong 1 giờ qua · chạm để chỉ xem khu vực đó',
    postedLocal: 'Cảm ơn bạn! Báo cáo sẽ được dùng cho gợi ý trong 1 giờ.',
    formTitle: 'Báo cáo bầu trời ngay',
    region: 'Khu vực',
    kindLegend: 'Thời tiết lúc này',
    kinds: { sunny: 'Nắng', cloudy: 'Nhiều mây', rain: 'Đang mưa', wind: 'Gió mạnh' },
    noteLabel: 'Ghi chú ngắn (không bắt buộc)',
    notePlaceholder: 'VD: Đường ven biển nắng rực rỡ',
    submit: (points: number) => `Báo cáo & nhận +${points}P`,
    submitNoPoints: 'Báo cáo',
    posted: (points: number) => `Cảm ơn bạn! Đã cộng +${points}P ☀️`,
    postedNoPoints: 'Cảm ơn bạn! Hôm nay bạn đã nhận đủ điểm báo cáo.',
    cooldown: (minutes: number) => `Bạn có thể báo cáo lại khu vực này sau ${minutes} phút`,
    helpedToast: (points: number) => `Hữu ích! +${points}P`,
    liveTitle: 'Báo cáo trực tiếp theo khu vực',
    liveHint: 'Báo cáo của du khách trong 1 giờ qua · chạm để chỉ xem khu vực đó',
    liveCount: (n: number) => `${n} báo cáo`,
    liveNone: 'Chưa có báo cáo',
    official: (condition: string) => `Quan trắc: ${condition}`,
    feedTitle: 'Báo cáo mới nhất',
    all: 'Tất cả',
    empty: 'Khu vực này chưa có báo cáo. Hãy là người đầu tiên!',
    justNow: 'vừa xong',
    mine: 'Của tôi',
    sample: 'Ví dụ',
    helpful: 'Hữu ích',
    helpfulAria: (n: number, pressed: boolean) => `Hữu ích, ${n} người${pressed ? ' · bạn đã chọn' : ''}`,
    remove: 'Xóa báo cáo của tôi',
    you: 'Tôi',
    nicknames: ['Lữ khách quýt', 'Người đi Olle', 'Mê Oreum', 'Hallabong', 'Dạo biển', 'Lối tường đá', 'Latte quýt'],
    sampleNotes: {
      sunny: ['Nắng đẹp, màu biển tuyệt vời', 'Mây tan rồi, trời xanh trong', 'Cần kính râm! Đi dạo rất hợp'],
      cloudy: ['Nhiều mây nhưng không mưa', 'Trời âm u nhưng đi bộ vẫn ổn', 'Trời xám nên ảnh hơi kém'],
      rain: ['Mưa nặng hạt hơn rồi, nhớ mang ô', 'Mưa nên trú vào quán cà phê ☕', 'Đường ướt, lái xe cẩn thận'],
      wind: ['Gió rất mạnh, giữ chặt mũ nhé', 'Sóng ven biển cao', 'Gió mạnh đến mức khó che ô'],
    },
    rulesTitle: 'Cách nhận Điểm Malgeum',
    rules: {
      report: (points: number, cap: number) => `Báo cáo thời tiết +${points}P (tối đa ${cap} lần/ngày)`,
      helpful: (points: number, cap: number) => `Bấm “Hữu ích” cho báo cáo khác +${points}P (tối đa ${cap}P/ngày)`,
      redeem: (cost: number, off: number) => `Đổi ${cost}P lấy phiếu giảm ${off}% vé`,
    },
  },

  /** Độ chính xác thời tiết: cảnh báo thời tiết ví dụ · báo nhanh bầu trời */
  accuracy: {
    simTitle: 'Đây là thời tiết ví dụ, không phải thời tiết thật',
    simNoKey: 'Chưa kết nối thời tiết trực tiếp của Cục Khí tượng Hàn Quốc nên ứng dụng đang hiển thị thời tiết ví dụ (mô phỏng). Gợi ý có thể khác bầu trời thật — hãy kiểm tra trước khi đi.',
    simChosen: 'Bạn đã chọn thời tiết theo kịch bản (ví dụ). Có thể khác thời tiết thật.',
    goLive: 'Xem thời tiết trực tiếp',
    ask: (region: string) => `Bầu trời ở ${region} có khác với ứng dụng không?`,
    askHint: 'Chạm để báo — gợi ý sẽ cập nhật ngay trong 1 giờ',
    appShows: (condition: string) => `Ứng dụng: ${condition}`,
    applied: (points: number) => (points > 0 ? `Đã ghi nhận! Đã tính lại gợi ý (+${points}P)` : 'Đã ghi nhận! Đã tính lại gợi ý'),
    usingReport: (kind: string, ago: string) => `Đang dùng báo cáo của bạn · ${kind} · ${ago} (trong 1 giờ)`,
    usingGps: 'Đã điều chỉnh theo quan trắc chính thức tại vị trí của bạn (lưới 5 km)',
  },

  nav: {
    aria: 'Màn hình chính',
    home: 'Trang chủ',
    map: 'Bản đồ Jeju',
    cctv: 'CCTV trực tiếp',
    tickets: 'Vé của tôi',
    community: 'Cộng đồng',
    ai: 'Hướng dẫn AI',
  },

  /** 홈 화면 (TravelSafe 느낌의 인사·검색·사진 카드) */
  home: {
    greeting: 'Xin chào, bạn du lịch 👋',
    headline1: 'Đi tìm nắng',
    headline2: 'ở Jeju nào !',
    headlineNight1: 'Jeju tối nay,',
    headlineNight2: 'đi đâu chơi ?',
    searchPlaceholder: 'Hỏi về địa điểm hoặc thời tiết',
    searchLabel: 'Hỏi trợ lý',
    askButton: 'Hỏi',
    whereTitle: 'Bạn muốn đi đâu?',
    spotsTitle: 'Điểm đẹp để đi ngay',
    spotsHint: 'Ưu tiên trời quang, gió nhẹ',
    seeAll: 'Xem tất cả',
    categoryTitle: 'Chọn loại hình',
    allCategories: 'Tất cả',
    destTitle: 'Gợi ý Honjeo Malgeum hôm nay',
    openMap: 'Xem trên bản đồ',
    photoCredits: 'Nguồn ảnh',
    creditsIntro: 'Ảnh trong app là ảnh có giấy phép tự do từ Wikimedia Commons, đã thu nhỏ. Bấm vào ảnh để xem bản gốc và giấy phép.',
  },

  /** 🌙 밤 여행 모드 (야간 관광지) */
  night: {
    toggleAria: 'Thời điểm du lịch',
    day: 'Du lịch ngày',
    night: 'Du lịch đêm',
    suggest: 'Đã tối rồi 🌙 Chuyển sang chế độ Du lịch đêm để xem chợ đêm và điểm ngắm cảnh đêm?',
    suggestOn: 'Bật Du lịch đêm',
    suggestLater: 'Để sau',
    title: 'Jeju tối nay: điểm đi chơi buổi tối',
    subtitle: (time: string) => `Lúc ${time} · xếp theo giờ mở cửa và thời tiết ban đêm`,
    filterAll: 'Tất cả',
    categories: {
      market: 'Chợ đêm',
      nightView: 'Ngắm cảnh đêm',
      lightPark: 'Công viên ánh sáng',
      stars: 'Ngắm sao',
    },
    status: {
      open: 'Đang mở cửa',
      closingSoon: (p: { time: string; minutes: number }) => `Sắp hết giờ vào · đến ${p.time} (còn ${p.minutes} phút)`,
      beforeOpen: (time: string) => `Chưa mở · mở lúc ${time}`,
      closed: 'Hôm nay đã đóng cửa',
      always: 'Mở cửa tự do',
    },
    lighting: (close: string) => `Lên đèn đến ${close}`,
    lastEntry: (time: string) => `Vào cửa cuối ${time}`,
    alwaysOpen: 'Ngoài trời · không giới hạn giờ',
    tags: {
      rainPick: '☔ Hợp đêm mưa',
      rainIndoor: '☔ Trời mưa: nên vào trong nhà',
      starGood: '✨ Đêm đẹp để ngắm sao',
      starPoor: '☁️ Nhiều mây, khó ngắm sao',
      windWarn: '💨 Cảnh báo gió mạnh',
      freezeWarn: '🧊 Dưới 0°C — đường núi có thể đóng băng',
    },
    nightTemp: 'Nhiệt độ đêm',
    feelsLike: (temp: number) => `cảm giác ${temp}°`,
    wind: 'Gió',
    cloud: 'Bầu trời',
    hoursNote: 'Giờ mở cửa có thể thay đổi theo mùa, ngày trong tuần hoặc sự kiện. Hãy xem thông tin chính thức trước khi đi.',
    hallasanNote: 'Đường mòn Hallasan cấm leo ban đêm, nên vùng núi chỉ gợi ý điểm ngắm sao đi bằng ô tô.',
    regionTitle: (region: string) => `🌙 Điểm đêm ở ${region}`,
    regionHint: 'Chạm vào một khu vực trên bản đồ để xem điểm đêm ở đó',
    regionEmpty: 'Khu vực này chưa có điểm đêm',
    coords: 'Tọa độ GPS',
    empty: 'Hiện chưa có điểm nào trong mục này',
    mapLegend: 'Đèn điểm du lịch đêm',
  },

  /** PC에서 여는 폰 목업 화면 (PhoneShell) */
  shell: {
    intro: 'Ứng dụng được làm cho điện thoại, nên trên máy tính sẽ hiển thị trong khung điện thoại. Bạn cứ bấm dùng như ứng dụng thật.',
    screens: 'Chuyển màn hình',
    device: 'Thiết bị',
    pcView: 'Xem giao diện PC',
    phoneView: 'Xem trong khung điện thoại',
    phoneHint: 'Mở cùng địa chỉ này trên điện thoại để dùng toàn màn hình và cài lên màn hình chính như một ứng dụng.',
    frameTitle: (device: string) => `Ứng dụng trên ${device}`,
  },

  cctvTab: {
    title: 'CCTV trực tiếp',
    hint: 'Chạm vào camera ven biển hoặc vùng núi để xem bầu trời và biển ngay lúc này',
    coast: 'Camera ven biển',
    mountain: 'Camera vùng núi & đường',
    open: (name: string) => `Mở CCTV ${name}`,
  },

  install: {
    title: 'Cài đặt như ứng dụng',
    body: 'Thêm vào màn hình chính để mở như một ứng dụng, không có thanh địa chỉ.',
    installButton: 'Cài đặt',
    /** 자리표시자: {share} (공유 아이콘) */
    iosSteps: 'Trong Safari, chạm nút Chia sẻ {share} → “Thêm vào MH chính”.',
    /** 자리표시자: {menu} (메뉴 아이콘) */
    androidSteps: 'Mở menu trình duyệt {menu} → “Thêm vào màn hình chính” hoặc “Cài đặt ứng dụng”.',
  },

  chat: {
    open: 'Mở trợ lý thời tiết AI',
    title: 'Trợ lý thời tiết AI',
    subtitle: 'Hỏi bằng chữ hoặc giọng nói',
    placeholder: 'VD: Chỗ nào đang nắng nhất?',
    send: 'Gửi',
    micStart: 'Hỏi bằng giọng nói',
    micStop: 'Dừng nghe',
    listening: 'Đang nghe… mời bạn nói',
    voiceOn: 'Đọc câu trả lời: Bật',
    voiceOff: 'Đọc câu trả lời: Tắt',
    stopSpeaking: 'Dừng đọc',
    noMic: 'Trình duyệt không hỗ trợ nhận dạng giọng nói (nên dùng Chrome·Edge·Safari)',
    micDenied: 'Quyền micro đang tắt. Hãy kiểm tra cài đặt quyền trên thanh địa chỉ trình duyệt',
    micError: 'Mình chưa nghe rõ. Bạn nói lại nhé',
    noVoice: 'Thiết bị không có giọng đọc tiếng Việt nên sẽ dùng giọng mặc định',
    you: 'Bạn',
    bot: 'Trợ lý',
    quick: {
      night: 'Tối nay đi đâu chơi không bị dính mưa?',
      sunny: 'Chỗ nào đang nắng nhất?',
      coastWind: 'Gió ở biển mạnh không?',
      cctv: 'Mở CCTV khu vực được gợi ý',
    },
    greeting:
      '“Honjeo opseoye!” — tiếng địa phương Jeju nghĩa là “chào mừng”! Honjeo Malgeum sẽ cho bạn biết ngay nơi nào ở Jeju đang nắng ☀️ Hãy hỏi về thời tiết, gió, CCTV hay chỗ chơi tối nay bằng chữ hoặc giọng nói.',
    simNote: '(Theo dữ liệu mô phỏng)',
    answers: {
      sunniest: (p: { name: string; cond: string; temp: number; wind: number; minutes: number | null; from: string }) =>
        `Nơi nắng nhất lúc này là ${p.name} ☀️ ${p.cond}, ${p.temp}°C, gió ${p.wind}m/s.${
          p.minutes ? ` Cách ${p.from} khoảng ${p.minutes} phút lái xe.` : ''
        }`,
      stayHere: (p: { name: string; cond: string; temp: number }) =>
        `Nơi bạn đang ở (${p.name}) đã đẹp trời rồi: ${p.cond}, ${p.temp}°C ☀️ Hãy tham quan các điểm gần nhất!`,
      noSunny: (p: { name: string; cond: string; temp: number }) =>
        `Hiện không có nơi nào nắng. Nơi thời tiết khá nhất là ${p.name} (${p.cond}, ${p.temp}°C).`,
      allRainy: 'Toàn đảo đang có mưa hoặc gió mạnh 🌧️ Nên đến các điểm trong nhà.',
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}: ${p.cond}, ${p.temp}°C (cảm giác ${p.feels}°C), gió ${p.wind}m/s, ${p.precip}.`,
      regionGood: 'Thời tiết đẹp để đi chơi 👍',
      regionCaution: 'Có gió, nhớ mang áo gió nhé.',
      regionAvoid: 'Nên tránh ngoài trời, ưu tiên các điểm trong nhà.',
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `Bãi biển gió mạnh nhất là ${p.spot}: ${p.wind}m/s (${p.verdict}).`,
      coastCalm: (p: { spot: string; wind: number }) => `Bãi biển lặng gió nhất là ${p.spot} (${p.wind}m/s).`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.spot} (${p.name}): gió ${p.wind}m/s (${p.verdict}).`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${p.name} hiện có ${p.dir} thổi ${p.wind}m/s.`,
      rainWhere: (names: string) => `Nơi đang mưa·tuyết: ${names}.`,
      noRain: 'Hiện không nơi nào trên đảo có mưa 🙌',
      nightPicks: (list: string) => `Gợi ý tối nay 🌙 ${list}`,
      nightRainPicks: (list: string) => `Một số nơi đang mưa nên tôi chọn chỗ không lo bị ướt ☔ ${list}`,
      nightNone: 'Hiện không có điểm buổi tối nào đang mở. Hãy hỏi lại vào tối mai nhé 🌙',
      helpNight: 'Buổi tối, bạn có thể hỏi: "Tối nay đi đâu chơi không bị dính mưa?" 🌙',
      cctvOpening: (name: string) => `Đang mở CCTV trực tiếp quanh ${name} 📹`,
      showingRegion: (name: string) => `Đã mở thời tiết các điểm tham quan ở ${name} bên dưới.`,
      help: 'Bạn có thể hỏi: "Chỗ nào đang nắng nhất?", "Thời tiết Seongsan thế nào?", "Gió ở biển mạnh không?", "Mở CCTV Jungmun", "Có chỗ nào đang mưa không?"',
    },
    actions: {
      openCctv: (name: string) => `📹 CCTV ${name}`,
      showSpots: (name: string) => `Xem điểm ${name}`,
    },
  },

  places: {
    regions: {
      'jeju-city': {
        name: 'Thành phố Jeju',
        direction: 'Phía Bắc',
        description: 'Sân bay · Phố cổ · Chợ Dongmun',
      },
      'aewol-hallim': {
        name: 'Aewol·Hallim',
        direction: 'Tây Bắc',
        description: 'Phố cà phê Aewol · Bãi biển Hyeopjae',
      },
      'seongsan-gujwa': {
        name: 'Seongsan·Gujwa',
        direction: 'Phía Đông',
        description: 'Seongsan Ilchulbong · Woljeong-ri · Đảo Udo',
      },
      'seogwipo-jungmun': {
        name: 'Seogwipo·Jungmun',
        direction: 'Tây Nam',
        description: 'Khu du lịch Jungmun · Thác Cheonjiyeon · Núi Sanbangsan',
      },
      'pyoseon-namwon': {
        name: 'Pyoseon·Namwon',
        direction: 'Đông Nam',
        description: 'Bãi biển Pyoseon · Làng Seongeup · Keuneong',
      },
      hallasan: {
        name: 'Hallasan·Vùng núi',
        direction: 'Cao nguyên trung tâm',
        description: 'Eorimok · Yeongsil · Cao nguyên 1100',
      },
    },
    spots: {
      // ── Thành phố Jeju ──
      yongduam: {
        name: 'Đá Đầu Rồng Yongduam',
        description: 'Khối đá dung nham ven biển trông như rồng bay lên trời · Cách sân bay 10 phút',
        tip: 'Ngày sóng lớn có thể bị cấm lại gần khu vực đá',
      },
      'iho-teu': {
        name: 'Bãi biển Iho Tewoo',
        description: 'Bãi biển gần sân bay có hai ngọn hải đăng hình ngựa đỏ·trắng',
        tip: 'Điểm ngắm hoàng hôn đẹp nhưng gió biển khá mạnh',
      },
      'dongmun-market': {
        name: 'Chợ Dongmun',
        description: 'Chợ truyền thống có mái che · Lựa chọn số 1 ngày mưa',
        tip: 'Chợ đêm mở vào buổi tối',
      },
      saryeoni: {
        name: 'Đường rừng Saryeoni',
        description: 'Đường rừng tuyết tùng·sồi rậm rạp ở độ cao khoảng 400m',
        tip: 'Rừng chắn mưa gió, mưa nhẹ lại càng thơ mộng',
      },
      'halla-arboretum': {
        name: 'Vườn thực vật Halla',
        description: 'Vườn thực vật gần trung tâm và đường dạo lên Gwangi Oreum',
      },

      // ── Aewol·Hallim ──
      hyeopjae: {
        name: 'Bãi biển Hyeopjae',
        description: 'Biển nông xanh ngọc bích nhìn ra đảo Biyangdo',
        tip: 'Khi có gió Tây Bắc, gió trên bãi biển rất mạnh',
      },
      handam: {
        name: 'Đường dạo biển Handam',
        description: 'Đường dạo ven biển nối với phố cà phê Aewol',
        tip: 'Khi gió mạnh, sóng có thể tràn lên lối đi',
      },
      'saebyeol-oreum': {
        name: 'Saebyeol Oreum',
        description: 'Oreum tiêu biểu phía tây với sườn cỏ lau tuyệt đẹp (cao 519m)',
        tip: 'Sườn đỉnh không có chỗ nào chắn gió',
      },
      'geum-oreum': {
        name: 'Geum Oreum',
        description: 'Đầm lầy miệng núi lửa và tầm nhìn rộng mở về phía tây',
        tip: 'Là điểm dù lượn nổi tiếng nên thường có gió mạnh',
      },
      'hallim-park': {
        name: 'Công viên Hallim',
        description: 'Công viên chủ đề với đường hàng dừa, hang dung nham và vườn cảnh',
        tip: 'Khu hang Hyeopjae·Ssangyong giúp bạn tránh mưa',
      },

      // ── Seongsan·Gujwa ──
      'seongsan-ilchulbong': {
        name: 'Đỉnh Seongsan Ilchulbong',
        description: 'Núi tuff, Di sản Thiên nhiên Thế giới UNESCO (cao 182m)',
        tip: 'Đoạn bậc thang lên đỉnh hứng trọn gió biển',
      },
      seopjikoji: {
        name: 'Seopjikoji',
        description: 'Đường dạo đồng cỏ ven biển nhìn ra Seongsan Ilchulbong',
      },
      woljeong: {
        name: 'Bãi biển Woljeong-ri',
        description: 'Bãi biển phía đông bắc với nước trong vắt và phố cà phê',
      },
      bijarim: {
        name: 'Rừng Bijarim',
        description: 'Khu rừng hơn 2.800 cây bija 500~800 năm tuổi',
        tip: 'Trong rừng gió yếu hơn bên ngoài nhiều',
      },
      udo: {
        name: 'Đảo Udo',
        description: 'Hòn đảo hình con bò nằm, đi phà 15 phút từ cảng Seongsan',
        tip: 'Phà ngừng chạy khi có cảnh báo sóng lớn·gió mạnh',
      },

      // ── Seogwipo·Jungmun ──
      'jungmun-saekdal': {
        name: 'Bãi biển Jungmun Saekdal',
        description: 'Bãi biển tiêu biểu của khu du lịch Jungmun, điểm lướt sóng nổi tiếng',
      },
      cheonjiyeon: {
        name: 'Thác Cheonjiyeon',
        description: 'Đường dạo đến thác cao 22m giữa thung lũng rừng cận nhiệt',
        tip: 'Địa hình thung lũng nên gió khá lặng',
      },
      jusangjeolli: {
        name: 'Vách đá Jusangjeolli',
        description: 'Vách đá ven biển với các cột bazan lục giác xếp hàng',
      },
      yongmeori: {
        name: 'Bờ biển Yongmeori',
        description: 'Bờ biển đá sa thạch xếp lớp dưới chân núi Sanbangsan',
        tip: 'Đóng cửa khi triều cường·sóng lớn (nhớ kiểm tra trong ngày)',
      },
      'camellia-hill': {
        name: 'Camellia Hill',
        description: 'Khu vườn hội tụ hoa trà (camellia) từ khắp thế giới',
        seasonal: 'Đang là mùa hoa trà 🌺',
      },

      // ── Pyoseon·Namwon ──
      'pyoseon-beach': {
        name: 'Bãi biển Pyoseon',
        description: 'Bãi cát tròn rộng lớn lộ ra khi thủy triều xuống',
      },
      seongeup: {
        name: 'Làng dân gian Seongeup',
        description: 'Làng thành cổ Jeongui thời Joseon, còn giữ nhà mái tranh và tường đá',
        tip: 'Có thể tham quan bên trong nhà tranh và khu trưng bày',
      },
      hueree: {
        name: 'Công viên Hueree',
        description: 'Vườn hoa theo mùa và nông trại trải nghiệm quýt',
        seasonal: 'Mùa hoa trà·hái quýt 🍊',
      },
      keuneong: {
        name: 'Bờ biển Keuneong',
        description: 'Đường dạo vách đá ven biển và đường hầm cây hình bán đảo Triều Tiên',
      },
      'jeju-folk-village': {
        name: 'Làng dân gian Jeju',
        description: 'Bảo tàng dân gian ngoài trời với những ngôi nhà cổ Jeju được di dời về',
        tip: 'Có nhà trưng bày·nhà tranh trong nhà, ngày mưa vẫn tham quan tốt',
      },

      // ── Hallasan·Vùng núi ──
      eorimok: {
        name: 'Đường mòn Eorimok',
        description: 'Tuyến phía tây bắc Hallasan lên Witse Oreum (1.700m)',
        tip: 'Cấm lên núi khi có cảnh báo tuyết lớn·gió mạnh',
      },
      yeongsil: {
        name: 'Đường mòn Yeongsil',
        description: 'Tuyến Hallasan ngắn nhất, đi qua vách Byeongpung và Obaek Nahan',
        tip: 'Mùa đông bắt buộc có đinh bám giày và xà cạp',
      },
      'gosi-1100': {
        name: 'Đầm lầy cao nguyên 1100',
        description: 'Lối đi gỗ quanh đầm lầy Ramsar cạnh trạm dừng đường 1100',
        tip: 'Nổi tiếng với băng giá mùa đông · Đường đóng băng cần xích lốp',
      },
      ecoland: {
        name: 'Ecoland',
        description: 'Công viên chủ đề với tàu hỏa chạy xuyên rừng Gotjawal',
        tip: 'Có toa tàu che chắn nên ngày mưa vẫn tham quan tốt',
      },
      seongpanak: {
        name: 'Đường mòn Seongpanak',
        description: 'Tuyến phía đông thoai thoải lên đỉnh Baengnokdam',
        tip: 'Lên đỉnh (Baengnokdam) phải đặt chỗ trước',
      },
    },
    cctvs: {
      tapdong: 'Tapdong',
      'gujwa-office': 'UBND Gujwa (Sehwa)',
      sinchang: 'Cảng Sinchang-ri',
      ongpo: 'Cảng Ongpo',
      namwon: 'Làng chài Namwon',
      'beophwan-port': 'Cảng Beophwan',
      'beophwan-fishery': 'Làng chài Beophwan',
      'seogwi-port': 'Cảng Seogwipo',
      'jungmun-beach': 'Bãi biển Jungmun',
      onpyeong: 'Làng chài Onpyeong',
      sanbangsan: 'Núi Sanbangsan',
      'pyeonghwa-bridge': 'Cầu Pyeonghwa',
      'bijarim-ro': 'Đường Bijarim',
      'pyeonghwa-ro': 'Lối vào đường Pyeonghwa',
      yeongsil: 'Yeongsil',
      samdasoo: 'Nhà máy Samdasoo (Gyorae)',
      isidore: 'Trang trại Isidore (Geumak)',
      moseulpo: 'Lối vào thao trường Moseulpo',
      topyeong: 'Trung tâm quýt Topyeong',
    },
    udo: 'Udo',
  },
};
