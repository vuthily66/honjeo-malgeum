import type { Messages } from './ko';

/*
 * 简体中文词典 — 与 ko.ts（Messages）结构完全相同。
 *  - `{name}` 等花括号占位符会在界面上替换为高亮文字/数字，请保持原样。
 */

export const zh: Messages = {
  meta: {
    title: '济州晴天避难所 · Jeju Weather Escape',
    description: '济州下雨了？帮你找到离你最近的晴天去处',
  },

  common: {
    appName: '济州晴天避难所',
    tagline: '这里下雨？开车25分钟就能晒太阳！',
    skipToContent: '跳到正文',
    language: '语言',
    close: '关闭',
    openNewWindow: '在新窗口打开',
    retry: '重试',
    refresh: '刷新',
    current: '当前',
    minutes: (n: number) => `${n}分钟`,
    aboutMinutes: (n: number) => `约${n}分钟`,
    byCar: (n: number) => `开车约${n}分钟`,
    arriveAt: (time: string) => `${time}到达`,
    places: (n: number) => `${n}处`,
    observedAt: (time: string) => `${time}观测`,
  },

  weekdays: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],

  weather: {
    sky: { clear: '晴', partlyCloudy: '多云', overcast: '阴' },
    precip: {
      none: '无',
      rain: '雨',
      rainSnow: '雨夹雪',
      snow: '雪',
      shower: '阵雨',
      drizzle: '小雨',
      drizzleSnow: '小雨·飘雪',
      snowFlurry: '飘雪',
    },
    strongWind: '大风',
    withStrongWind: (base: string) => `${base}·大风`,
    noPrecip: '无降水',
    precipAmount: (label: string, mm: number) => `${label} ${mm}mm`,
    tone: { sunny: '晴', cloudy: '多云·阴', rainy: '雨·大风' },
    windDirs: ['北', '北东北', '东北', '东东北', '东', '东东南', '东南', '南东南', '南', '南西南', '西南', '西西南', '西', '西西北', '西北', '北西北'],
    windFrom: (dir: string) => `${dir}风`,
    windSpeed: (value: number) => `风速 ${value}m/s`,
    wind: (value: number) => `风 ${value}m/s`,
    humidity: (value: number) => `湿度 ${value}%`,
  },

  category: { 해변: '海滩', 오름: '火山丘', 숲길: '森林步道', '실내/전시': '室内/展馆', all: '全部' },

  suitability: {
    good: '现在去正好',
    caution: '注意大风（建议带雨衣）',
    avoid: '雨天·大风 建议回避',
  },

  assess: {
    indoorDanger: (p: { wind: number }) => `暴雨·大风（${p.wind}m/s），出行本身就有危险`,
    indoorRain: () => '室内参观没问题 · 从停车场步行时记得带伞',
    indoorWindy: (p: { wind: number }) => `风很大（${p.wind}m/s）· 建议以室内参观为主`,
    indoorGood: () => '室内景点，不太受天气影响',
    forestLightRain: (p: { rain: number }) =>
      `小雨${p.rain > 0 ? `（${p.rain}mm/h）` : ''} · 树林能挡风雨，带件雨衣就够了`,
    snowing: () => '正在下雪 · 路滑且能见度低',
    raining: (p: { rain: number }) => `正在下雨${p.rain > 0 ? `（${p.rain}mm/h）` : ''}`,
    coastStorm: (p: { wind: number }) => `海岸大风 ${p.wind}m/s · 浪大、浪花飞溅`,
    ridgeStorm: (p: { wind: number }) => `大风 ${p.wind}m/s · 山脊和山顶有危险`,
    forestStorm: (p: { wind: number }) => `大风 ${p.wind}m/s · 小心树枝掉落`,
    windy: (p: { wind: number }) => `风 ${p.wind}m/s · 请带好防风外套和雨衣`,
    highPop: (p: { pop: number }) => `降水概率 ${p.pop}% · 记得带雨衣`,
    clearCalm: () => '天气晴朗、风平浪静 · 现在正是好时机',
    cloudyOk: () => '虽有云，但不用担心风雨',
  },

  scenario: {
    A: {
      tagline: '济州市下雨 · 西归浦晴',
      description: '西北季风在汉拿山北侧堆积雨云，而山南侧放晴，即“山北雨 · 山南晴”的天气模式',
    },
    B: {
      tagline: '东部下雨 · 西部晴',
      description: '经过南方的低气压带来东风，在东部海岸降雨，而汉拿山西侧处于雨影区，天气晴朗',
    },
  },

  header: {
    modeGroup: '数据模式 · 情景测试',
    live: '实时',
    liveCaption: '韩国气象厅 API',
    scenario: (id: string) => `情景 ${id}`,
    liveDisabled: '在 .env 文件中填入 VITE_KMA_API_KEY 即可使用实时模式',
    trustLiveTitle: '结合气象厅超短期实况数据与海岸·道路 CCTV 画面交叉核实天气',
    trustSimTitle: '实时模式下，结合气象厅超短期实况数据与海岸·道路 CCTV 画面交叉核实天气',
    trustShort: '气象厅实况 + 海岸·道路 CCTV 核实',
    trustLong: '已接入气象厅超短期实况 API + 济州主要海岸·道路实时 CCTV 核实',
    nowTime: '当前时间',
    autoRefresh: (time: string) => `${time}观测 · 每10分钟自动更新`,
    connecting: '正在连接实时数据…',
    liveOn: '实时数据已连接',
    apiFallback: 'API 未连接 → 模拟数据',
    simTitle: '无需 API 密钥即可测试的模拟数据，并非真实观测值。',
    simPill: (id: string) => `模拟数据 · 情景 ${id}`,
  },

  hero: {
    whereAreYou: '您现在在哪里？',
    locate: '📍 自动设置我的位置',
    regionOption: (p: { name: string; direction: string; cond: string; temp: number }) =>
      `${p.name}（${p.direction}）· ${p.cond} ${p.temp}°C`,
    currentPart: (_name: string) => '{name}现在{cond}（{temp}，{wind}）{emoji}',
    stay: '{current} — 您所在的地方就是{shelter}！',
    shelterWord: '晴天避难所',
    escape: (p: { destName: string; destCond: string; urgent: boolean }) =>
      `{current}{arrow}开车约{minutes}的{dest}现在{cond}（{temp}）{emoji}，${p.urgent ? '马上出发吧！' : '追着阳光出发吧！'}`,
    dry: (_p: { destName: string; destCond: string }) =>
      '{current}{arrow}暂时没有晴天的地方，但开车约{minutes}的{dest}没有下雨，{cond}（{temp}）{emoji}。去那里躲躲雨吧！',
    allRainy: '现在全岛都在下雨或刮大风 🌧️ 建议以室内景点为主安排行程。',
    noneHere: '{current} — 目前没有晴天的区域，但这里没有降雨。可以先逛逛附近的景点。',
    subline: '{name} · {desc} · 现在出发预计{time}到达',
    goodNow: '现在适合去：{names}',
    night: '天已经黑了 · 夜间请减少前往海岸和火山丘，可作为明天行程的参考',
    showSpots: '查看推荐区域的景点',
    checkCctv: '用实时 CCTV 看看天空',
    routeTitle: '晴天避难路线',
    here: '当前位置',
    shelter: '推荐避难所',
    islandNow: '全岛实况',
    overviewTitle: '各区域实时天气',
    altStay: '附近其他晴天去处',
    altDry: '其他备选',
    altEscape: '其他晴天去处',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 您在${p.here} → 最近的晴天地点：${p.dest}（开车约${p.minutes}分钟）`,
    toastLocatedSunny: (here: string) => `📍 您在${here} · 这里已经是晴天 ☀️`,
    locating: '正在定位…',
    regionsTitle: '各区域实时天气',
    regionsHint: '点击卡片，下方会切换为该区域的景点天气',
    travelFrom: (name: string) => `行车时间以从${name}出发计算`,
    toastLocated: (name: string) => `已将当前位置设为${name}`,
    gpsFallback: {
      outside: '您似乎不在济州岛，先以济州国际机场（济州市）作为默认位置',
      denied: '定位权限已关闭，先以济州国际机场（济州市）作为默认位置',
      unsupported: '此浏览器不支持定位，先以济州国际机场（济州市）作为默认位置',
      failed: '暂时无法获取位置，先以济州国际机场（济州市）作为默认位置',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `选择${p.name} — ${p.cond} ${p.temp}度`,
    cctvAria: (name: string) => `查看${name}实时 CCTV`,
    cctvTitle: '用实时 CCTV 查看天空',
    windSr: '风速',
    precipSr: '降水',
    currentBadge: '📍 当前位置',
    recommendedBadge: '☀️ 推荐避难所',
  },

  map: {
    title: '济州天气地图一览',
    hint: '点击区域或图钉，下方会展开各景点的天气',
    aria: '济州6大区域天气地图',
    showDetail: '查看景点天气',
    selected: '已选区域',
    legendRoute: '推荐路线',
    legendCctv: '可查看 CCTV',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}：${p.cond}，气温${p.temp}度，风速 ${p.wind}m/s，${p.precip}`,
    pinCurrent: '📍 当前位置',
    pinRecommended: '☀️ 推荐',
    me: '📍 我的位置',
    meDefault: '📍 济州机场（默认）',
    meTest: '📍 我的位置（测试）',
    recenter: '重新定位',
    zoomOut: '查看全图',
    gpsTest: 'GPS 测试位置',
    gpsSources: { gps: '真实 GPS', airport: '济州市（济州机场）', jungmun: '中文旅游区' },
    legendMe: '我的位置',
    legendMyRoute: '前往晴天的路线',
    nearestTitle: '离你最近的晴天地点',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km} 公里 · 驾车约 ${p.minutes} 分钟`,
    noSunny: '目前全岛没有晴天的景点',
    idle: '开启定位后，地图上会显示蓝点和前往最近晴天地点的路线',
    showMe: '📍 显示我的位置',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 最近的晴天地点：${p.spot}（${p.km} 公里 · 驾车约 ${p.minutes} 分钟）`,
    toastTest: (name: string) => `🧪 测试位置：${name}`,
    accuracy: (m: number) => `误差约 ${m} 米`,
  },

  detail: {
    regionGroup: '选择区域',
    eyebrow: '各景点详细天气',
    grid: (nx: number, ny: number) => `气象厅网格 nx ${nx} · ny ${ny}`,
    sourceKma: '气象厅实时',
    sourceSim: '模拟数据',
    categoryGroup: '类别筛选',
    sortSuitability: '按适宜度排序',
    loading: '正在加载各景点天气',
    empty: '该区域没有此类别的景点',
    showAll: '查看全部',
    footnote:
      '游览适宜度按地形分别判断 · 海滩·火山丘风速 6m/s 起需注意，9~10m/s 起建议回避 · 森林步道有树木挡风，8m/s 起需注意 · 室内景点下雨也可游览',
    bannerEscapeLabel: '☀️ 推荐晴天避难所',
    bannerDryLabel: '🌤️ 无雨避难处',
    bannerRecommended: '{label} — 从{from}开车约{minutes}，现在出发预计{time}到达。',
    bannerCurrentRainy: (_p: { name: string; dest: string }) =>
      '您所在的{name}现在{cond}，建议避开户外景点。可以选择室内景点，或开车约{minutes}前往{dest}。',
    viewSpots: (name: string) => `查看${name}的景点`,
    bannerAllRainy: '全岛都在下雨或刮大风。🟡 建议优先游览室内景点。',
    bannerCurrentSunny: '您所在的地方就是{shelter} ☀️ 先逛逛附近的景点吧！',
    bannerCurrentCloudy: (_name: string) => '您所在的{name}现在{cond} · 暂无降雨。',
    bannerOtherRainy: (_name: string) =>
      '{name}现在{cond}（从{from}开车约{minutes}）。推荐以室内和森林步道为主。',
    bannerOther: '从{from}开车约{minutes} · 现在出发预计{time}到达。',
  },

  spotCard: {
    inRegion: '您所在的区域',
    temp: '气温',
    feels: '体感',
    wind: '风速',
    pop: '降水概率',
    approximate: '景点网格数据获取失败，显示的是区域代表观测值',
    cctv: '📹 查看实时 CCTV',
  },

  directions: {
    button: '🗺️ 导航',
    kakao: 'Kakao 地图导航',
    naver: '在 Naver 地图中查看',
    google: '在 Google 地图中查看',
  },

  cctv: {
    eyebrow: '实时 CCTV 天空核实',
    loadingIts: '正在查找附近的道路 CCTV…',
    camGroup: '选择摄像头',
    simBadge: '模拟画面 · 非真实影像',
    readingsTitle: '气象厅数据',
    readingsLive: '超短期实况',
    readingsSim: '模拟数据',
    labels: {
      temp: '气温 T1H',
      feels: '体感温度',
      wind: '风速 WSD',
      rain: '1小时降水 RN1',
      pty: '降水类型 PTY',
      reh: '湿度 REH',
      sky: '天空状况 SKY',
      pop: '降水概率 POP',
    },
    skyEstimated: '根据湿度·降水推算',
    observed: (p: { time: string; nx: number; ny: number }) => `${p.time}观测 · 网格 nx ${p.nx}，ny ${p.ny}`,
    approximate: ' · 区域代表观测值',
    crossTitle: '交叉核实',
    crossKma: '气象厅数据：',
    crossCctv: 'CCTV 画面：',
    crossCctvLive: '请在真实 CCTV 画面中亲自查看天空、路面和海浪',
    crossCctvSim: '这是根据数据绘制的模拟画面',
    verdict: '判断：',
    hints: [
      '☀️ 天空明亮、影子清晰 → 晴',
      '🌧️ 路面反光、能看到雨丝或雨刷 → 雨',
      '💨 旗帜、树枝、海浪剧烈晃动 → 大风',
    ],
    liveTag: '真实影像',
    liveDistance: (km: string) => `距景点约 ${km}km`,
    liveNote: '这是监控摄像头，画面可能不是景点正前方。请用来查看周边的天空和海面、路面状况。',
    simNote: '这是根据气象厅数据绘制的模拟画面。点击前面带红点的标签即可观看真实 CCTV 影像。',
    itsError: (message: string) => `无法加载 ITS 道路 CCTV（${message}）`,
    providerJeju: (kind: string) => `济州灾难安全对策本部 · ${kind}`,
    providerIts: '国家交通信息中心 道路 CCTV',
    kinds: { coast: '海岸灾害危险区', mountain: '山区积雪监测' },
    guideTitle: '真实 CCTV 影像来源 · 查看更多 CCTV',
    guide1:
      '默认影像来自济州特别自治道灾难安全对策本部公开的实时 CCTV（海岸灾害危险区12处 · 山区积雪监测7处）中离景点较近的摄像头，无需认证密钥即可直接播放。',
    guide2: '在 {env} 的 {key} 中填入国家交通信息中心（ITS）CCTV 认证密钥，即可同时显示半径5km内的道路 CCTV。',
    guide3: '济州市区及海岸道路的交通 CCTV 可在济州特别自治道交通信息中心网站查看更多。',
    linkBangjae: '济州灾难安全对策本部 CCTV',
    linkIts: '国家交通信息中心',
    linkJejuIts: '济州交通信息中心',
    sim: {
      toward: (title: string) => `${title}方向`,
      entryRoad: (region: string) => `${region}进入道路`,
      coast: (region: string) => `${region}海岸`,
      town: (region: string) => `${region}市区`,
      ridge: '山间山脊',
      forest: '森林步道入口',
      road: (region: string) => `${region}道路`,
      sceneAria: '模拟 CCTV 画面',
    },
  },

  player: {
    noHls: '此浏览器不支持 HLS 实时流媒体',
    streamFailed: '无法加载 CCTV 视频流（已停止播出或限制外部访问）',
    playerFailed: '无法加载视频播放器',
    mixedContent: '此 CCTV 为 http 地址，无法在安全（https）页面中直接播放',
    imageFailed: '无法加载 CCTV 图像',
    videoFailed: '无法加载 CCTV 视频',
    imageAlt: (name: string) => `${name} CCTV 画面`,
  },

  status: {
    fallbackTitle: '无法加载实时数据，已切换为模拟数据（情景 A）。',
    reason: (reason: string) => `原因：${reason}`,
    loadingTitle: '正在加载气象厅实时数据…',
    loadingHint: '如无响应，将自动切换为模拟数据',
  },

  apiErrors: {
    NO_KEY: '未设置 API 认证密钥',
    TIMEOUT: 'API 响应超时',
    NETWORK: '网络错误，无法连接 API',
    NO_DATA: 'API 响应中没有观测值',
    BAD_RESPONSE: '无法解析 API 响应（请检查认证密钥和代理设置）',
    AUTH: '认证密钥未注册或有误（请确认使用申请是否已获批准）',
    HTTP: (status: string) => `API 服务器返回 HTTP ${status}`,
    UNKNOWN: '发生未知错误',
  },

  footer: {
    about:
      '济州岛以汉拿山为界，各地天气差异很大。本应用利用这种局地天气，为身处雨中的您指引最近的晴天去处。',
    sourcesTitle: '数据来源',
    sourceKma: '韩国气象厅短期预报查询服务 — 超短期实况 · 超短期预报 · 短期预报',
    sourceJejuCctv: '济州特别自治道灾难安全对策本部实时 CCTV',
    sourceIts: '国家交通信息中心（ITS）CCTV 开放 API',
    connected: '（已连接）',
    notSet: '（未设置密钥）',
    usageTitle: '使用说明',
    usage: [
      '模拟模式中的数据并非真实观测值。',
      '行车时间为各区域代表地点之间的平均驾车时间。',
      '山区和海岸天气变化快，出发前请再用 CCTV 确认一下。',
    ],
  },

  nav: {
    aria: '主要页面',
    home: '首页',
    map: '济州地图',
    cctv: '实时CCTV',
    ai: 'AI向导',
  },

  cctvTab: {
    title: '实时CCTV',
    hint: '点击海岸或山区摄像头，立即查看此刻的天空和大海',
    coast: '海岸摄像头',
    mountain: '山区·道路摄像头',
    open: (name: string) => `打开${name}的CCTV`,
  },

  install: {
    title: '像App一样安装',
    body: '添加到主屏幕后，可以像App一样直接打开，没有地址栏。',
    installButton: '安装',
    /** 자리표시자: {share} (공유 아이콘) */
    iosSteps: '在 Safari 中点击 {share} 分享按钮 →「添加到主屏幕」。',
    /** 자리표시자: {menu} (메뉴 아이콘) */
    androidSteps: '打开浏览器菜单 {menu} →「添加到主屏幕」或「安装应用」。',
  },

  chat: {
    open: '打开 AI 天气助手',
    title: 'AI 天气助手',
    subtitle: '可以打字或语音提问',
    placeholder: '例如：现在哪里最晴朗？',
    send: '发送',
    micStart: '语音提问',
    micStop: '停止聆听',
    listening: '正在聆听… 请说话',
    voiceOn: '语音播报回答：开',
    voiceOff: '语音播报回答：关',
    stopSpeaking: '停止朗读',
    noMic: '此浏览器不支持语音识别（推荐使用 Chrome·Edge·Safari）',
    micDenied: '麦克风权限已关闭，请检查浏览器地址栏中的权限设置',
    micError: '没听清，请再说一遍',
    noVoice: '此设备没有该语言的语音，将使用默认语音朗读',
    you: '我',
    bot: '助手',
    quick: {
      sunny: '现在哪里最晴朗？',
      coastWind: '海边风大吗？',
      cctv: '打开推荐地区的CCTV',
    },
    greeting:
      '你好！我是济州天气助手 ☀️ 哪里现在是晴天、各地区的天气和风力、CCTV 画面，都可以打字或语音问我。',
    simNote: '（基于模拟数据）',
    answers: {
      sunniest: (p: { name: string; cond: string; temp: number; wind: number; minutes: number | null; from: string }) =>
        `现在最晴朗的地方是${p.name} ☀️ ${p.cond}，${p.temp}°C，风 ${p.wind}m/s。${
          p.minutes ? `从${p.from}开车约${p.minutes}分钟。` : ''
        }`,
      stayHere: (p: { name: string; cond: string; temp: number }) =>
        `您所在的${p.name}已经是${p.cond}（${p.temp}°C）了 ☀️ 先逛逛附近的景点吧！`,
      noSunny: (p: { name: string; cond: string; temp: number }) =>
        `现在没有晴天的地方。天气相对较好的是${p.name}（${p.cond}，${p.temp}°C）。`,
      allRainy: '现在全岛都有雨或大风 🌧️ 推荐去室内景点。',
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}：${p.cond}，${p.temp}°C（体感 ${p.feels}°C），风 ${p.wind}m/s，${p.precip}。`,
      regionGood: '很适合出游的天气 👍',
      regionCaution: '有风，记得带件防风外套。',
      regionAvoid: '建议避开户外景点，以室内为主。',
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `海滩中风最大的是${p.spot}，风速 ${p.wind}m/s（${p.verdict}）。`,
      coastCalm: (p: { spot: string; wind: number }) => `风最小的海滩是${p.spot}（${p.wind}m/s）。`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.name}的海滩${p.spot}现在风速 ${p.wind}m/s（${p.verdict}）。`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${p.name}现在刮${p.dir}，风速 ${p.wind}m/s。`,
      rainWhere: (names: string) => `现在下雨·下雪的地方：${names}。`,
      noRain: '现在岛上没有下雨的地方 🙌',
      cctvOpening: (name: string) => `正在打开${name}附近的实时 CCTV 📹`,
      showingRegion: (name: string) => `已在下方展开${name}各景点的天气。`,
      help:
        '可以这样问我：“现在哪里最晴朗？”、“城山天气怎么样？”、“海边风大吗？”、“打开中文的CCTV”、“哪里在下雨？”',
    },
    actions: {
      openCctv: (name: string) => `📹 ${name} CCTV`,
      showSpots: (name: string) => `查看${name}的景点`,
    },
  },

  places: {
    regions: {
      'jeju-city': { name: '济州市', direction: '北部', description: '机场 · 老城区 · 东门市场' },
      'aewol-hallim': { name: '涯月·翰林', direction: '西北部', description: '涯月咖啡街 · 挟才海滩' },
      'seongsan-gujwa': { name: '城山·旧左', direction: '东部', description: '城山日出峰 · 月汀里 · 牛岛' },
      'seogwipo-jungmun': { name: '西归浦·中文', direction: '西南部', description: '中文旅游区 · 天地渊 · 山房山' },
      'pyoseon-namwon': { name: '表善·南元', direction: '东南部', description: '表善海滩 · 城邑村 · 大岩海岸' },
      hallasan: { name: '汉拿山·山区', direction: '中部高地', description: '御里牧 · 灵室 · 1100高地' },
    },
    spots: {
      // 济州市
      yongduam: {
        name: '龙头岩',
        description: '形似巨龙升天的海岸熔岩 · 距机场10分钟',
        tip: '浪大的日子可能会禁止靠近岩石',
      },
      'iho-teu': {
        name: '梨湖木马海边',
        description: '立有红白木马灯塔、靠近机场的海滩',
        tip: '虽是看日落的好地方，但海风通常较大',
      },
      'dongmun-market': {
        name: '东门传统市场',
        description: '带顶棚的拱廊式传统市场 · 雨天避雨首选',
        tip: '夜市在傍晚时段开放',
      },
      saryeoni: {
        name: '思连伊林荫路',
        description: '海拔400米左右、杉树与枹栎茂密的中山间森林步道',
        tip: '树林能挡风雨，小雨天反而更有意境',
      },
      'halla-arboretum': {
        name: '汉拿树木园',
        description: '靠近市区的树木园与光伊岳散步道',
      },

      // 涯月·翰林
      hyeopjae: {
        name: '挟才海水浴场',
        description: '可眺望飞扬岛的翡翠色浅海',
        tip: '刮西北风时，海边体感风力特别大',
      },
      handam: {
        name: '涯月翰潭海岸散步路',
        description: '与涯月咖啡街相连的海岸散步路',
        tip: '刮大风时海浪会漫上步道',
      },
      'saebyeol-oreum': {
        name: '新星岳',
        description: '芒草山脊绝美的西部代表性火山丘（海拔519m）',
        tip: '山顶山脊上没有挡风的地方',
      },
      'geum-oreum': {
        name: '金岳',
        description: '火山口湿地与开阔的西部景观',
        tip: '这里是滑翔伞胜地，风大的日子很多',
      },
      'hallim-park': {
        name: '翰林公园',
        description: '汇集椰子树道、熔岩洞窟和花园的主题公园',
        tip: '挟才窟·双龙窟洞窟区可以避雨',
      },

      // 城山·旧左
      'seongsan-ilchulbong': {
        name: '城山日出峰',
        description: '联合国教科文组织世界自然遗产凝灰岩锥（海拔182m）',
        tip: '登顶台阶段会直面海风',
      },
      seopjikoji: {
        name: '涉地可支',
        description: '可眺望城山日出峰的海岸草原步道',
      },
      woljeong: {
        name: '月汀里海边',
        description: '海水清澈、有咖啡街的东北部海滩',
      },
      bijarim: {
        name: '榧子林',
        description: '树龄500~800年的榧子树约2800棵组成的森林',
        tip: '林中的风比外面小得多',
      },
      udo: {
        name: '牛岛',
        description: '从城山港乘渡轮15分钟，形似卧牛的小岛',
        tip: '发布风浪预警或刮大风时渡轮会停航',
      },

      // 西归浦·中文
      'jungmun-saekdal': {
        name: '中文穑达海滩',
        description: '中文旅游区代表性海滩，冲浪胜地',
      },
      cheonjiyeon: {
        name: '天地渊瀑布',
        description: '暖温带森林峡谷中高22米的瀑布步道',
        tip: '峡谷地形，风通常比较小',
      },
      jusangjeolli: {
        name: '柱状节理带',
        description: '六角形玄武岩石柱排列而成的海岸悬崖',
      },
      yongmeori: {
        name: '龙头海岸',
        description: '山房山下层层堆叠的砂岩海岸',
        tip: '满潮或浪大时禁止参观（当天务必确认）',
      },
      'camellia-hill': {
        name: '山茶花之丘',
        description: '汇集世界各国山茶树的花园',
        seasonal: '现在正是山茶花季 🌺',
      },

      // 表善·南元
      'pyoseon-beach': {
        name: '表善海水浴场',
        description: '退潮时会露出宽阔圆形白沙滩的海滩',
      },
      seongeup: {
        name: '城邑民俗村',
        description: '保留着茅草屋和石墙的朝鲜时代旌义县邑城村落',
        tip: '可以以茅草屋内部和展示空间为主参观',
      },
      hueree: {
        name: '休爱里自然生活公园',
        description: '四季花园与柑橘体验农场',
        seasonal: '正值山茶花·摘柑橘体验季 🍊',
      },
      keuneong: {
        name: '大岩海岸',
        description: '朝鲜半岛形状的树林隧道与海岸悬崖步道',
      },
      'jeju-folk-village': {
        name: '济州民俗村',
        description: '迁建济州传统民居的户外民俗博物馆',
        tip: '以展馆和茅草屋室内为主，雨天也适合参观',
      },

      // 汉拿山·山区
      eorimok: {
        name: '御里牧登山路',
        description: '通往威势岳（1700m）的汉拿山西北侧路线',
        tip: '发布大雪·大风预警时禁止入山',
      },
      yeongsil: {
        name: '灵室登山路',
        description: '途经屏风岩·五百罗汉、最短的汉拿山路线',
        tip: '冬季必须准备冰爪和雪套',
      },
      'gosi-1100': {
        name: '1100高地湿地',
        description: '1100公路休息站旁的拉姆萨尔湿地栈道',
        tip: '冬季雾凇胜地 · 路面结冰时需要防滑链',
      },
      ecoland: {
        name: '生态乐园',
        description: '在原始森林“Gotjawal”中穿行的小火车主题公园',
        tip: '有火车车厢，雨天也适合游览',
      },
      seongpanak: {
        name: '城板岳登山路',
        description: '通往山顶白鹿潭的平缓东侧路线',
        tip: '登顶（白鹿潭）需要提前预约',
      },
    },
    cctvs: {
      tapdong: '塔洞',
      'gujwa-office': '旧左邑事务所（细花）',
      sinchang: '新昌里浦口',
      ongpo: '瓮浦港',
      namwon: '南元渔村合作社',
      'beophwan-port': '法还浦口',
      'beophwan-fishery': '法还渔村合作社',
      'seogwi-port': '西归浦港',
      'jungmun-beach': '中文海水浴场',
      onpyeong: '温平渔村合作社',
      sanbangsan: '山房山',
      'pyeonghwa-bridge': '平和桥',
      'bijarim-ro': '榧子林路',
      'pyeonghwa-ro': '平和路入口',
      yeongsil: '灵室',
      samdasoo: '三多水工厂（桥来）',
      isidore: '今岳 伊西多尔牧场',
      moseulpo: '摹瑟浦 预备军训练场入口',
      topyeong: '吐坪 柑橘流通中心',
    },
    udo: '牛岛',
  },
};
