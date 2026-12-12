import type { Messages } from './ko';

/*
 * 日本語辞書 — ko.ts と同じ形（Messages）です。
 *  - `{name}` などの波かっこのプレースホルダーは画面上で強調表示に置き換わるため、名前を変えずに残しています。
 *  - 韓国語で助詞選択のためだけに使う引数は、先頭に _ を付けて残しています。
 */

export const ja: Messages = {
  meta: {
    title: '済州 晴れ避難所 · Jeju Weather Escape',
    description: '雨の済州で、いちばん近い晴れの場所をお探しします',
  },

  common: {
    appName: '済州 晴れ避難所',
    tagline: '今は雨でも、25分走れば日差したっぷり！',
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
  },

  scenario: {
    A: {
      tagline: '済州市は雨・西帰浦は晴れ',
      description: '北西の季節風が漢拏山の北側に雨雲をため、山の向こうの南側はすっきり晴れる「山北は雨・山南は晴れ」のパターン',
    },
    B: {
      tagline: '東部は雨・西部は晴れ',
      description: '南を通る低気圧の東風が東部の海岸に雨を降らせ、漢拏山の西側は雨陰となって晴れるパターン',
    },
  },

  header: {
    modeGroup: 'データモード・シナリオテスト',
    live: 'リアルタイム',
    liveCaption: '気象庁 API',
    scenario: (id: string) => `シナリオ ${id}`,
    liveDisabled: '.env ファイルに VITE_KMA_API_KEY を設定すると、リアルタイムモードを使えます',
    trustLiveTitle: '気象庁の超短期実況の数値と、海岸・道路のCCTV映像で天気をクロスチェックしています',
    trustSimTitle: 'リアルタイムモードでは、気象庁の超短期実況の数値と海岸・道路のCCTV映像で天気をクロスチェックします',
    trustShort: '気象庁の実況 + 海岸・道路CCTVで検証',
    trustLong: '気象庁の超短期実況APIと連携 + 済州の主要な海岸・道路のリアルタイムCCTVで検証済み',
    nowTime: '現在時刻',
    autoRefresh: (time: string) => `${time}観測 · 10分ごとに自動更新`,
    connecting: 'リアルタイムデータに接続中…',
    liveOn: 'リアルタイム連携中',
    apiFallback: 'API未接続 → シミュレーション',
    simTitle: 'APIキーがなくてもすぐ試せる仮想データです。実際の観測値ではありません。',
    simPill: (id: string) => `シミュレーションデータ · シナリオ ${id}`,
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
    gpsFallback: {
      outside: '済州島の外にいるようなので、済州国際空港（済州市）を初期位置として表示します',
      denied: '位置情報の許可がオフのため、済州国際空港（済州市）を初期位置として表示します',
      unsupported: 'このブラウザは位置情報に対応していないため、済州国際空港（済州市）を初期位置として表示します',
      failed: '位置をまだ取得できないため、済州国際空港（済州市）を初期位置として表示します',
    },
  },

  regionCard: {
    select: (p: { name: string; cond: string; temp: number }) => `${p.name}を選択 — ${p.cond} ${p.temp}度`,
    cctvAria: (name: string) => `${name}のリアルタイムCCTVを確認`,
    cctvTitle: 'リアルタイムCCTVで空を確認',
    windSr: '風速',
    precipSr: '降水',
    currentBadge: '📍 現在地',
    recommendedBadge: '☀️ おすすめ避難先',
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
    pinCurrent: '📍 現在地',
    pinRecommended: '☀️ おすすめ',
    me: '📍 現在地',
    meDefault: '📍 済州空港（初期位置）',
    meTest: '📍 現在地（テスト）',
    recenter: '現在地を再取得',
    zoomOut: '地図全体を表示',
    gpsTest: 'GPSテスト位置',
    gpsSources: { gps: '実際のGPS', airport: '済州市（済州空港）', jungmun: '中文' },
    legendMe: '現在地',
    legendMyRoute: '晴れの場所への道',
    nearestTitle: '現在地から一番近い晴れの場所',
    nearestLine: (p: { spot: string; km: number; minutes: number }) => `☀️ ${p.spot} · ${p.km}km · 車で約${p.minutes}分`,
    noSunny: 'いま島内に晴れている観光地はありません',
    idle: '位置情報をオンにすると、青い点と一番近い晴れの場所への道を地図に表示します',
    showMe: '📍 現在地を表示',
    toastHere: (p: { spot: string; km: number; minutes: number }) =>
      `📍 一番近い晴れの場所：${p.spot}（${p.km}km・車で約${p.minutes}分）`,
    toastTest: (name: string) => `🧪 テスト位置：${name}`,
    accuracy: (m: number) => `誤差 約${m}m`,
  },

  detail: {
    regionGroup: '地域を選択',
    eyebrow: '観光地ごとの詳しい天気',
    grid: (nx: number, ny: number) => `気象庁格子 nx ${nx} · ny ${ny}`,
    sourceKma: '気象庁リアルタイム',
    sourceSim: 'シミュレーション',
    categoryGroup: 'カテゴリーで絞り込み',
    sortSuitability: 'おすすめ度順',
    loading: '観光地ごとの天気を読み込んでいます',
    empty: 'この地域には該当するカテゴリーの観光地がありません',
    showAll: 'すべて表示',
    footnote:
      'おすすめ度は地形ごとの基準で判定しています。ビーチ・オルムは風速6m/sから注意、9〜10m/sから避難推奨。森の道は木が風を防ぐので8m/sから注意。屋内の観光地は雨でも見学できます',
    bannerEscapeLabel: '☀️ おすすめの晴れ避難所',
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
    button: '🗺️ ルート検索',
    kakao: 'カカオマップでルート検索',
    naver: 'NAVERマップで見る',
    google: 'Googleマップで見る',
  },

  cctv: {
    eyebrow: 'リアルタイムCCTVで空を検証',
    loadingIts: '周辺の道路CCTVを探しています…',
    camGroup: 'カメラを選択',
    simBadge: 'シミュレーション画面・実際の映像ではありません',
    readingsTitle: '気象庁の数値',
    readingsLive: '超短期実況',
    readingsSim: 'シミュレーション',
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
    crossCctvSim: '数値をもとに描いたシミュレーション画面です',
    verdict: '判定：',
    hints: [
      '☀️ 空が明るく影がくっきり → 晴れ',
      '🌧️ 路面がテカテカして雨筋やワイパーが見える → 雨',
      '💨 旗・木の枝・波が大きく揺れている → 強風',
    ],
    liveTag: '実際の映像',
    liveDistance: (km: string) => `観光地から約${km}km`,
    liveNote: '監視用カメラのため、観光地の目の前の様子ではないことがあります。周辺の空や海・路面の状態を確認する目的でご覧ください。',
    simNote: '気象庁の数値から描いたシミュレーション画面です。前にある赤い点のタブを押すと、実際のCCTV映像を見られます。',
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
    sim: {
      toward: (title: string) => `${title}方面`,
      entryRoad: (region: string) => `${region}への進入道路`,
      coast: (region: string) => `${region}の海岸`,
      town: (region: string) => `${region}の市街地`,
      ridge: '山間部の稜線',
      forest: '森の道の入口',
      road: (region: string) => `${region}の道路`,
      sceneAria: 'シミュレーションCCTV画面',
    },
  },

  player: {
    noHls: 'このブラウザはHLSのライブストリーミングに対応していません',
    streamFailed: 'CCTVストリームを読み込めませんでした（配信停止または外部アクセス制限）',
    playerFailed: '動画プレーヤーを読み込めませんでした',
    mixedContent: 'このCCTVはhttpのアドレスのため、セキュアな（https）ページ内では直接再生できません',
    imageFailed: 'CCTV画像を読み込めませんでした',
    videoFailed: 'CCTV映像を読み込めませんでした',
    imageAlt: (name: string) => `${name}のCCTV画面`,
  },

  status: {
    fallbackTitle: 'リアルタイムデータを読み込めなかったため、シミュレーション（シナリオA）に切り替えました。',
    reason: (reason: string) => `理由：${reason}`,
    loadingTitle: '気象庁のリアルタイムデータを読み込んでいます…',
    loadingHint: '応答がない場合は、シミュレーションデータに自動で切り替わります',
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
    usageTitle: 'ご利用にあたって',
    usage: [
      'シミュレーションモードの数値は実際の観測値ではありません。',
      '移動時間は、各地域の代表地点間の平均的な車での所要時間です。',
      '山間部や海岸の天気は急変することがあるので、出発前にCCTVでもう一度確認してください。',
    ],
  },

  nav: {
    aria: 'メイン画面',
    home: 'ホーム',
    map: '済州マップ',
    cctv: 'ライブCCTV',
    ai: 'AIガイド',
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
      sunny: '今いちばん晴れているのはどこ？',
      coastWind: '海辺の風はどれくらい強い？',
      cctv: 'おすすめ地域のCCTVを見せて',
    },
    greeting:
      'こんにちは！済州の天気アシスタントです ☀️ 今晴れている場所、地域ごとの天気や風、CCTVについて、文字や音声で聞いてください。',
    simNote: '（シミュレーションデータに基づいています）',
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
      regionAvoid: '屋外の観光は避けて、屋内を中心に回りましょう。',
      coastWind: (p: { spot: string; wind: number; verdict: string }) =>
        `ビーチでいちばん風が強いのは${p.spot}で、${p.wind}m/sです（${p.verdict}）。`,
      coastCalm: (p: { spot: string; wind: number }) => `いちばん穏やかなビーチは${p.spot}（${p.wind}m/s）です。`,
      coastRegion: (p: { name: string; spot: string; wind: number; verdict: string }) =>
        `${p.name}のビーチ、${p.spot}は風 ${p.wind}m/sです（${p.verdict}）。`,
      windRegion: (p: { name: string; wind: number; dir: string }) => `${p.name}では今、${p.dir} ${p.wind}m/sが吹いています。`,
      rainWhere: (names: string) => `今、雨や雪が降っている場所：${names}。`,
      noRain: '今、島内で雨が降っている場所はありません 🙌',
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
