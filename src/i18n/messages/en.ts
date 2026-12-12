import type { Messages } from './ko';

export const en: Messages = {
  meta: {
    title: 'Jeju Weather Escape · 제주 맑음 대피소',
    description: 'Raining in Jeju? We’ll find you the nearest sunny spot',
  },

  common: {
    appName: 'Jeju Weather Escape',
    tagline: 'Raining now? Sunshine is just 25 minutes away!',
    skipToContent: 'Skip to main content',
    language: 'Language',
    close: 'Close',
    openNewWindow: 'Open in new window',
    retry: 'Try again',
    refresh: 'Refresh',
    current: 'Now',
    minutes: (n: number) => `${n} min`,
    aboutMinutes: (n: number) => `about ${n} min`,
    byCar: (n: number) => `about ${n} min by car`,
    arriveAt: (time: string) => `Arrive ${time}`,
    places: (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`,
    observedAt: (time: string) => `Observed at ${time}`,
  },

  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

  weather: {
    sky: { clear: 'Sunny', partlyCloudy: 'Mostly cloudy', overcast: 'Cloudy' },
    precip: {
      none: 'None',
      rain: 'Rain',
      rainSnow: 'Rain/snow',
      snow: 'Snow',
      shower: 'Showers',
      drizzle: 'Drizzle',
      drizzleSnow: 'Drizzle·flurries',
      snowFlurry: 'Flurries',
    },
    strongWind: 'Strong wind',
    withStrongWind: (base: string) => `${base}·Strong wind`,
    noPrecip: 'No rain',
    precipAmount: (label: string, mm: number) => `${label} ${mm}mm`,
    tone: { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rain·Wind' },
    windDirs: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
    windFrom: (dir: string) => `${dir} wind`,
    windSpeed: (value: number) => `Wind ${value}m/s`,
    wind: (value: number) => `Wind ${value}m/s`,
    humidity: (value: number) => `Humidity ${value}%`,
  },

  category: { 해변: 'Beach', 오름: 'Oreum', 숲길: 'Forest trail', '실내/전시': 'Indoor/Museum', all: 'All' },

  suitability: {
    good: 'Great to go now',
    caution: 'Windy (bring a raincoat)',
    avoid: 'Rain/wind – take shelter',
  },

  assess: {
    indoorDanger: (p: { wind: number }) => `Heavy rain and strong wind (${p.wind}m/s) make travel itself risky`,
    indoorRain: () => 'Fine to visit indoors · bring an umbrella for the walk from the parking lot',
    indoorWindy: (p: { wind: number }) => `Strong wind (${p.wind}m/s) · stick to the indoor areas`,
    indoorGood: () => 'Indoor attraction, so the weather barely matters',
    forestLightRain: (p: { rain: number }) =>
      `Light rain${p.rain > 0 ? ` (${p.rain}mm/h)` : ''} · the trees block the wind and rain, so a raincoat is enough`,
    snowing: () => 'It’s snowing · paths are slippery and visibility is poor',
    raining: (p: { rain: number }) => `It’s raining${p.rain > 0 ? ` (${p.rain}mm/h)` : ''}`,
    coastStorm: (p: { wind: number }) => `Strong coastal wind ${p.wind}m/s · rough waves and sea spray`,
    ridgeStorm: (p: { wind: number }) => `Strong wind ${p.wind}m/s · ridges and summits are dangerous`,
    forestStorm: (p: { wind: number }) => `Strong wind ${p.wind}m/s · watch out for falling branches`,
    windy: (p: { wind: number }) => `Wind ${p.wind}m/s · bring a windbreaker and a raincoat`,
    highPop: (p: { pop: number }) => `${p.pop}% chance of rain · bring a raincoat`,
    clearCalm: () => 'Sunny and calm · now’s your chance',
    cloudyOk: () => 'A few clouds, but no rain or wind to worry about',
  },

  scenario: {
    A: {
      tagline: 'Rain in Jeju City · Sun in Seogwipo',
      description:
        'The northwest monsoon piles rain clouds on the north side of Hallasan while the south, beyond the mountain, clears up — the classic “rainy north, sunny south” pattern',
    },
    B: {
      tagline: 'Rain in the east · Sun in the west',
      description:
        'Easterly winds from a low passing to the south bring rain to the east coast, while the west side of Hallasan sits in a rain shadow and stays clear',
    },
  },

  header: {
    modeGroup: 'Data mode · Scenario test',
    live: 'Live',
    liveCaption: 'KMA API',
    scenario: (id: string) => `Scenario ${id}`,
    liveDisabled: 'Add VITE_KMA_API_KEY to your .env file to enable live mode',
    trustLiveTitle: 'Weather is cross-checked against KMA real-time observations and coastal/road CCTV footage',
    trustSimTitle: 'In live mode, weather is cross-checked against KMA real-time observations and coastal/road CCTV footage',
    trustShort: 'KMA observations + coastal/road CCTV check',
    trustLong: 'Linked to the KMA real-time observation API + verified with live CCTV of Jeju’s main coasts and roads',
    nowTime: 'Current time',
    autoRefresh: (time: string) => `Observed at ${time} · auto-refreshes every 10 min`,
    connecting: 'Connecting to live data…',
    liveOn: 'Live data on',
    apiFallback: 'API not connected → simulation',
    simTitle: 'Sample data you can test right away without an API key. These are not real observations.',
    simPill: (id: string) => `Simulated data · Scenario ${id}`,
  },

  hero: {
    whereAreYou: 'Where are you now?',
    locate: '📍 Auto-set my location',
    regionOption: (p: { name: string; direction: string; cond: string; temp: number }) =>
      `${p.name} (${p.direction}) · ${p.cond} ${p.temp}°C`,
    currentPart: (_name: string) => 'Right now {name} is {cond} ({temp}, {wind}) {emoji}',
    stay: '{current} — you’re already at a {shelter}!',
    shelterWord: 'sunny shelter',
    escape: (p: { destName: string; destCond: string; urgent: boolean }) =>
      `{current}{arrow}{dest}, about {minutes} away by car, is {cond} ({temp}) {emoji} ${
        p.urgent ? 'Head there right now!' : 'Go chase the sunshine!'
      }`,
    dry: (_p: { destName: string; destCond: string }) =>
      '{current}{arrow}Nowhere is sunny, but {dest}, about {minutes} away by car, is dry and {cond} ({temp}) {emoji}. Head there to escape the rain!',
    allRainy: 'Rain and strong wind across the whole island right now 🌧️ Plan your day around indoor attractions.',
    noneHere: '{current} — nowhere is sunny right now, but there’s no rain here. Start with the spots nearby.',
    subline: '{name} · {desc} · Leave now and arrive around {time}',
    goodNow: 'Good to go now: {names}',
    night: 'The sun has set · avoid coasts and oreums after dark and use this to plan tomorrow',
    showSpots: 'See spots in the recommended area',
    checkCctv: 'Check the sky on live CCTV',
    routeTitle: 'Sunny escape route',
    here: 'You are here',
    shelter: 'Recommended shelter',
    islandNow: 'Island right now',
    overviewTitle: 'Weather by area now',
    altStay: 'Other sunny spots nearby',
    altDry: 'Other options',
    altEscape: 'Other sunny spots',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 You’re in ${p.here} → nearest sunny spot: ${p.dest} (about ${p.minutes} min by car)`,
    toastLocatedSunny: (here: string) => `📍 You’re in ${here} · it’s already sunny here ☀️`,
    locating: 'Finding your location…',
    regionsTitle: 'Live weather by area',
    regionsHint: 'Tap a card to see the spot weather below',
    travelFrom: (name: string) => `Travel times from ${name}`,
    toastLocated: (name: string) => `Location set to ${name}`,
    gpsFallback: {
      outside: 'You seem to be outside Jeju, so we’re showing Jeju International Airport (Jeju City) for now',
      denied: 'Location permission is off, so we’re showing Jeju International Airport (Jeju City) for now',
      unsupported: 'This browser can’t share your location, so we’re showing Jeju International Airport (Jeju City) for now',
      failed: 'We couldn’t find you yet, so we’re showing Jeju International Airport (Jeju City) for now',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `Select ${p.name} — ${p.cond}, ${p.temp} degrees`,
    cctvAria: (name: string) => `Check live CCTV for ${name}`,
    cctvTitle: 'Check the sky on live CCTV',
    windSr: 'Wind speed',
    precipSr: 'Precipitation',
    currentBadge: '📍 You are here',
    recommendedBadge: '☀️ Recommended',
  },

  map: {
    title: 'Jeju weather at a glance',
    hint: 'Tap an area or pin to see the weather at each spot below',
    aria: 'Weather map of Jeju’s 6 areas',
    showDetail: 'See spot weather',
    selected: 'Selected area',
    legendRoute: 'Suggested route',
    legendCctv: 'CCTV available',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}: ${p.cond}, ${p.temp} degrees, wind ${p.wind}m/s, ${p.precip}`,
    pinCurrent: '📍 You are here',
    pinRecommended: '☀️ Recommended',
    me: '📍 My location',
    meDefault: '📍 Jeju Airport (default)',
    meTest: '📍 My location (test)',
    recenter: 'Find my location again',
    zoomOut: 'Show the whole map',
    gpsTest: 'GPS test location',
    gpsSources: { gps: 'My real GPS', airport: 'Jeju City (Airport)', jungmun: 'Jungmun' },
    legendMe: 'My location',
    legendMyRoute: 'Way to the sun',
    nearestTitle: 'Nearest sunny spot from you',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km} km · about ${p.minutes} min by car`,
    noSunny: 'No sunny spots anywhere on the island right now',
    idle: 'Turn on your location to see a blue dot and the way to the nearest sunny spot',
    showMe: '📍 Show my location',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 Nearest sunny spot: ${p.spot} (${p.km} km · about ${p.minutes} min by car)`,
    toastTest: (name: string) => `🧪 Test location: ${name}`,
    accuracy: (m: number) => `±${m} m`,
  },

  detail: {
    regionGroup: 'Choose an area',
    eyebrow: 'Weather by spot',
    grid: (nx: number, ny: number) => `KMA grid nx ${nx} · ny ${ny}`,
    sourceKma: 'KMA live',
    sourceSim: 'Simulation',
    categoryGroup: 'Category filter',
    sortSuitability: 'Best to visit first',
    loading: 'Loading weather for each spot',
    empty: 'No spots in this category for this area',
    showAll: 'Show all',
    footnote:
      'Suitability depends on the terrain · beaches and oreums: caution from 6m/s wind, take shelter from 9–10m/s · forest trails: caution from 8m/s as trees block the wind · indoor spots are fine even in the rain',
    bannerEscapeLabel: '☀️ Recommended sunny shelter',
    bannerDryLabel: '🌤️ Rain-free refuge',
    bannerRecommended: '{label} — about {minutes} by car from {from}. Leave now and you’ll arrive around {time}.',
    bannerCurrentRainy: (_p: { name: string; dest: string }) =>
      'It’s {cond} in {name}, where you are, so outdoor spots are best avoided. Pick an indoor spot or drive about {minutes} to {dest}.',
    viewSpots: (name: string) => `See spots in ${name}`,
    bannerAllRainy: 'Rain and strong wind across the whole island. 🟡 Indoor spots come first.',
    bannerCurrentSunny: 'You’re already at a {shelter} ☀️ Start with the spots nearby!',
    bannerCurrentCloudy: (_name: string) => 'It’s {cond} in {name}, where you are · no rain expected.',
    bannerOtherRainy: (_name: string) =>
      '{name} is {cond} right now (about {minutes} by car from {from}). Indoor spots and forest trails are recommended.',
    bannerOther: 'About {minutes} by car from {from} · leave now and arrive around {time}.',
  },

  spotCard: {
    inRegion: 'In your area',
    temp: 'Temp',
    feels: 'Feels like',
    wind: 'Wind',
    pop: 'Rain chance',
    approximate: 'Couldn’t load this spot’s grid, so showing the area’s representative reading',
    cctv: '📹 Check live CCTV',
  },

  directions: {
    button: '🗺️ Directions',
    kakao: 'Directions in KakaoMap',
    naver: 'View in Naver Map',
    google: 'View in Google Maps',
  },

  cctv: {
    eyebrow: 'Live CCTV sky check',
    loadingIts: 'Looking for nearby road CCTV…',
    camGroup: 'Choose a camera',
    simBadge: 'Simulated view · not real footage',
    readingsTitle: 'KMA readings',
    readingsLive: 'Real-time obs.',
    readingsSim: 'Simulation',
    labels: {
      temp: 'Temp T1H',
      feels: 'Feels like',
      wind: 'Wind WSD',
      rain: '1h rain RN1',
      pty: 'Precip. type PTY',
      reh: 'Humidity REH',
      sky: 'Sky SKY',
      pop: 'Rain chance POP',
    },
    skyEstimated: 'Estimated from humidity/rain',
    observed: (p: { time: string; nx: number; ny: number }) => `Observed at ${p.time} · grid nx ${p.nx}, ny ${p.ny}`,
    approximate: ' · area representative reading',
    crossTitle: 'Cross-check',
    crossKma: 'KMA readings:',
    crossCctv: 'CCTV view:',
    crossCctvLive: 'Check the sky, roads and waves yourself on the real CCTV feed',
    crossCctvSim: 'A simulated view drawn from the readings',
    verdict: 'Verdict:',
    hints: [
      '☀️ Bright sky and sharp shadows → Sunny',
      '🌧️ Shiny wet roads, rain streaks or wipers → Rain',
      '💨 Flags, branches or waves whipping around → Strong wind',
    ],
    liveTag: 'Live feed',
    liveDistance: (km: string) => `About ${km}km from the spot`,
    liveNote:
      'These are monitoring cameras, so they may not show the spot itself. Use them to check the sky, sea and road conditions nearby.',
    simNote: 'A simulated view drawn from KMA readings. Tap a tab with a red dot above to watch the real CCTV feed.',
    itsError: (message: string) => `Couldn’t load ITS road CCTV (${message})`,
    providerJeju: (kind: string) => `Jeju Disaster & Safety HQ · ${kind}`,
    providerIts: 'National Transport Information Center road CCTV',
    kinds: { coast: 'Coastal hazard zone', mountain: 'Mountain snow watch' },
    guideTitle: 'Where the CCTV feeds come from · how to see more',
    guide1:
      'The default feeds are the cameras closest to each spot from the live CCTV published by Jeju’s Disaster & Safety HQ (12 coastal hazard zones · 7 mountain snow-watch points). They play right away, no key needed.',
    guide2:
      'Put a National Transport Information Center (ITS) CCTV key in {key} in {env} to also show road CCTV within 5km.',
    guide3: 'More traffic CCTV for Jeju city streets and coastal roads is on the Jeju Traffic Information Center website.',
    linkBangjae: 'Jeju Disaster & Safety HQ CCTV',
    linkIts: 'National Transport Information Center',
    linkJejuIts: 'Jeju Traffic Information Center',
    sim: {
      toward: (title: string) => `Toward ${title}`,
      entryRoad: (region: string) => `Road into ${region}`,
      coast: (region: string) => `${region} coast`,
      town: (region: string) => `${region} town`,
      ridge: 'Mountain ridge',
      forest: 'Forest trail entrance',
      road: (region: string) => `${region} road`,
      sceneAria: 'Simulated CCTV view',
    },
  },

  player: {
    noHls: 'This browser doesn’t support HLS live streaming',
    streamFailed: 'Couldn’t load the CCTV stream (broadcast stopped or external access restricted)',
    playerFailed: 'Couldn’t load the video player',
    mixedContent: 'This CCTV uses an http address, so it can’t play inside a secure (https) page',
    imageFailed: 'Couldn’t load the CCTV image',
    videoFailed: 'Couldn’t load the CCTV video',
    imageAlt: (name: string) => `${name} CCTV view`,
  },

  status: {
    fallbackTitle: 'Couldn’t load live data, so we switched to simulation (Scenario A).',
    reason: (reason: string) => `Reason: ${reason}`,
    loadingTitle: 'Loading live KMA data…',
    loadingHint: 'If there’s no response, we’ll switch to simulated data automatically',
  },

  apiErrors: {
    NO_KEY: 'No API key is set',
    TIMEOUT: 'The API took too long to respond',
    NETWORK: 'Couldn’t reach the API due to a network error',
    NO_DATA: 'The API response has no observations',
    BAD_RESPONSE: 'Couldn’t read the API response (check your API key and proxy settings)',
    AUTH: 'The API key isn’t registered or is invalid (check that your application was approved)',
    HTTP: (status: string) => `The API server responded with HTTP ${status}`,
    UNKNOWN: 'An unknown error occurred',
  },

  footer: {
    about:
      'Jeju’s weather can differ sharply from one side of Hallasan to the other. We use those local differences to guide you from the rain to the nearest sunny spot.',
    sourcesTitle: 'Data sources',
    sourceKma: 'KMA short-range forecast service — real-time observations · nowcast · short-range forecast',
    sourceJejuCctv: 'Jeju Special Self-Governing Province Disaster & Safety HQ live CCTV',
    sourceIts: 'National Transport Information Center (ITS) CCTV open API',
    connected: '(connected)',
    notSet: '(no key set)',
    usageTitle: 'Good to know',
    usage: [
      'Numbers in simulation mode are not real observations.',
      'Travel times are average driving times between each area’s reference points.',
      'Mountain and coastal weather can change fast, so double-check the CCTV before you set off.',
    ],
  },

  nav: {
    aria: 'Main screens',
    home: 'Home',
    map: 'Jeju map',
    cctv: 'Live CCTV',
    ai: 'AI guide',
  },

  cctvTab: {
    title: 'Live CCTV',
    hint: 'Tap a coastal or mountain camera to check the sky and sea right now',
    coast: 'Coastal cameras',
    mountain: 'Mountain & road cameras',
    open: (name: string) => `Open ${name} CCTV`,
  },

  install: {
    title: 'Install as an app',
    body: 'Add it to your home screen to open it like an app, without the address bar.',
    installButton: 'Install',
    /** 자리표시자: {share} (공유 아이콘) */
    iosSteps: 'In Safari, tap the {share} Share button → “Add to Home Screen”.',
    /** 자리표시자: {menu} (메뉴 아이콘) */
    androidSteps: 'Open the browser menu {menu} → “Add to Home screen” or “Install app”.',
  },

  chat: {
    open: 'Open AI weather assistant',
    title: 'AI weather assistant',
    subtitle: 'Ask by text or voice',
    placeholder: 'e.g. Where is it sunniest right now?',
    send: 'Send',
    micStart: 'Ask by voice',
    micStop: 'Stop listening',
    listening: 'Listening… go ahead',
    voiceOn: 'Read answers aloud: on',
    voiceOff: 'Read answers aloud: off',
    stopSpeaking: 'Stop reading',
    noMic: 'This browser doesn’t support speech recognition (try Chrome, Edge or Safari)',
    micDenied: 'Microphone permission is off. Check the permission settings in your browser’s address bar',
    micError: 'Sorry, I didn’t catch that. Please try again',
    noVoice: 'No voice for this language on this device, so using the default voice',
    you: 'You',
    bot: 'Assistant',
    quick: {
      sunny: 'Where is it sunniest right now?',
      coastWind: 'How windy is it at the beaches?',
      cctv: 'Show me the CCTV for the recommended area',
    },
    greeting:
      'Hi! I’m your Jeju weather assistant ☀️ Ask me by text or voice where it’s sunny now, about weather and wind in each area, or to show you CCTV.',
    simNote: '(Based on simulated data)',
    answers: {
      sunniest: (p: { name: string; cond: string; temp: number; wind: number; minutes: number | null; from: string }) =>
        `The sunniest place right now is ${p.name} ☀️ ${p.cond}, ${p.temp}°C, wind ${p.wind}m/s.${
          p.minutes ? ` It’s about ${p.minutes} min by car from ${p.from}.` : ''
        }`,
      stayHere: (p: { name: string; cond: string; temp: number }) =>
        `${p.name}, where you are, is already ${p.cond} (${p.temp}°C) ☀️ Start with the spots nearby!`,
      noSunny: (p: { name: string; cond: string; temp: number }) =>
        `Nowhere is sunny right now. The best weather is in ${p.name} (${p.cond}, ${p.temp}°C).`,
      allRainy: 'There’s rain or strong wind across the whole island right now 🌧️ I’d suggest indoor attractions.',
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}: ${p.cond}, ${p.temp}°C (feels like ${p.feels}°C), wind ${p.wind}m/s, ${p.precip}.`,
      regionGood: 'Great weather for getting out 👍',
      regionCaution: 'It’s a bit windy, so bring a windbreaker.',
      regionAvoid: 'Skip the outdoor spots and stick to indoor ones.',
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `The windiest beach is ${p.spot} at ${p.wind}m/s (${p.verdict}).`,
      coastCalm: (p: { spot: string; wind: number }) => `The calmest beach is ${p.spot} (${p.wind}m/s).`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `Wind at ${p.spot} in ${p.name} is ${p.wind}m/s (${p.verdict}).`,
      windRegion: (p: { name: string; wind: number; dir: string }) =>
        `In ${p.name}, there’s a ${p.dir} blowing at ${p.wind}m/s right now.`,
      rainWhere: (names: string) => `Rain or snow right now in: ${names}.`,
      noRain: 'No rain anywhere on the island right now 🙌',
      cctvOpening: (name: string) => `Opening live CCTV near ${name} 📹`,
      showingRegion: (name: string) => `Here’s the weather for each spot in ${name}, below.`,
      help:
        'Try asking: "Where is it sunniest right now?", "How’s the weather in Seongsan?", "Is it windy at the beaches?", "Show me Jungmun CCTV", "Is it raining anywhere?"',
    },
    actions: {
      openCctv: (name: string) => `📹 ${name} CCTV`,
      showSpots: (name: string) => `See spots in ${name}`,
    },
  },

  places: {
    regions: {
      'jeju-city': { name: 'Jeju City', direction: 'North', description: 'Airport · Old town · Dongmun Market' },
      'aewol-hallim': { name: 'Aewol·Hallim', direction: 'Northwest', description: 'Aewol café street · Hyeopjae Beach' },
      'seongsan-gujwa': {
        name: 'Seongsan·Gujwa',
        direction: 'East',
        description: 'Seongsan Ilchulbong · Woljeong-ri · Udo Island',
      },
      'seogwipo-jungmun': {
        name: 'Seogwipo·Jungmun',
        direction: 'Southwest',
        description: 'Jungmun Resort · Cheonjiyeon · Sanbangsan',
      },
      'pyoseon-namwon': {
        name: 'Pyoseon·Namwon',
        direction: 'Southeast',
        description: 'Pyoseon Beach · Seongeup Village · Keuneong',
      },
      hallasan: { name: 'Hallasan·Highlands', direction: 'Central highlands', description: 'Eorimok · Yeongsil · 1100 Highland' },
    },
    spots: {
      yongduam: {
        name: 'Yongduam Rock',
        description: 'Coastal lava rock shaped like a dragon rising to the sky · 10 min from the airport',
        tip: 'Access to the rocks may be closed when waves are high',
      },
      'iho-teu': {
        name: 'Iho Tewoo Beach',
        description: 'Beach near the airport with red and white horse-shaped lighthouses',
        tip: 'A great sunset spot, but the sea breeze tends to be strong',
      },
      'dongmun-market': {
        name: 'Dongmun Traditional Market',
        description: 'Covered arcade-style traditional market · the top rainy-day refuge',
        tip: 'The night market opens in the evening',
      },
      saryeoni: {
        name: 'Saryeoni Forest Path',
        description: 'Mid-mountain trail at around 400m through dense cedar and oak forest',
        tip: 'The forest blocks wind and rain, so light rain only adds to the atmosphere',
      },
      'halla-arboretum': {
        name: 'Halla Arboretum',
        description: 'Arboretum close to downtown with a walking trail up Gwangi Oreum',
      },
      hyeopjae: {
        name: 'Hyeopjae Beach',
        description: 'Shallow emerald sea with views of Biyangdo Island',
        tip: 'The wind feels especially strong on the beach when it blows from the northwest',
      },
      handam: {
        name: 'Handam Coastal Walk',
        description: 'Seaside walking path connected to the Aewol café street',
        tip: 'In strong wind, waves wash over the path',
      },
      'saebyeol-oreum': {
        name: 'Saebyeol Oreum',
        description: 'The west’s signature oreum, famous for its silver-grass ridges (519m)',
        tip: 'There’s no shelter from the wind on the summit ridge',
      },
      'geum-oreum': {
        name: 'Geumoreum',
        description: 'Crater wetland and wide-open views of the west',
        tip: 'It’s a paragliding hotspot, so it’s often very windy',
      },
      'hallim-park': {
        name: 'Hallim Park',
        description: 'Theme park with palm-lined paths, lava caves and gardens',
        tip: 'The Hyeopjae and Ssangyong caves offer shelter from the rain',
      },
      'seongsan-ilchulbong': {
        name: 'Seongsan Ilchulbong',
        description: 'UNESCO World Natural Heritage tuff cone (182m)',
        tip: 'The stairs to the top are fully exposed to the sea wind',
      },
      seopjikoji: {
        name: 'Seopjikoji',
        description: 'Coastal meadow walk facing Seongsan Ilchulbong',
      },
      woljeong: {
        name: 'Woljeong-ri Beach',
        description: 'Northeast beach with crystal-clear water and a café street',
      },
      bijarim: {
        name: 'Bijarim Forest',
        description: 'Forest of about 2,800 nutmeg trees, 500–800 years old',
        tip: 'It’s much less windy inside the forest than outside',
      },
      udo: {
        name: 'Udo Island',
        description: 'Island shaped like a lying cow, 15 min by ferry from Seongsan Port',
        tip: 'Ferries are suspended during high-wave or strong-wind warnings',
      },
      'jungmun-saekdal': {
        name: 'Jungmun Saekdal Beach',
        description: 'The main beach of Jungmun Resort, popular for surfing',
      },
      cheonjiyeon: {
        name: 'Cheonjiyeon Waterfall',
        description: 'Walking path to a 22m waterfall in a warm-temperate forest gorge',
        tip: 'Sheltered in a valley, so the wind is usually calm',
      },
      jusangjeolli: {
        name: 'Jusangjeolli Cliff',
        description: 'Coastal cliff lined with hexagonal basalt columns',
      },
      yongmeori: {
        name: 'Yongmeori Coast',
        description: 'Layered sandstone coastline below Sanbangsan',
        tip: 'Closed at high tide and in high waves (check on the day)',
      },
      'camellia-hill': {
        name: 'Camellia Hill',
        description: 'Garden with camellias from around the world',
        seasonal: 'It’s camellia season now 🌺',
      },
      'pyoseon-beach': {
        name: 'Pyoseon Beach',
        description: 'Beach where a wide, round stretch of white sand appears at low tide',
      },
      seongeup: {
        name: 'Seongeup Folk Village',
        description: 'Joseon-era walled town of Jeongui-hyeon with thatched houses and stone walls',
        tip: 'You can focus on the thatched-house interiors and exhibits',
      },
      hueree: {
        name: 'Hueree Natural Park',
        description: 'Seasonal flower gardens and a tangerine farm experience',
        seasonal: 'Camellia and tangerine-picking season 🍊',
      },
      keuneong: {
        name: 'Keuneong Coast',
        description: 'Cliffside coastal walk with a Korean-Peninsula-shaped forest tunnel',
      },
      'jeju-folk-village': {
        name: 'Jeju Folk Village',
        description: 'Open-air folk museum of traditional Jeju houses moved here',
        tip: 'Exhibition halls and thatched-house interiors make it good even on rainy days',
      },
      eorimok: {
        name: 'Eorimok Trail',
        description: 'Northwest Hallasan route up to Witse Oreum (1,700m)',
        tip: 'The trail closes during heavy-snow or strong-wind warnings',
      },
      yeongsil: {
        name: 'Yeongsil Trail',
        description: 'The shortest Hallasan route, past Byeongpung Rock and the Obaek Nahan peaks',
        tip: 'Crampons and gaiters are a must in winter',
      },
      'gosi-1100': {
        name: '1100 Highland Wetland',
        description: 'Ramsar wetland boardwalk next to the 1100 Road rest area',
        tip: 'Famous for winter rime frost · you’ll need chains when the road is icy',
      },
      ecoland: {
        name: 'Ecoland',
        description: 'Train theme park running through the Gotjawal forest',
        tip: 'The covered train cars make it a good pick on rainy days',
      },
      seongpanak: {
        name: 'Seongpanak Trail',
        description: 'Gentle eastern route to the Baengnokdam summit',
        tip: 'Summit (Baengnokdam) hikes require a reservation',
      },
    },
    cctvs: {
      tapdong: 'Tapdong',
      'gujwa-office': 'Gujwa-eup Office (Sehwa)',
      sinchang: 'Sinchang-ri Port',
      ongpo: 'Ongpo Port',
      namwon: 'Namwon Fishing Village',
      'beophwan-port': 'Beophwan Port',
      'beophwan-fishery': 'Beophwan Fishing Village',
      'seogwi-port': 'Seogwipo Port',
      'jungmun-beach': 'Jungmun Beach',
      onpyeong: 'Onpyeong Fishing Village',
      sanbangsan: 'Sanbangsan',
      'pyeonghwa-bridge': 'Pyeonghwa Bridge',
      'bijarim-ro': 'Bijarim-ro',
      'pyeonghwa-ro': 'Pyeonghwa-ro Entrance',
      yeongsil: 'Yeongsil',
      samdasoo: 'Samdasoo Factory (Gyorae)',
      isidore: 'Geumak Isidore Ranch',
      moseulpo: 'Moseulpo Reserve Training Ground Entrance',
      topyeong: 'Topyeong Citrus Distribution Center',
    },
    udo: 'Udo',
  },
};
