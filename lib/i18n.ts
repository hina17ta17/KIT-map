/**
 * 表示の言葉を切り替える。
 *
 * 既定は日本語。英語に切り替えると、画面の文字と建物の名前が英語になる。
 *
 * 対応表は「日本語の文言そのもの」を鍵にしている。
 * 別に鍵を作ると、日本語のまま使う場所と対応表がずれても気づけない。
 * 対応表に無い言葉は、そのまま日本語で出す（消えるより読めるほうがよい）。
 */

import { FACILITIES } from "@/lib/facilities";

export type Lang = "ja" | "en";

/** 覚えておく名前 */
export const LANG_KEY = "kitmap.lang";

/** 地図の画面の英語。鍵は日本語の文言そのもの（テストから中を見るので export する） */
export const EN: Record<string, string> = {
  /* ボタンと見出し */
  現在地: "My location",
  案内: "Route",
  "案内をはじめる": "Start",
  "建物の中を通らない": "Avoid going inside",
  "建物の中も通る": "Allow going inside",
  "外だけでは行けないので、中を通っています":
    "There is no outdoor-only route, so this one goes inside.",
  "案内を消す": "Clear route",
  "案内を終える": "Finish",
  "地図に戻る": "Back to map",
  お気に入り: "Favorites",
  "★ お気に入り": "★ Favorites",
  建物一覧: "Buildings",
  出発地: "From",
  目的地: "To",
  出発: "From",
  "現在地を使う": "Use my location",
  閉じる: "Close",
  やめる: "Cancel",
  施設: "Facilities",
  その他: "Others",
  "目的地を選んでください": "Choose a destination",

  /* 施設をさがす（components/FacilityPanel.tsx） */
  施設をさがす: "Find a facility",
  "金沢工業大学の公式サイトに載っている施設だけを載せています。各号館のすべての施設ではありません。":
    "Only facilities listed on the Kanazawa Institute of Technology website are shown. This is not every facility in each building.",
  "施設名・号館・よみで探す（例：自習室、23号館）": "Search by facility or building (e.g. Study Room, Bldg. 23)",
  // 英語のときは英語の名前で ABC 順に並べる（components/FacilityPanel.tsx）
  あいうえお順: "A–Z",
  "{0}行": "{0}",
  ズーム: "Zoom",
  地図の外: "Off this map",
  "やつかほリサーチキャンパス（この地図の外）": "Yatsukaho Research Campus (outside this map)",
  "次に目的地のラベルを押してください": "Now tap the destination",

  /* 使い方（components/Tutorial.tsx・lib/tutorial.ts） */
  使い方: "How to use",
  使い方を見る: "How to use",
  "使い方（チュートリアル）を見る": "Show the tutorial",
  "どのボタンで何ができるかを、1つずつ説明します。": "Explains what each button does, one at a time.",
  "はじめての方へ。ボタンの使い方を見ますか？": "New here? Want a quick tour of the buttons?",
  あとで: "Later",
  地図をつかう: "Start using the map",
  "翻訳（日本語 / English）": "Language (日本語 / English)",
  "左の列のいちばん下の「あ」": "The “あ” button at the bottom of the left column",
  "押すたびに、日本語と英語が切り替わります。": "Each tap switches between Japanese and English.",
  "英語のあいだはボタンが「EN」になって紺色に塗られ、建物の名前も英語で出ます。":
    "While in English the button shows “EN” in navy, and building names are shown in English too.",
  "施設をさがす（サーチ）": "Find a facility (search)",
  左の列の虫めがね: "The magnifier in the left column",
  "公式サイトに載っている学内の施設（自習室・学生食堂など）を、あいうえお順の一覧から選ぶか、名前で探せます。":
    "Pick a campus facility from the official website (study rooms, cafeteria and more) from the list, or search by name.",
  "施設の横の［ズーム］を押すと、その号館まで地図が寄ります。": "Tap [Zoom] next to a facility to zoom the map to its building.",
  "左の列の★": "The ★ in the left column",
  "お気に入りがあるあいだは、★が金色になります。": "While you have favorites, the ★ turns gold.",
  "右上の、つまみの絵のボタン（表示のカスタマイズ）": "The slider button at the top right (Customize)",
  "建物の名前を、自分の呼び方（例：41号館 →「夢考房」）に変えられます。地図にも一覧にも、その名前で出ます。":
    "Give buildings your own names (e.g. Bldg. 41 → “夢考房”). The map and the list show your name.",
  "付け替えた名前でも、元の名前でも探せます。「すべて元に戻す」で元の名前に戻ります。名前の色やダークモードもここで変えられます。":
    "You can search by either name. “Reset all” brings back the original names. Label color and dark mode are here too.",
  "左の列の「案内」": "The “Route” button in the left column",
  "出発地と目的地を選ぶと、道すじと歩く時間が出ます。号館・建物名・施設名（自習室など）で探せます。":
    "Choose where you start and where you go to see the path and walking time. Search by building or facility name.",
  "地図の名前を2つ続けて押しても始められます。施設を選ぶと、何階にあるかも出ます。":
    "You can also tap two names on the map. If you pick a facility, its floor is shown.",
  "△ボタン（向きを北に戻す）": "△ button (north up)",
  "右上の「＋」「−」のすぐ下": "Just below “+” and “−” at the top right",
  "地図を二本指で回したときに押すと、北が上に戻ります。": "After rotating the map with two fingers, tap it to put north back on top.",
  "三角の向きで、いま北がどちらかが分かります。": "The triangle points to north.",
  はじめの見え方に戻す: "Back to the starting view",
  "右上の目盛り（30 m など）の下の ▲": "The ▲ below the scale (e.g. 30 m) at the top right",
  "向き・傾き・場所・大きさを、まとめて開いたときの見え方に戻します。":
    "Resets rotation, tilt, position and zoom to how the map looked when it opened.",
  "地図を動かしすぎて分からなくなったら、これを押してください。": "If you get lost moving the map, tap this.",
  この説明をもう一度見るには: "To see this again",
  "右上の「？」": "The “?” at the top right",
  "この説明は、右上の「？」からいつでも見返せます。": "You can open this tour any time from the “?” at the top right.",
  "表示のカスタマイズのいちばん下からも開けます。": "It is also at the bottom of Customize.",
  "紹介サイトと CM": "Promo site & video",
  "下のボタン（別のタブで開きます）": "The button below (opens in a new tab)",
  "KIT map の紹介サイトです。できることを、60秒の CM でまとめて見られます。":
    "The KIT map promo site. A 60-second video shows everything it can do.",
  "友だちに KIT map を教えるときは、このサイトを送ると伝わりやすいです。":
    "Telling a friend about KIT map? Sending this site is the easiest way.",
  紹介サイトをひらく: "Open the promo site",

  /* 案内中の帯 */
  "{from} から 徒歩{n}分・{m}m": "{n} min walk from {from} · {m} m",
  "地図を表示できません": "The map cannot be shown",
  "23号館 / 自習室 / 学生食堂": "Bldg. 23 / Study Room / Student Cafeteria",
  "施設（公式サイトに載っているもの）": "Facilities (from the official website)",
  "見つかりません": "Nothing found",
  "{n}件": "{n}",

  /* 現在地の様子（続き） */
  "現在地を取得できませんでした": "Could not get your location",
  "キャンパス外・遠い": "Off campus · far",
  圏外: "Off campus",
  "取得中…": "Finding…",

  /* 到着 */
  到着しました: "You have arrived",
  "建物の中では": "Inside the building",
  "ここから中に入って、この階へ向かってください": "Go inside and head to this floor",
  "建物の前に着きました": "You are at the entrance",

  /* 現在地の状態 */
  "衛星で測れています（GPS・みちびき等）": "Using satellites (GPS, QZSS…)",
  "いまは Wi-Fi や基地局からの推定です。空の見える場所で少し待つと、衛星に切り替わります":
    "Estimated from Wi-Fi / cell towers. Move where you can see the sky and wait.",
  "現在地が拒否されています": "Location is blocked",
  "測位できませんでした": "Could not get your location",
  "もう一度試す": "Try again",
  "許可し直したら押す": "Tap after allowing",
  "この接続では現在地を使えません": "Location needs a secure connection",
  "屋内では取得しにくくなります。窓際か屋外でお試しください":
    "Hard to get indoors. Try near a window or outside.",
  "向きがずれているかもしれません。スマホを8の字に回すと直ります":
    "The direction may be off. Move your phone in a figure 8 to fix it.",

  /* 描く土台が落ちたとき */
  "地図を読み込み直しています": "Reloading the map",
  "端末の空きが少なくなったため、地図の描画がいったん止まりました。すぐに戻ります。":
    "The map stopped drawing because the device ran low on memory. It will come back shortly.",
  "いますぐ出し直す": "Reload now",

  /* 号館の呼び方 */
  号館: "Bldg.",
  "1号館": "Bldg. 1",

  /* 直し方の案内。手順そのものは lib/browser.ts に英語版がある */
  直し方: "How to fix",
  "現在地の許可を直す": "Allow location again",
  "お使いのブラウザを選んでください": "Which browser are you using?",
  パソコン: "Computer",
  "HTTPS でないと位置情報は使えません。公開URL（https://）から開いてください":
    "Location needs HTTPS. Open the public https:// address.",
  "この端末では位置情報を扱えないようです。建物一覧から目的地を選べます":
    "This device cannot provide location. You can still pick a destination from the list.",

  /* 案内の途中 */
  "計算中…": "Calculating…",
  正門: "Main gate",

  /* うまくいかないとき */
  "経路の起点が見つかりません": "No starting point found",
  "出発地の入口が登録されていません": "No entrance registered for the start",
  "目的地の入口が登録されていません": "No entrance registered for the destination",
  "経路が見つかりませんでした": "No route found",

  /* 説明 */
  "よく行く場所に★を付けると、案内の入力欄と建物一覧のいちばん上に出ます。":
    "Star the places you visit often. They appear at the top of the search and the building list.",
  "金沢工業大学 扇が丘キャンパス": "Kanazawa Institute of Technology, Ogigaoka Campus",

  /* 表示のカスタマイズ */
  "表示のカスタマイズ": "Appearance",
  "名前の色": "Label color",
  "地図に出る名前の色です。どれも薄い色にしてあります。航空写真の上でも文字が読めるようにするためです。":
    "The color of the place names on the map. All are pale so the text stays readable over the aerial photo.",
  "いま選んでいるのは": "Selected:",
  "です。お気に入りは色に関わらず黄色く光ります。":
    "Favorites always glow amber, whatever color you pick.",
  "ダークモード": "Dark mode",
  "ボタンや一覧など、地図の上に重ねている部分を黒くします。":
    "Darkens the buttons and lists layered over the map.",
  "地図（航空写真）はそのままです。写真を暗くすると何が写っているか分からなくなり、地図として使えなくなるためです。":
    "The aerial photo itself is left alone — darkening it would make the map unreadable.",
  "名前の付け替え": "Rename places",
  "自分に分かりやすい呼び方に変えられます。地図にはその名前だけが出ます。もとの名前はこの画面で確かめられます。":
    "Give places your own names. Only your name shows on the map; the original is kept here.",
  // 英語では数のうしろに何も付けない（"3 件" → "3"）
  "件": "",
  "名前で絞り込む": "Filter by name",
  "もとに戻す": "Undo",
  "見つかりませんでした": "No matches",

  /* 名前の色（薄い色に塗るが、選ぶときの呼び名は分かりやすくする） */
  白: "White",
  赤: "Red",
  橙: "Orange",
  黄: "Yellow",
  緑: "Green",
  青緑: "Teal",
  水色: "Sky",
  青: "Blue",
  紫: "Purple",
  桃: "Pink",

  /* 進む・戻る */
  "地図へ戻る": "Back to map",
  "次へ": "Next",
  "戻る": "Back",

  /* 現在地の状態（構内から離れているとき） */
  "構内から 1km 以上離れています。この範囲では現在地を出しません":
    "You are more than 1 km from campus. Your location is not shown at this range.",
  "構内の外にいます": "You are outside the campus.",

  /* 確かめるとき */
  "よろしいですか？": "Is that all right?",

  /* 開けなかったとき・見つからないとき・名前を戻すとき（app/error.tsx・app/not-found.tsx ほか） */
  "・": ", ",
  場所: "Place",
  "{0}号館": "Bldg. {0}",
  グラウンド: "Athletic Field",
  テニスコート: "Tennis Courts",
  "付け替えた名前を、すべて元に戻します。": "All renamed places will go back to their original names.",
  戻すもの: "To restore",
  ほか: "and",
  すべて元に戻す: "Restore all",
  うまく開けませんでした: "The page could not be opened",
  "一時的なものかもしれません。まず「やり直す」を押してみてください。": "It may be temporary. Try pressing “Try again” first.",
  "何度も同じところで止まるときは、下の「設定を捨てて開き直す」をお試しください。": "If it keeps stopping at the same place, try “Reset settings and reopen” below.",
  やり直す: "Try again",
  設定を捨てて開き直す: "Reset settings and reopen",
  詳しい内容を閉じる: "Hide details",
  詳しい内容: "Details",
  はじめる: "Start",
  現在地を使わない: "Don't use my location",
  このページは見つかりませんでした: "This page could not be found",
  "住所がまちがっているか、ページが移ったのかもしれません。": "The address may be wrong, or the page may have moved.",
};

/** 建物の名前のうち、号館ではないもの */
const EN_PLACE: Record<string, string> = {
  グラウンド: "Athletic Field",
  テニスコート: "Tennis Courts",
  "金沢工業大学前バス停": "KIT-mae Bus Stop",
  "野々市工大前バス停": "Nonoichi-Kodai-mae Bus Stop",
  "野々市工大前駅": "Nonoichi-Kodai-mae Station",
  バス停: "Bus Stop",
  "工業大学東バス停": "Kodai-higashi Bus Stop",
  "扇が丘東バス停": "Ogigaoka-higashi Bus Stop",
  "バス停八束穂行き": "Bus Stop (for Yatsukaho)",
  学生駐車場: "Student Parking",
  "自転車(北)": "Bicycle Parking (N)",
  "自転車(北2)": "Bicycle Parking (N2)",
  "自転車(東)": "Bicycle Parking (E)",
  "自転車(東2)": "Bicycle Parking (E2)",
  "自転車(西)": "Bicycle Parking (W)",
  "自転車(南)": "Bicycle Parking (S)",
  "LC(6号館)": "LC (Bldg. 6)",
  // 施設の一覧（lib/facilities.ts）に出てくる、棟の呼び名つきの号館
  "8号館（講義棟）": "Bldg. 8 (Lecture Hall)",
  "12号館（Co-Creation Nexus棟）": "Bldg. 12 (Co-Creation Nexus)",
};

/*
 * 施設の名前も、建物の名前と同じ表で訳す。
 *
 * 案内の目的地・出発地には、施設を選ぶとその名前が控えられる。
 * 控えた名前は placeName を通して出しているので、ここに入れておけば
 * 案内の欄・案内中の帯・施設をさがす画面のどこでも英語になり、
 * 英語で選んだあと日本語に戻したときも日本語に戻る。
 */
const PLACE_ALL: Record<string, string> = { ...EN_PLACE };
for (const f of FACILITIES) PLACE_ALL[f.name] = f.en;

/** 全角半角の括弧ゆれを吸収して引く */
const loose = (s: string) => s.replace(/[（）()\s]/g, "");
const PLACE_LOOSE: Record<string, string> = {};
for (const [k, v] of Object.entries(PLACE_ALL)) PLACE_LOOSE[loose(k)] = v;

/**
 * 英語の名前から、日本語へ戻すための表。
 *
 * ★なぜ要るか
 *
 *   英語で使っているときに目的地を選ぶと、そのとき画面に出ていた
 *   名前——つまり英語の名前——が案内に控えられる。
 *   そのあと日本語に戻しても、控えたほうは英語のまま。
 *   訳す向きが片道しかなかったので、戻せなかった。
 *
 *   お気に入りも同じ。英語で登録すると、英語の名前が端末に残る。
 *   戻す道があれば、あとから日本語に切り替えても正しく出る。
 */
const PLACE_BACK: Record<string, string> = {};
for (const [k, v] of Object.entries(PLACE_ALL)) PLACE_BACK[loose(v).toLowerCase()] = k;

/** かな・漢字（言葉）。「・」「（」のような記号は入れない */
const JA_WORD = /[ぁ-ゖァ-ヺー㐀-鿿]/;

/** 記号だけの切れはしを、英語の記号に直すときの表 */
const SYMBOL: Record<string, string> = {
  "（": " (", "）": ")", "「": "“", "」": "”", "『": "“", "』": "”",
  "：": ": ", "・": ", ", "、": ", ", "。": ". ", "！": "!", "？": "?", "　": " ", "〜": "–",
};

/**
 * 画面の文言を訳す。対応表に無ければ日本語のまま返す。
 *
 * 対応表は EN ひとつ。画面で使っている言葉だけを載せる
 * （使わない言葉も、表に置くと配信されるファイルに載ってしまうので）。
 * 「（{0}）」「：」のように言葉を含まない切れはしは、表に載せずに記号だけ直す。
 */
export function t(lang: Lang, ja: string): string {
  // 表に無い値（undefined など）が来ても落とさない
  if (lang === "ja" || typeof ja !== "string" || !ja) return ja;
  const hit = EN[ja];
  if (hit !== undefined) return hit;
  if (!JA_WORD.test(ja)) {
    const s = ja.replace(/[（）「」『』：・、。！？　〜]/g, (c) => SYMBOL[c] ?? c);
    return /^\s/.test(ja) ? s : s.trimStart();
  }
  return ja;
}

/**
 * いまの言葉。部品の外にある関数（tNow）から使う。
 * 描き直しは、言葉を切り替えたときに部品の側（useAdminT など）が起こす。
 */
export function currentLang(): Lang {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(LANG_KEY) === "en" ? "en" : "ja";
  } catch {
    return "ja";
  }
}

/** 部品の外にある関数から訳すとき（言葉はいまの設定から読む） */
export function tNow(ja: string): string {
  return t(currentLang(), ja);
}

/**
 * 訳した文の「{0}」「{1}」… に、順に値を入れる。
 * 英語で語順が変わっても、番号で入るので正しい場所に入る。
 *   fill(T("{0}名を消しました"), 3) → 「3名を消しました」/「Deleted 3 people」
 */
export function fill(s: string, ...v: unknown[]): string {
  return s.replace(/\{(\d+)\}/g, (_, i: string) => {
    const x = v[Number(i)];
    return x === null || x === undefined ? "" : String(x);
  });
}

/**
 * 建物の名前を訳す。
 *
 * 「23号館」のように番号で決まるものは、対応表に載せずに組み立てる。
 * 47棟ぶん並べても、増えたときに書き足し忘れるだけなので。
 */
export function placeName(lang: Lang, name: string): string {
  if (!name) return name;

  /*
   * 日本語に戻すとき。
   *
   * 英語で選んだ目的地や、英語で登録したお気に入りには、
   * 英語の名前が控えられている。そのまま返すと、日本語に
   * 切り替えても英語のままになる。分かるものは戻す。
   *
   * 付け替えた名前（カスタマイズ）はこの表に無いので、
   * ここには当たらない。そのまま返る。
   */
  if (lang === "ja") {
    const back = PLACE_BACK[loose(name).toLowerCase()];
    if (back) return back;
    // 「Bldg. 23」→「23号館」
    return name.replace(/Bldg\.\s*(\d+)/g, "$1号館");
  }

  const known = PLACE_LOOSE[loose(name)];
  if (known) return known;

  const m = /^(\d+)\s*号館$/.exec(name.trim());
  if (m) return `Bldg. ${m[1]}`;

  // 「LC(6号館)」のように、名前の中に号館を含むもの
  return name.replace(/(\d+)\s*号館/g, "Bldg. $1");
}

/**
 * 「3階」「地下1階」を訳す。
 * 施設の「2・3階」「1階・4階」のように、いくつか並んでいるものもそれぞれ訳す。
 * 「2階（ライブラリーセンター内）」のような添え書きも訳す。
 */
export function floorLabelIn(lang: Lang, sub: string): string {
  if (lang === "ja" || !sub) return sub;
  return sub
    .replace(/地下(\d+)階/g, "B$1F")
    .replace(/(\d+)階/g, "$1F")
    .replace(/（ライブラリーセンター内）/g, " (in the Library Center)")
    .replace(/・/g, ", ");
}
