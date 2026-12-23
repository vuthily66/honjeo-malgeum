import type { Messages } from './ko';

/*
 * 日本語辞書 — ko.ts と同じ形（Messages）です。
 *  - `{name}` などの波かっこのプレースホルダーは画面上で強調表示に置き換わるため、名前を変えずに残しています。
 *  - 韓国語で助詞選択のためだけに使う引数は、先頭に _ を付けて残しています。
 */

export const ja: Messages = {
  meta: {
    title: 'ホンジョマルグム · 済州リアルタイム天気＆観光割引ガイド',
    description: '雨の済州で、いちばん近い晴れの場所をお探しします',
  },

  common: {
    appName: 'ホンジョマルグム',
    tagline: '済州リアルタイム天気＆観光割引ガイド',
    skipToContent: '本文へスキップ',
    language: '言語',
    close: '閉じる',
    openNewWindow: '新しいウィンドウで開く',
    retry: '再試行',
    refresh: '更新',
    current: '現在',
    minutes: (n: number) => `${n}分`,
    aboutMinutes: (n: number) => `約${n}分`,
    byCar: (n: number) => `車で約${n}分`,
    arriveAt: (time: string) => `${time}到着`,
    places: (n: number) => `${n}か所`,
    observedAt: (time: string) => `${time}観測`,
  },

  /** 日曜日から */
  weekdays: ['日', '月', '火', '水', '木', '金', '土'],

  weather: {
    sky: { clear: '晴れ', partlyCloudy: '曇りがち', overcast: '曇り' },
    precip: {
      none: 'なし',
      rain: '雨',
      rainSnow: '雨・雪',
      snow: '雪',
      shower: 'にわか雨',
      drizzle: '小雨',
      drizzleSnow: '小雨・小雪',
      snowFlurry: '小雪',
    },
    strongWind: '強風',
    withStrongWind: (base: string) => `${base}・強風`,
    noPrecip: '降水なし',
    precipAmount: (label: string, mm: number) => `${label} ${mm}mm`,
    tone: { sunny: '晴れ', cloudy: '曇り', rainy: '雨・強風' },
    /** 北から時計回りの16方位 */
    windDirs: ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'],
    windFrom: (dir: string) => `${dir}の風`,
    windSpeed: (value: number) => `風速 ${value}m/s`,
    wind: (value: number) => `風 ${value}m/s`,
    humidity: (value: number) => `湿度 ${value}%`,
  },

  category: { 해변: 'ビーチ', 오름: 'オルム(寄生火山)', 숲길: '森の道', '실내/전시': '屋内・展示', all: 'すべて' },

  suitability: {
    good: '今が行きどき',
    caution: '風に注意(雨具推奨)',
    avoid: '雨・強風で避難推奨',
    dark: '日の出後の訪問がおすすめ',
    /** 비 때문에 ‘주의’일 때 caution 대신 */
    wet: '雨・雪に注意(傘を用意)',
  },

  assess: {
    indoorDanger: (p: { wind: number }) => `大雨・強風（${p.wind}m/s）で移動そのものが危険です`,
    indoorRain: () => '屋内の見学はOK。駐車場から歩くときは傘をお持ちください',
    indoorWindy: (p: { wind: number }) => `風が強いです（${p.wind}m/s）。屋内を中心に見て回りましょう`,
    indoorGood: () => '屋内の施設なので天気の心配はあまりありません',
    forestLightRain: (p: { rain: number }) =>
      `弱い雨${p.rain > 0 ? `（${p.rain}mm/h）` : ''}。森が雨風を防いでくれるので雨具があれば十分です`,
    snowing: () => '雪が降っています。道が滑りやすく、視界も悪いです',
    raining: (p: { rain: number }) => `雨が降っています${p.rain > 0 ? `（${p.rain}mm/h）` : ''}`,
    coastStorm: (p: { wind: number }) => `海岸で強風 ${p.wind}m/s。波としぶきが激しいです`,
    ridgeStorm: (p: { wind: number }) => `強風 ${p.wind}m/s。稜線や山頂付近は危険です`,
    forestStorm: (p: { wind: number }) => `強風 ${p.wind}m/s。枝の落下にご注意ください`,
    windy: (p: { wind: number }) => `風 ${p.wind}m/s。ウインドブレーカーと雨具をお持ちください`,
    highPop: (p: { pop: number }) => `降水確率 ${p.pop}%。雨具を持って行きましょう`,
    clearCalm: () => '晴れて風も穏やかです。今がチャンスです',
    cloudyOk: () => '雲はありますが、雨や風の心配はありません',
    afterDark: () => '日が暮れたため、閉まっているか暗い可能性があります',
  },

  header: {
    trustLiveTitle: '気象庁の超短期実況の数値と、海岸・道路のCCTV映像で天気をクロスチェックしています',
    trustShort: '気象庁の実況 + 海岸・道路CCTVで検証',
    trustLong: '気象庁の超短期実況APIと連携 + 済州の主要な海岸・道路のリアルタイムCCTVで検証済み',
    nowTime: '現在時刻',
    autoRefresh: (time: string) => `${time}観測 · 10分ごとに自動更新`,
    connecting: 'リアルタイムデータに接続中…',
    liveOn: 'リアルタイム連携中',
    apiFallback: '天気未接続',
  },

  hero: {
    whereAreYou: '今どこにいますか？',
    locate: '📍 現在地を自動設定',
    regionOption: (p: { name: string; direction: string; cond: string; temp: number }) =>
      `${p.name}（${p.direction}） · ${p.cond} ${p.temp}°C`,
    /** プレースホルダー: {name} {cond} {temp} {wind} {emoji} */
    currentPart: (_name: string) => '現在の{name}は{cond}（{temp}、{wind}）{emoji}',
    /** プレースホルダー: {current} {shelter} */
    stay: '{current} — 今いる場所こそが{shelter}です！',
    shelterWord: '晴れ避難所',
    /** プレースホルダー: {current} {arrow} {minutes} {dest} {cond} {temp} {emoji} */
    escape: (p: { destName: string; destCond: string; urgent: boolean }) =>
      `{current}{arrow}車で約{minutes}の{dest}は{cond}（{temp}）{emoji}。${
        p.urgent ? '今すぐ出発しましょう！' : '日差しを求めて出かけましょう！'
      }`,
    dry: (_p: { destName: string; destCond: string }) =>
      '{current}{arrow}晴れている場所はありませんが、車で約{minutes}の{dest}は雨が降っておらず{cond}（{temp}）{emoji}です。雨を避けて移動してみましょう！',
    allRainy: '今は島全体で雨・強風が続いています 🌧️ 屋内の観光地を中心に予定を立ててみましょう。',
    noneHere: '{current} — 今は晴れている地域はありませんが、ここは雨の心配がありません。近くの観光地から巡ってみましょう。',
    /** プレースホルダー: {name} {desc} {time} */
    subline: '{name} · {desc} · 今出発すれば{time}到着予定',
    goodNow: '今行くのにおすすめの場所：{names}',
    night: '日が暮れました。夜間は海岸やオルムへの移動を控え、明日の計画の参考にしてください',
    showSpots: 'おすすめ地域の観光地を見る',
    checkCctv: 'リアルタイムCCTVで空を確認',
    routeTitle: '晴れへの避難ルート',
    here: '現在地',
    shelter: 'おすすめ避難先',
    islandNow: '島全体の今',
    overviewTitle: '地域別の今の天気',
    altStay: '近くのほかの晴れスポット',
    altDry: 'ほかの候補',
    altEscape: 'ほかの晴れスポット',
  },

  dashboard: {
    toastLocatedPlan: (p: { here: string; dest: string; minutes: number }) =>
      `📍 現在地：${p.here} → いちばん近い晴れの場所：${p.dest}（車で約${p.minutes}分）`,
    toastLocatedSunny: (here: string) => `📍 現在地：${here} · ここはもう晴れています ☀️`,
    locating: '現在地を確認中…',
    regionsTitle: '地域別リアルタイム天気',
    regionsHint: 'カードを押すと、下の観光地の天気が切り替わります',
    travelFrom: (name: string) => `移動時間は${name}出発の目安です`,
    toastLocated: (name: string) => `現在地を${name}に設定しました`,
    gpsProblem: {
      outside: '現在、済州島の外にいるため、地図に現在地を表示していません',
      denied: '位置情報の許可がオフのため、現在地がわかりません',
      unsupported: 'このブラウザは位置情報に対応していません',
      failed: '現在地を取得できませんでした。窓際や屋外でもう一度お試しください',
      rough: '位置の誤差が大きすぎるため、表示していません',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `${p.name}を選択 — ${p.cond} ${p.temp}度`,
    cctvAria: (name: string) => `${name}のリアルタイムCCTVを確認`,
    cctvTitle: 'リアルタイムCCTVで空を確認',
    windSr: '風速',
    precipSr: '降水',
    currentBadge: '出発エリア',
    recommendedBadge: '☀️ おすすめ避難先',
  },

  festival: {
    title: (region: string) => `${region}のイベント・祭り`,
    legend: 'イベント・祭り',
    pin: (name: string) => `イベント：${name}`,
    ongoing: '開催中',
    endsToday: '本日まで',
    startsIn: (days: number) => (days === 1 ? '明日から' : `${days}日後`),
    noneHere: (days: number) => `このエリアでは${days}日以内のイベントはありません`,
    noneAnywhere: (days: number) => `済州では今後${days}日以内のイベントはありません`,
    elsewhere: 'ほかのエリア',
    source: '出典：韓国観光公社 TourAPI ・ 日程は変わることがあるので、お出かけ前にご確認ください',
    koreanNames: 'イベント名は韓国語で表示されます。',
  },
  map: {
    title: 'ひと目でわかる済州天気マップ',
    hint: '地域やピンを押すと、下に観光地ごとの天気が表示されます',
    aria: '済州6地域の天気マップ',
    showDetail: '観光地の天気を見る',
    selected: '選択中の地域',
    legendRoute: 'おすすめ移動ルート',
    legendCctv: 'CCTV確認可',
    pinLabel: (p: { name: string; cond: string; temp: number; wind: number; precip: string }) =>
      `${p.name}：${p.cond}、気温 ${p.temp}度、風速 ${p.wind}m/s、${p.precip}`,
    pinCurrent: '出発エリア',
    pinRecommended: '☀️ おすすめ',
    me: '📍 現在地',
    recenter: '現在地を再取得',
    closer: '地図を拡大',
    farther: '地図を縮小',
    zoomOut: '地図全体を表示',
    legendMe: '現在地',
    legendMyRoute: '晴れの場所への道',
    nearestTitle: '現在地から一番近い晴れの場所',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km}km · 車で約${p.minutes}分`,
    noSunny: 'いま島内に晴れている観光地はありません',
    idle: '位置情報をオンにすると、赤い点と一番近い晴れの場所への道を地図に表示します',
    retry: 'もう一度確認',
    /** 위치 권한 켜는 방법 (기기별) */
    permissionSteps: {
      ios: 'iPhoneの「設定」→「プライバシーとセキュリティ」で「位置情報サービス」をオンにし、お使いのブラウザ（SafariのWebサイト、Chromeなど）で「このアプリの使用中」と「正確な位置情報」をオンにしてください。',
      android: 'アドレス左のアイコン → 権限 → 位置情報を許可してください。スマートフォンの設定の位置情報と、ブラウザアプリの「正確な位置情報を使用」もオンにしてください。',
      other: 'アドレス左のアイコンから位置情報を許可し、パソコンの設定でも位置情報サービスをオンにしてください。パソコンには通常GPSがないため、スマートフォンのほうが正確です。',
    },
    roughHint: (km: number) => `おおよその位置です。実際と約${km}kmずれることがあります。スマートフォンで「正確な位置情報」をオンにすると、より正確になります。`,
    showMe: '📍 現在地を表示',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 一番近い晴れの場所：${p.spot}（${p.km}km・車で約${p.minutes}分）`,
    accuracy: (m: number) => `誤差 約${m}m`,
  },

  detail: {
    regionGroup: '地域を選択',
    eyebrow: '観光地ごとの詳しい天気',
    grid: (nx: number, ny: number) => `気象庁格子 nx ${nx} · ny ${ny}`,
    sourceKma: '気象庁リアルタイム',
    categoryGroup: 'カテゴリーで絞り込み',
    sortSuitability: 'おすすめ度順',
    loading: '観光地ごとの天気を読み込んでいます',
    empty: 'この地域には該当するカテゴリーの観光地がありません',
    showAll: 'すべて表示',
    footnote:
      'おすすめ度は地形ごとの基準で判定しています。ビーチ・オルムは風速6m/sから注意、9〜10m/sから避難推奨。森の道は木が風を防ぐので8m/sから注意。屋内の観光地は雨でも見学できます',
    bannerEscapeLabel: '☀️ ホンジョマルグムのおすすめ',
    bannerDryLabel: '🌤️ 雨のない避難先',
    /** プレースホルダー: {label} {from} {minutes} {time} */
    bannerRecommended: '{label} — {from}から車で約{minutes}、今出発すれば{time}に到着予定です。',
    /** プレースホルダー: {name} {cond} {minutes} {dest} */
    bannerCurrentRainy: (_p: { name: string; dest: string }) =>
      '今いる{name}は{cond}のため、屋外の観光地は避けたほうがよいでしょう。屋内の観光地を選ぶか、車で約{minutes}の{dest}へ移動してみましょう。',
    viewSpots: (name: string) => `${name}の観光地を見る`,
    bannerAllRainy: '島全体が雨・強風です。🟡 屋内の観光地を優先して巡りましょう。',
    /** プレースホルダー: {shelter} */
    bannerCurrentSunny: '今いる場所こそが{shelter}です ☀️ 近くの観光地から巡ってみましょう！',
    /** プレースホルダー: {name} {cond} */
    bannerCurrentCloudy: (_name: string) => '今いる{name}は{cond}。雨の心配はありません。',
    /** プレースホルダー: {name} {cond} {from} {minutes} */
    bannerOtherRainy: (_name: string) =>
      '{name}は今{cond}です（{from}から車で約{minutes}）。屋内や森の道を中心におすすめします。',
    /** プレースホルダー: {from} {minutes} {time} */
    bannerOther: '{from}から車で約{minutes}。今出発すれば{time}に到着予定です。',
  },

  spotCard: {
    inRegion: '現在地の地域',
    temp: '気温',
    feels: '体感',
    wind: '風速',
    pop: '降水確率',
    approximate: '観光地の格子データを取得できなかったため、地域の代表観測値を表示しています',
    cctv: '📹 リアルタイムCCTVを確認',
  },

  directions: {
    /** 네이버·Google 지도 메뉴 버튼 */
    button: 'ほかの地図',
    kakao: 'カカオマップ経路',
    fromMe: (km: string) => `現在地から約${km}km`,
    straightLine: '直線距離です',
    naver: 'NAVERマップで見る',
    google: 'Googleマップで見る',
  },

  cctv: {
    eyebrow: 'リアルタイムCCTVで空を検証',
    weatherFor: (name: string) => `天気の基準地点：${name}`,
    loadingIts: '周辺の道路CCTVを探しています…',
    camGroup: 'カメラを選択',
    readingsTitle: '気象庁の数値',
    readingsLive: '超短期実況',
    labels: {
      temp: '気温 T1H',
      feels: '体感温度',
      wind: '風速 WSD',
      rain: '1時間降水量 RN1',
      pty: '降水形態 PTY',
      reh: '湿度 REH',
      sky: '空の状態 SKY',
      pop: '降水確率 POP',
    },
    skyEstimated: '湿度・降水から推定',
    observed: (p: { time: string; nx: number; ny: number }) => `${p.time}観測 · 格子 nx ${p.nx}、ny ${p.ny}`,
    approximate: ' · 地域の代表観測値',
    crossTitle: 'クロスチェック',
    crossKma: '気象庁の数値：',
    crossCctv: 'CCTV映像：',
    crossCctvLive: '実際のCCTV映像で空・路面・波をご自身で確認してください',
    verdict: '判定：',
    hints: [
      '☀️ 空が明るく影がくっきり → 晴れ',
      '🌧️ 路面がテカテカして雨筋やワイパーが見える → 雨',
      '💨 旗・木の枝・波が大きく揺れている → 強風',
    ],
    liveTag: '実際の映像',
    liveDistance: (km: string) => `観光地から約${km}km`,
    liveNote: '監視用カメラのため、観光地の目の前の様子ではないことがあります。周辺の空や海・路面の状態を確認する目的でご覧ください。',
    itsError: (message: string) => `ITSの道路CCTVを読み込めませんでした（${message}）`,
    providerJeju: (kind: string) => `済州災難安全対策本部 · ${kind}`,
    providerIts: '国家交通情報センター 道路CCTV',
    kinds: { coast: '海岸災害危険地区', mountain: '山間部積雪監視' },
    guideTitle: '実際のCCTV映像の出典・ほかのCCTVを見る方法',
    guide1:
      '基本の映像は、済州特別自治道 災難安全対策本部が公開しているリアルタイムCCTV（海岸災害危険地区12か所・山間部積雪監視7か所）のうち、観光地に近いカメラです。認証キーなしですぐに再生できます。',
    /** プレースホルダー: {env} {key}（コード書体で表示） */
    guide2: '国家交通情報センター（ITS）のCCTV認証キーを{env}の{key}に設定すると、半径5km以内の道路CCTVも表示されます。',
    guide3: '済州市内や海岸道路の交通CCTVは、済州特別自治道 交通情報センターのウェブサイトでさらに見られます。',
    linkBangjae: '済州災難安全対策本部 CCTV',
    linkIts: '国家交通情報センター',
    linkJejuIts: '済州交通情報センター',
  },

  player: {
    noHls: 'このブラウザはHLSのライブストリーミングに対応していません',
    streamFailed: 'CCTVストリームを読み込めませんでした（配信停止または外部アクセス制限）',
    playerFailed: '動画プレーヤーを読み込めませんでした',
    mixedContent: 'このCCTVはhttpのアドレスのため、セキュアな（https）ページ内では直接再生できません',
    imageFailed: 'CCTV画像を読み込めませんでした',
    videoFailed: 'CCTV映像を読み込めませんでした',
    connecting: 'カメラに接続しています。10秒以上かかることがあります',
    imageAlt: (name: string) => `${name}のCCTV画面`,
  },

  status: {
    fallbackTitle: '最新の天気を読み込めなかったため、最後に受け取った天気を表示しています。',
    reason: (reason: string) => `理由：${reason}`,
    loadingTitle: '気象庁のリアルタイムデータを読み込んでいます…',
    loadingHint: '少々お待ちください',
    unavailableTitle: '現在、天気を読み込めませんでした',
    unavailableHint: '気象庁の実際の天気のみ表示します。しばらくしてからもう一度お試しください。',
  },

  apiErrors: {
    NO_KEY: 'API認証キーが設定されていません',
    TIMEOUT: 'APIの応答がタイムアウトしました',
    NETWORK: 'ネットワークエラーのためAPIに接続できませんでした',
    NO_DATA: 'APIの応答に観測値がありません',
    BAD_RESPONSE: 'APIの応答を解析できません（認証キー・プロキシ設定を確認してください）',
    AUTH: '認証キーが未登録か誤っています（利用申請が承認されているか確認してください）',
    HTTP: (status: string) => `APIサーバーがHTTP ${status}を返しました`,
    UNKNOWN: '不明なエラーが発生しました',
  },

  footer: {
    about:
      '漢拏山を境に天気が大きく分かれる済州の局地的な天気を利用して、雨の場所からいちばん近い晴れの場所へご案内します。',
    sourcesTitle: 'データの出典',
    sourceKma: '韓国気象庁 短期予報照会サービス — 超短期実況・超短期予報・短期予報',
    sourceJejuCctv: '済州特別自治道 災難安全対策本部 リアルタイムCCTV',
    sourceIts: '国家交通情報センター（ITS）CCTV オープンAPI',
    connected: '（接続済み）',
    notSet: '（キー未設定）',
    privacy: 'プライバシーポリシー（英語）',
    terms: '利用規約（英語）',
    usageTitle: 'ご利用にあたって',
    usage: [
      '移動時間は、各地域の代表地点間の平均的な車での所要時間です。',
      '山間部や海岸の天気は急変することがあるので、出発前にCCTVでもう一度確認してください。',
    ],
  },

  spotInfo: {
    hours: '営業',
    duration: 'おすすめ滞在',
    minutes: (m: number) => (m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}` : `${m}分`),
    parkingLabel: '駐車場',
    parking: { free: '無料駐車場', paid: '有料駐車場', none: '駐車困難' },
    freeEntry: '入場無料',
    off: (percent: number) => `${percent}% OFF`,
    appPrice: 'アプリ限定価格',
    regularPrice: '通常価格',
    won: (amount: string) => `₩${amount}`,
    perAdult: '大人',
    detail: '詳細情報',
    book: '割引チケット予約',
    bookFree: '無料 — 予約不要',
    weatherCoupon: (percent: number) => `天気クーポン +${percent}%`,
    sampleNote: '営業時間・料金はデモ用の参考値です。お出かけ前に公式情報をご確認ください。',
    amenities: {
      parkingFree: '#駐車無料',
      parkingPaid: '#有料駐車',
      stroller: '#ベビーカーOK',
      indoor: '#屋内快適',
      wheelchair: '#車いすOK',
      restroom: '#トイレ',
      cafe: '#カフェ',
      nightLights: '#ライトアップ',
    },
  },

  booking: {
    tabs: { info: '詳細情報', ticket: '割引チケット' },
    intro: '観光地紹介',
    facts: 'ひと目で',
    price: '入場料',
    weatherPoint: '今の天気のおすすめポイント',
    points: {
      rainIndoor: '雨でも屋根の下なので快適に見て回れます',
      rainOutdoor: '今は雨です — 傘を持つか、近くの屋内スポットと組み合わせましょう',
      windStrong: (wind: number) => `風が強いです（${wind}m/s）— 海岸や高地では安全に注意`,
      calmOutdoor: (wind: number) => `今は風が穏やか（${wind}m/s）— 屋外散策に最適です`,
      cold: (feels: number) => `体感${feels}°で肌寒いです — 上着をお忘れなく`,
      clearStars: '空が晴れて星空観察にぴったりの夜です',
      mild: '今の天気は穏やかです — 気軽にお出かけください',
    },
    amenities: '設備',
    cctv: 'ライブCCTVを見る',
    date: '訪問日',
    today: '今日',
    todayBadge: '今日すぐ使えます',
    people: '人数',
    types: { adult: '大人', youth: '青少年', child: '子ども' },
    typeAges: { adult: '19歳以上', youth: '13〜18歳', child: '4〜12歳' },
    less: (label: string) => `${label}を1人減らす`,
    more: (label: string) => `${label}を1人増やす`,
    coupons: '天気連動割引クーポン',
    couponAuto: '自動適用',
    couponAvailable: '利用可能',
    couponOff: '条件外',
    couponNone: 'クーポンを使わない',
    coupon: {
      escape: { title: '☀️ ホンジョマルグム脱出特価', when: '雨の地域から晴れの地域の観光地を予約するとき' },
      rainIndoor: { title: '☔ 雨の日の屋内ヒーリング特価', when: '雨のときに屋内観光地を予約するとき' },
      nightEarly: { title: '🌙 夜間営業アーリーバード特価', when: '夜旅モードの観光地を予約するとき' },
      points: { title: '☀️ マルグムポイントクーポン', when: 'コミュニティでためたポイントで交換したクーポンがあるとき' },
    },
    regular: '通常価格の合計',
    appDiscount: (percent: number) => `アプリ限定割引（-${percent}%）`,
    couponDiscount: (percent: number) => `天気クーポン（-${percent}%）`,
    total: 'お支払い金額',
    saved: (amount: string) => `${amount}お得です`,
    demoNote: 'デモ決済です — 実際の請求はなく、発行されたチケットで実際に入場することはできません。',
    pay: '簡単決済でモバイルチケットを受け取る',
    paying: '決済処理中…',
    needPeople: '1人以上選んでください',
    freeEntry: '入場無料なので、チケットなしでそのまま行けます。',
    issued: 'モバイルチケットを発行しました！',
    issuedHint: 'マイチケットに保存しました。入口でQRを見せてください。',
    goWallet: 'マイチケットを見る',
  },

  tickets: {
    title: 'マイチケット',
    subtitle: '予約したチケット · 入口でQRを見せてください',
    empty: 'まだ予約したチケットはありません。観光地カードの「割引チケット予約」から始めましょう。',
    browse: '観光地を見る',
    count: (n: number) => `${n}枚`,
    totalSaved: 'これまでの割引額',
    active: '利用可能',
    used: '使用済み',
    ticketNo: 'チケット番号',
    visitDate: '訪問日',
    people: '人数',
    paid: '支払額',
    saved: '割引',
    coupon: '適用クーポン',
    markUsed: '使用済みにする',
    confirmUsed: 'もう一度押すと使用済み',
    usedAt: (time: string) => `${time} 使用`,
    remove: 'チケット一覧から削除',
    demo: 'DEMO · 実際の入場不可',
    qrLabel: (name: string) => `${name}の入場用QRコード（デモ）`,
  },

  /** 💬 コミュニティ天気レポート · ☀️ マルグムポイント (DEMO) */
  /** 커뮤니티 제보 공유 · 카카오 로그인 */
  share: {
    subtitle: '旅行者が今見ている空をみんなで共有',
    gateLead: '済州で今晴れている場所を探しましょう。ログインすると、旅行者と投稿を共有できます。',
    gateSkip: 'ログインせずに見る',
    gateChecking: 'ログインしています…',
    gateFailed: 'ログインできませんでした。もう一度お試しください。',
    note: 'ここでの投稿は、ニックネームとともに24時間ほかの旅行者にも表示されます。また、1時間は自分へのおすすめに反映されます。',
    account: '投稿共有アカウント',
    prompt: 'ログインすると、投稿をほかの旅行者と共有できます',
    kakao: 'カカオでログイン',
    consent: 'ログインできるのは14歳以上の方です。ログインすると、以下の規約と方針に同意したことになります。',
    terms: '利用規約',
    privacy: 'プライバシーポリシー',
    nickname: 'ニックネーム',
    nicknameHint: 'ほかの旅行者に表示される名前です。本名は避けることをおすすめします。',
    nicknameFirst: '先にニックネームを決めてください',
    save: '保存',
    cancel: 'キャンセル',
    changeNickname: 'ニックネームを変更',
    logout: 'ログアウト',
    leave: '退会',
    leaveWarning: '退会すると、アカウント・ニックネーム・共有した投稿がすべて削除され、元に戻せません。',
    leaveYes: '退会する',
    left: '退会しました。共有した投稿もすべて削除しました。',
    posted: '投稿ありがとう！ほかの旅行者にも表示されます。',
    onlyHere: 'この端末のみ',
    flag: '通報',
    flagged: '通報しました。この投稿は表示されなくなります。',
    dailyLimit: '今日共有できる件数に達しました。明日またお試しください。',
    failed: '処理できませんでした。しばらくしてからもう一度お試しください。',
    loadFailed: 'ほかの旅行者の投稿を読み込めませんでした',
    signedIn: (name: string) => `${name} さんとしてログイン中`,
  },

  community: {
    title: '済州お天気レポート',
    subtitle: '旅行者がいま見ている空 · 投稿するとマルグムポイントがたまります',
    demo: 'DEMO · 投稿とポイントはこの端末にだけ保存されます。他の旅行者の投稿は現在の天気から作った例です。',
    points: 'マイ マルグムポイント',
    pointsValue: (n: number) => `${n}P`,
    redeem: (cost: number, off: number) => `${cost}Pで${off}%割引クーポンに交換`,
    redeemNeed: (left: number) => `あと${left}Pで割引クーポンに交換できます`,
    vouchers: (n: number) => `割引クーポン${n}枚 · チケット予約時に選べます`,
    redeemed: 'マルグムポイントクーポンを受け取りました！割引チケットの予約で使えます 🎟️',
    subtitleLocal: 'いま見ている空を記録すると、1時間おすすめにすぐ反映します',
    localNote: '投稿はこの端末にだけ保存されます。ほかの旅行者と共有する機能は準備中です。',
    liveHintLocal: '直近1時間の自分の投稿 · タップでその地域だけ表示',
    postedLocal: 'ありがとうございます！1時間おすすめに反映します。',
    formTitle: 'いまの空を投稿',
    region: 'エリア',
    kindLegend: 'いまの天気',
    kinds: { sunny: '晴れ', cloudy: 'くもり', rain: '雨', wind: '強風' },
    noteLabel: 'ひとことメモ（任意）',
    notePlaceholder: '例：海岸道路はカンカン照りです',
    submit: (points: number) => `投稿して +${points}P`,
    submitNoPoints: '投稿する',
    posted: (points: number) => `投稿ありがとう！ +${points}P たまりました ☀️`,
    postedNoPoints: '投稿ありがとう！今日の投稿ポイントは上限に達しました。',
    cooldown: (minutes: number) => `同じエリアは${minutes}分後にまた投稿できます`,
    helpedToast: (points: number) => `参考になった！ +${points}P`,
    liveTitle: 'エリア別リアルタイム投稿',
    liveHint: '直近1時間の旅行者の投稿 · タップでそのエリアだけ表示',
    liveCount: (n: number) => `投稿${n}件`,
    liveNone: '投稿なし',
    official: (condition: string) => `観測：${condition}`,
    feedTitle: '最新の投稿',
    all: 'すべて',
    empty: 'このエリアにはまだ投稿がありません。最初の投稿をどうぞ！',
    justNow: 'たった今',
    mine: '自分',
    sample: '例',
    helpful: '参考になった',
    helpfulAria: (n: number, pressed: boolean) => `参考になった ${n}人${pressed ? ' · 押しました' : ''}`,
    remove: '自分の投稿を削除',
    you: '自分',
    nicknames: ['みかん旅人', 'オルレ歩き', 'オルム好き', 'ハルラボン', '海辺さんぽ', '石垣の道', 'みかんラテ'],
    sampleNotes: {
      sunny: ['日差しが強くて海の色が最高です', '雲が晴れて青空が出ました', 'サングラス必須！散歩にぴったり'],
      cloudy: ['雲は多いけど雨は降っていません', 'くもりだけど歩くには大丈夫', '空がグレーで写真は少し残念'],
      rain: ['雨が強くなってきました、傘を忘れずに', '雨なのでカフェに避難しました ☕', '道路がぬれているので運転注意'],
      wind: ['風がすごく強い、帽子が飛びそう', '海岸は波が高いです', '傘がさせないほどの風です'],
    },
    rulesTitle: 'マルグムポイントのため方',
    rules: {
      report: (points: number, cap: number) => `天気の投稿 +${points}P（1日${cap}回まで）`,
      helpful: (points: number, cap: number) => `他の投稿に「参考になった」 +${points}P（1日${cap}Pまで）`,
      redeem: (cost: number, off: number) => `${cost}Pをチケット${off}%割引クーポンに交換`,
    },
  },

  /** 天気の正確さ：例の天気の警告 · いまの空をすぐ投稿 */
  accuracy: {
    ask: (region: string) => `いまの${region}の空はアプリと違いますか？`,
    askHint: 'タップして教えてください。1時間おすすめにすぐ反映します',
    appShows: (condition: string) => `アプリ：${condition}`,
    applied: (points: number) => (points > 0 ? `反映しました！おすすめを計算し直しました（+${points}P）` : '反映しました！おすすめを計算し直しました'),
    usingReport: (kind: string, ago: string) => `自分の投稿を反映中 · ${kind} · ${ago}（1時間）`,
    usingGps: '現在地（5km格子）の気象庁実況で補正しました',
  },

  nav: {
    aria: 'メイン画面',
    home: 'ホーム',
    map: '済州マップ',
    cctv: 'ライブCCTV',
    tickets: 'マイチケット',
    community: 'コミュニティ',
    ai: 'AIガイド',
  },

  /** 홈 화면 (TravelSafe 느낌의 인사·검색·사진 카드) */
  home: {
    greeting: 'こんにちは、旅人さん 👋',
    headline1: '晴れの済州を',
    headline2: '探しに行こう !',
    headlineNight1: '今夜の済州、',
    headlineNight2: 'どこへ行く ?',
    searchPlaceholder: 'スポットや天気を聞いてみよう',
    searchLabel: 'アシスタントに聞く',
    askButton: '聞く',
    whereTitle: 'どこへ行きますか？',
    spotsTitle: '今行きたいスポット',
    spotsHint: '晴れて風が弱い場所から',
    spotsHintNight: '日が暮れました。夜も行ける場所から',
    seeAll: 'すべて見る',
    categoryTitle: 'カテゴリーを選ぶ',
    allCategories: 'すべて',
    destTitle: '今日のホンジョマルグムおすすめ',
    openMap: '地図で見る',
    photoCredits: '写真の出典',
    creditsIntro: 'アプリの写真はウィキメディア・コモンズの自由ライセンス画像を縮小したものです。写真を押すと原本とライセンスを確認できます。',
  },

  /** 🌙 밤 여행 모드 (야간 관광지) */
  night: {
    toggleAria: '旅の時間帯',
    day: '昼の旅',
    night: '夜の旅',
    suggest: '夕方になりました 🌙 夜の旅モードで夜市や夜景スポットを見ますか？',
    suggestOn: '夜の旅をオン',
    suggestLater: '今はいい',
    title: '今夜の済州 夜の観光',
    subtitle: (time: string) => `${time}時点 · 営業状況と夜の天気でおすすめ順`,
    filterAll: 'すべて',
    categories: {
      market: '夜市',
      nightView: '夜景スポット',
      lightPark: '光のテーマパーク',
      stars: '星空観測',
    },
    status: {
      open: '営業中',
      closingSoon: (p: { time: string; minutes: number }) => `入場締切間近 · ${p.time}まで（あと${p.minutes}分）`,
      beforeOpen: (time: string) => `営業前 · ${time}オープン`,
      closed: '本日の営業終了',
      always: '常時開放',
    },
    lighting: (close: string) => `ライトアップ〜${close}`,
    lastEntry: (time: string) => `最終入場 ${time}`,
    alwaysOpen: '屋外 · 時間制限なし',
    tags: {
      rainPick: '☔ 雨の夜におすすめ',
      rainIndoor: '☔ 雨なら屋内へ',
      starGood: '✨ 星がよく見える夜',
      starPoor: '☁️ 雲が多く星は見えにくい',
      windWarn: '💨 強風注意',
      freezeWarn: '🧊 氷点下 — 山道の凍結に注意',
    },
    nightTemp: '夜の気温',
    feelsLike: (temp: number) => `体感 ${temp}°`,
    wind: '風',
    cloud: '空',
    hoursNote: '営業時間は季節・曜日・イベントで変わることがあります。出かける前に公式案内を確認してください。',
    hallasanNote: '漢拏山の登山道は夜間入山規制のため、山間部は車で行ける星空スポットのみ紹介します。',
    regionTitle: (region: string) => `🌙 ${region}の夜スポット`,
    regionHint: '地図で地域をタップするとその地域の夜スポットに切り替わります',
    regionEmpty: 'この地域には夜スポットがありません',
    coords: 'GPS座標',
    empty: 'このカテゴリーには今表示できる場所がありません',
    mapLegend: '夜の観光スポットの灯り',
  },

  /** PC에서 여는 폰 목업 화면 (PhoneShell) */
  shell: {
    intro: 'スマホ向けに作ったアプリなので、パソコンではスマホ画面の中に表示します。実機と同じように操作できます。',
    screens: '画面を切り替え',
    device: '端末',
    pcView: 'PC版で表示',
    phoneView: 'スマホ画面で表示',
    phoneHint: 'スマホで同じアドレスを開くと全画面で使え、アプリのようにホーム画面に追加することもできます。',
    frameTitle: (device: string) => `${device} の画面のアプリ`,
  },

  cctvTab: {
    title: 'ライブCCTV',
    hint: '海岸・山間部のカメラをタップして、いまの空と海をすぐに確認',
    coast: '海岸カメラ',
    mountain: '山間部・道路カメラ',
    open: (name: string) => `${name}のCCTVを開く`,
  },

  install: {
    title: 'アプリとしてインストール',
    body: 'ホーム画面に追加すると、アドレスバーなしでアプリのように開けます。',
    installButton: 'インストール',
    /** 자리표시자: {share} (공유 아이콘) */
    iosSteps: 'Safariの {share} 共有ボタン →「ホーム画面に追加」をタップ。',
    /** 자리표시자: {menu} (메뉴 아이콘) */
    androidSteps: 'ブラウザのメニュー {menu} →「ホーム画面に追加」または「アプリをインストール」をタップ。',
  },

  chat: {
    open: 'AI天気アシスタントを開く',
    title: 'AI天気アシスタント',
    subtitle: '文字や音声で質問してください',
    placeholder: '例：今いちばん晴れているのはどこ？',
    send: '送信',
    micStart: '音声で質問する',
    micStop: '聞き取りを停止',
    listening: '聞いています… どうぞお話しください',
    voiceOn: '回答の読み上げ：オン',
    voiceOff: '回答の読み上げ：オフ',
    stopSpeaking: '読み上げを停止',
    noMic: 'このブラウザは音声認識に対応していません（Chrome・Edge・Safari推奨）',
    micDenied: 'マイクの許可がオフになっています。ブラウザのアドレスバーにある権限設定を確認してください',
    micError: '音声を聞き取れませんでした。もう一度お話しください',
    noVoice: 'この端末には該当言語の音声がないため、標準の音声で読み上げます',
    you: 'あなた',
    bot: 'アシスタント',
    quick: {
      night: '今夜、雨にぬれずに遊べるところは？',
      sunny: '今いちばん晴れているのはどこ？',
      coastWind: '海辺の風はどれくらい強い？',
      cctv: 'おすすめ地域のCCTVを見せて',
    },
    greeting:
      '「ホンジョオプソイェ！」は済州の方言で「ようこそ」！ホンジョマルグムが、今済州のどこが晴れているかすぐにお知らせします ☀️ 地域の天気・風、CCTV、今夜の行き先も文字や音声で聞いてください。',
    answers: {
      sunniest: (p: { name: string; cond: string; temp: number; wind: number; minutes: number | null; from: string }) =>
        `今いちばん晴れているのは${p.name}です ☀️ ${p.cond}、${p.temp}°C、風 ${p.wind}m/s。${
          p.minutes ? `${p.from}から車で約${p.minutes}分です。` : ''
        }`,
      stayHere: (p: { name: string; cond: string; temp: number }) =>
        `今いる${p.name}はすでに${p.cond}（${p.temp}°C）です ☀️ 近くの観光地から巡ってみましょう！`,
      noSunny: (p: { name: string; cond: string; temp: number }) =>
        `今は晴れている場所がありません。比較的天気がよいのは${p.name}（${p.cond}、${p.temp}°C）です。`,
      allRainy: '今は島全体で雨か強風です 🌧️ 屋内の観光地をおすすめします。',
      regionWeather: (p: { name: string; cond: string; temp: number; feels: number; wind: number; precip: string }) =>
        `${p.name}：${p.cond}、${p.temp}°C（体感 ${p.feels}°C）、風 ${p.wind}m/s、${p.precip}。`,
      regionGood: 'お出かけにぴったりの天気です 👍',
      regionCaution: '風があるので、ウインドブレーカーをお持ちください。',
      regionCautionWet: '雨が降っているか降りそうなので、傘をお持ちください。',
      regionAvoid: '屋外の観光は避けて、屋内を中心に回りましょう。',
      regionCold: '寒いので暖かい服装でお出かけください。山間部の道路や登山道は凍結していることがあります 🧊',
      hikeNote: 'このアプリでは登山道の規制状況は分かりません。出発前に漢拏山国立公園などの公式案内を必ずご確認ください。',
      ferryNote: 'このアプリでは船の運航状況は分かりません。出発前に乗り場や運航会社にご確認ください。',
      indoorPicks: (list: string) => `屋内スペースのある観光地です：${list}。屋外エリアがある所もあるので、服装にご注意ください。`,
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `ビーチでいちばん風が強いのは${p.spot}で、${p.wind}m/sです（${p.verdict}）。`,
      coastCalm: (p: { spot: string; wind: number }) => `いちばん穏やかなビーチは${p.spot}（${p.wind}m/s）です。`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.name}のビーチ、${p.spot}は風 ${p.wind}m/sです（${p.verdict}）。`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${p.name}では今、${p.dir} ${p.wind}m/sが吹いています。`,
      rainWhere: (names: string) => `今、雨や雪が降っている場所：${names}。`,
      noRain: '今、島内で雨が降っている場所はありません 🙌',
      /** 내일·모레 예보 답변 */
      forecast: {
        when: {
          tomorrow: { all: '明日', morning: '明日の午前', afternoon: '明日の午後', evening: '明日の夜' },
          dayAfter: { all: '明後日', morning: '明後日の午前', afternoon: '明後日の午後', evening: '明後日の夜' },
        },
        line: (p: { when: string; name: string; sky: string; min: number; max: number; pop: number; wind: number }) =>
          `${p.when}の${p.name}の予報：${p.sky}、${p.min}~${p.max}°C、降水確率は最大${p.pop}%、風は最大${p.wind}m/s。`,
        wet: (p: { kind: string; from: number; to: number }) =>
          `${p.from === p.to ? `${p.from}時ごろ` : `${p.from}時~${p.to}時の間`}に${p.kind}の予報があります ☔ 傘をお持ちください。`,
        maybe: '雨の可能性が高いので、傘をお持ちください ☔',
        dry: '雨の予報はありません 🙌',
        island: (when: string, list: string) => `${when}の済州の予報：${list}`,
        loading: '気象庁の予報を確認しています…',
        failed: '今は予報を読み込めませんでした。少し後でもう一度聞いてください。',
        later: '予報は明日と明後日の分だけお答えできます。「明日の午前、城山は雨？」のように聞いてください。',
      },
      nightPicks: (list: string) => `今夜のおすすめ 🌙 ${list}`,
      nightRainPicks: (list: string) => `雨の地域があるので、雨でも大丈夫な場所を選びました ☔ ${list}`,
      nightNone: '今営業中の夜の観光スポットはありません。明日の夕方にまた聞いてください 🌙',
      helpNight: '夜は「今夜、雨にぬれずに遊べるところは？」と聞いてみてください 🌙',
      cctvOpening: (name: string) => `${name}周辺のリアルタイムCCTVを開きます 📹`,
      showingRegion: (name: string) => `${name}の観光地ごとの天気を下に表示しました。`,
      help:
        'こんなふうに聞いてみてください：「今いちばん晴れているのは？」「城山の天気は？」「海辺の風は強い？」「中文のCCTVを見せて」「雨が降っている所はある？」',
    },
    actions: {
      openCctv: (name: string) => `📹 ${name}のCCTV`,
      showSpots: (name: string) => `${name}の観光地を見る`,
    },
  },

  places: {
    regions: {
      'jeju-city': { name: '済州市', direction: '北部', description: '空港・旧市街・東門市場' },
      'aewol-hallim': { name: '涯月・翰林', direction: '北西部', description: '涯月カフェ通り・挟才ビーチ' },
      'seongsan-gujwa': { name: '城山・旧左', direction: '東部', description: '城山日出峰・月汀里・牛島' },
      'seogwipo-jungmun': { name: '西帰浦・中文', direction: '南西部', description: '中文観光団地・天地淵・山房山' },
      'pyoseon-namwon': { name: '表善・南元', direction: '南東部', description: '表善ビーチ・城邑民俗村・クノン海岸' },
      hallasan: { name: '漢拏山・山間部', direction: '中央高地', description: '御里牧・霊室・1100高地' },
    },
    spots: {
      // ── 済州市 ──
      yongduam: {
        name: '龍頭岩',
        description: '龍が天に昇る姿に似た海岸の溶岩・空港から10分',
        tip: '波が高い日は岩への立ち入りが規制されることがあります',
      },
      'iho-teu': {
        name: '梨湖テウ海辺',
        description: '赤と白の木馬の灯台が立つ、空港近くのビーチ',
        tip: '夕日の名所ですが、海風が強く吹きがちです',
      },
      'dongmun-market': {
        name: '東門市場',
        description: '屋根付きアーケードの伝統市場・雨の日の避難先No.1',
        tip: '夜市は夕方から開かれます',
      },
      saryeoni: {
        name: '思連伊の森道（サリョニ森林道）',
        description: 'スギやコナラが生い茂る、標高400m台の中山間の森の道',
        tip: '森が雨風を防いでくれるので、小雨ならかえって趣があります',
      },
      'halla-arboretum': {
        name: '漢拏樹木園',
        description: '市街地近くの樹木園と光易オルムの散策路',
      },

      // ── 涯月・翰林 ──
      hyeopjae: {
        name: '挟才海水浴場',
        description: '飛揚島が見える、エメラルド色の遠浅の海',
        tip: '北西風が吹くと、浜辺の体感風が特に強くなります',
      },
      handam: {
        name: '漢潭海岸散策路',
        description: '涯月カフェ通りにつながる海岸の散策路',
        tip: '強風の日は波が散策路の上まで打ち寄せます',
      },
      'saebyeol-oreum': {
        name: 'セビョルオルム',
        description: 'ススキの稜線が美しい、西部を代表するオルム（標高519m）',
        tip: '山頂の稜線には風をよけられる場所がありません',
      },
      'geum-oreum': {
        name: 'クムオルム',
        description: '火口の湿地と、西部を見渡す広々とした眺め',
        tip: 'パラグライダーの名所になるほど風の強い日が多いです',
      },
      'hallim-park': {
        name: '翰林公園',
        description: 'ヤシ並木・溶岩洞窟・庭園が集まるテーマパーク',
        tip: '挟才窟・双龍窟の洞窟エリアでは雨をしのげます',
      },

      // ── 城山・旧左 ──
      'seongsan-ilchulbong': {
        name: '城山日出峰',
        description: 'ユネスコ世界自然遺産の凝灰丘（標高182m）',
        tip: '山頂への階段は海風がまともに吹きつけます',
      },
      seopjikoji: {
        name: '渉地岬（ソプチコジ）',
        description: '城山日出峰を望む海岸草原の散歩道',
      },
      woljeong: {
        name: '月汀里ビーチ',
        description: '透き通った海とカフェ通りがある北東部のビーチ',
      },
      bijarim: {
        name: '榧子林（ビジャリム）',
        description: '樹齢500〜800年のカヤの木およそ2,800本が茂る森',
        tip: '森の中は外よりずっと風が弱いです',
      },
      udo: {
        name: '牛島（ウド）',
        description: '城山港から渡し船で15分、牛が寝そべったような形の島',
        tip: '波浪注意報や強風のときは渡し船の運航が規制されます',
      },

      // ── 西帰浦・中文 ──
      'jungmun-saekdal': {
        name: '中文・穡達海辺（中文ビーチ）',
        description: 'サーフィンの名所として知られる、中文観光団地を代表するビーチ',
      },
      cheonjiyeon: {
        name: '天地淵の滝',
        description: '暖帯林の渓谷にある、高さ22mの滝への散策路',
        tip: '渓谷地形なので風は穏やかなほうです',
      },
      jusangjeolli: {
        name: '柱状節理帯',
        description: '六角形の玄武岩の柱が並ぶ海岸の断崖',
      },
      yongmeori: {
        name: '龍頭海岸（ヨンモリ海岸）',
        description: '山房山のふもと、幾重にも重なった砂岩層の海岸',
        tip: '満潮時や高波のときは見学が規制されます（当日の確認必須）',
      },
      'camellia-hill': {
        name: 'カメリアヒル',
        description: '世界各国のツバキが集まる庭園',
        seasonal: '今がツバキの花のシーズンです 🌺',
      },

      // ── 表善・南元 ──
      'pyoseon-beach': {
        name: '表善海水浴場',
        description: '引き潮のときに広い円形の白い砂浜が現れるビーチ',
      },
      seongeup: {
        name: '城邑民俗村',
        description: 'わらぶき屋根と石垣が残る、朝鮮時代の旌義県の邑城の村',
        tip: 'わらぶき家屋の内部や展示スペースを中心に見学できます',
      },
      hueree: {
        name: 'ヒュエリ自然生活公園',
        description: '季節の花の庭園とミカン体験農園',
        seasonal: 'ツバキの花とミカン狩り体験のシーズンです 🍊',
      },
      keuneong: {
        name: 'クノン海岸',
        description: '朝鮮半島の形に見える森のトンネルと、海岸断崖の散策路',
      },
      'jeju-folk-village': {
        name: '済州民俗村',
        description: '昔の済州の家屋を移築した野外民俗博物館',
        tip: '展示館やわらぶき家屋の室内が中心なので、雨の日でも見学しやすいです',
      },

      // ── 漢拏山・山間部 ──
      eorimok: {
        name: '御里牧登山路',
        description: 'ウィッセオルム（1,700m）へ登る、漢拏山北西側のコース',
        tip: '大雪・強風の注意報や警報が出ると入山が規制されます',
      },
      yeongsil: {
        name: '霊室登山路',
        description: '屏風岩・五百羅漢を通る、漢拏山でいちばん短いコース',
        tip: '冬はアイゼンとスパッツが必須です',
      },
      'gosi-1100': {
        name: '1100高地湿地',
        description: '1100道路の休憩所の横にある、ラムサール条約湿地の木道',
        tip: '冬は樹氷の名所・道路が凍結するとチェーンが必要です',
      },
      ecoland: {
        name: 'エコランド',
        description: 'コッチャワルの森の中を走る汽車のテーマパーク',
        tip: '汽車の客車があるので、雨の日でも楽しめます',
      },
      seongpanak: {
        name: '城板岳登山路',
        description: '山頂の白鹿潭へ続く、なだらかな東側のコース',
        tip: '山頂（白鹿潭）への登山は事前予約制です',
      },
    },
    cctvs: {
      tapdong: '塔洞',
      'gujwa-office': '旧左邑事務所（細花）',
      sinchang: '新昌里浦口',
      ongpo: '瓮浦港',
      namwon: '南元漁協',
      'beophwan-port': '法還浦口',
      'beophwan-fishery': '法還漁協',
      'seogwi-port': '西帰浦港',
      'jungmun-beach': '中文海水浴場',
      onpyeong: '温坪漁協',
      sanbangsan: '山房山',
      'pyeonghwa-bridge': '平和橋',
      'bijarim-ro': '榧子林路（ビジャリム路）',
      'pyeonghwa-ro': '平和路入口',
      yeongsil: '霊室',
      samdasoo: '済州三多水工場（橋来）',
      isidore: '今岳 イシドール牧場',
      moseulpo: '摹瑟浦 予備軍訓練場入口',
      topyeong: '吐坪 ミカン流通センター',
    },
    udo: '牛島',
  },
};
