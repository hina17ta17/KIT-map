/**
 * 学内の施設の一覧（施設をさがす画面で使う）。
 *
 * ■ どこから集めたか
 *   金沢工業大学の公式サイト（https://www.kanazawa-it.ac.jp/）の各ページに
 *   載っている施設だけ（2026年12月時点）。各号館のすべての施設ではない。
 *   画面にも、そのことを必ず書いておく（FACILITY_NOTE）。
 *   データベースは使わない。ここに書いたものがすべて。
 *
 * ■ よみ（yomi）
 *   あいうえお順に並べるため。漢字は、文字の並びのままだと読みの順にならない
 *   （「学生食堂」と「自習室」の順が、読みと合わない）。
 *   ひらがなで探したときにも当たる。
 *
 * ■ buildingId
 *   地図の建物（public/data/buildings.geojson の tempId）。ズームで寄る先。
 *   ライブラリーセンターとその中のものは、地図の「LC(6号館)」へ寄せる。
 *   やつかほリサーチキャンパスは地図の外なので null（ズームしない）。
 */

import type { SearchHit } from "./appdata";

export type Campus = "ogigaoka" | "yatsukaho";

export type Facility = {
  /** 施設の名前（公式サイトの書き方のまま） */
  name: string;
  /** 英語の名前。英語に切り替えたときに出し、英語で探したときにも当てる */
  en: string;
  /** よみ（ひらがな）。並べ替えと検索に使う */
  yomi: string;
  /** 号館（公式サイトの書き方のまま） */
  building: string;
  /** 階。公式サイトに書いてあるときだけ */
  floor: string;
  /** 地図の建物の tempId。地図に無いときは null */
  buildingId: string | null;
  campus: Campus;
};

/** 画面に出す断り書き */
export const FACILITY_NOTE =
  "金沢工業大学の公式サイトに載っている施設だけを載せています。各号館のすべての施設ではありません。";

const O = "ogigaoka" as const;
const Y = "yatsukaho" as const;

export const FACILITIES: readonly Facility[] = [
  /* 扇が丘キャンパス */
  { name: "キャンパス見学受付・入試センター", en: "Campus Tour Reception / Admissions Center", yomi: "きゃんぱすけんがくうけつけにゅうしせんたー", building: "1号館", floor: "1F", buildingId: "B-01", campus: O },
  { name: "大学事務局", en: "University Administration Office", yomi: "だいがくじむきょく", building: "1号館", floor: "2F", buildingId: "B-01", campus: O },
  { name: "教職支援室", en: "Teacher Training Support Office", yomi: "きょうしょくしえんしつ", building: "1号館", floor: "4F", buildingId: "B-01", campus: O },
  { name: "ライブラリーセンター", en: "Library Center", yomi: "らいぶらりーせんたー", building: "6号館", floor: "", buildingId: "B-41", campus: O },
  { name: "情報処理サービスセンター", en: "Information Processing Service Center", yomi: "じょうほうしょりさーびすせんたー", building: "6号館", floor: "2F", buildingId: "B-42", campus: O },
  { name: "五十嵐威暢アーカイブ", en: "Takenobu Igarashi Archive", yomi: "いがらしたけのぶあーかいぶ", building: "6号館", floor: "2F（ライブラリーセンター内）", buildingId: "B-41", campus: O },
  { name: "多目的ホール", en: "Multipurpose Hall", yomi: "たもくてきほーる", building: "6号館", floor: "3F", buildingId: "B-42", campus: O },
  { name: "PMC（ポピュラー・ミュージック・コレクション）", en: "PMC (Popular Music Collection)", yomi: "ぴーえむしーぽぴゅらーみゅーじっくこれくしょん", building: "6号館", floor: "3F（ライブラリーセンター内）", buildingId: "B-41", campus: O },
  { name: "自習室", en: "Study Room", yomi: "じしゅうしつ", building: "7号館", floor: "1F", buildingId: "B-02", campus: O },
  { name: "自己開発センター", en: "Self-Development Center", yomi: "じこかいはつせんたー", building: "8号館（講義棟）", floor: "2F", buildingId: "B-05", campus: O },
  { name: "進路開発センター", en: "Career Development Center", yomi: "しんろかいはつせんたー", building: "10号館", floor: "2F", buildingId: "B-11", campus: O },
  { name: "扇が丘診療所", en: "Ogigaoka Clinic", yomi: "おうぎがおかしんりょうじょ", building: "11号館", floor: "1F", buildingId: "B-10", campus: O },
  { name: "Beyond SDGs推進センター", en: "Beyond SDGs Promotion Center", yomi: "びよんどえすでぃーじーずすいしんせんたー", building: "12号館（Co-Creation Nexus棟）", floor: "1F", buildingId: "B-12", campus: O },
  { name: "地方創生研究所サテライトラボ", en: "Regional Revitalization Institute Satellite Lab", yomi: "ちほうそうせいけんきゅうじょさてらいとらぼ", building: "12号館（Co-Creation Nexus棟）", floor: "2F", buildingId: "B-12", campus: O },
  { name: "産学連携局", en: "Industry-Academia Collaboration Office", yomi: "さんがくれんけいきょく", building: "12号館（Co-Creation Nexus棟）", floor: "3F", buildingId: "B-12", campus: O },
  { name: "イノベーションホール", en: "Innovation Hall", yomi: "いのべーしょんほーる", building: "12号館（Co-Creation Nexus棟）", floor: "4F", buildingId: "B-12", campus: O },
  { name: "電気・光・エネルギー応用研究センター", en: "Research Center for Electrical, Optical and Energy Applications", yomi: "でんきひかりえねるぎーおうようけんきゅうせんたー", building: "17号館", floor: "", buildingId: "B-15", campus: O },
  { name: "KIT×NTT-AEスマートエネルギーラボ", en: "KIT×NTT-AE Smart Energy Lab", yomi: "けーあいてぃーえぬてぃーてぃーえーいーすまーとえねるぎーらぼ", building: "17号館", floor: "", buildingId: "B-15", campus: O },
  { name: "学生食堂", en: "Student Cafeteria", yomi: "がくせいしょくどう", building: "21号館", floor: "1F", buildingId: "B-06", campus: O },
  { name: "CDIOイノベーション＆デザインスタジオ", en: "CDIO Innovation & Design Studio", yomi: "しーでぃーあいおーいのべーしょんあんどでざいんすたじお", building: "23号館", floor: "1F", buildingId: "B-04", campus: O },
  { name: "学生ステーション", en: "Student Station", yomi: "がくせいすてーしょん", building: "23号館", floor: "1F", buildingId: "B-04", campus: O },
  { name: "留学支援・国際交流センター", en: "Study Abroad & International Exchange Center", yomi: "りゅうがくしえんこくさいこうりゅうせんたー", building: "23号館", floor: "2F", buildingId: "B-04", campus: O },
  { name: "基礎英語教育センター／講義室", en: "Basic English Education Center / Lecture Rooms", yomi: "きそえいごきょういくせんたーこうぎしつ", building: "23号館", floor: "2・3F", buildingId: "B-04", campus: O },
  { name: "数理工教育研究センター／講義室", en: "Mathematics, Science & Engineering Education Center / Lecture Rooms", yomi: "すうりこうきょういくけんきゅうせんたーこうぎしつ", building: "23号館", floor: "4・5F", buildingId: "B-04", campus: O },
  { name: "Challenge Lab", en: "Challenge Lab", yomi: "ちゃれんじらぼ", building: "26号館", floor: "", buildingId: "B-21", campus: O },
  { name: "Yショップ アクア店", en: "Y-Shop Aqua", yomi: "わいしょっぷあくあてん", building: "27号館", floor: "", buildingId: "B-22", campus: O },
  { name: "国際高等専門学校", en: "International College of Technology", yomi: "こくさいこうとうせんもんがっこう", building: "31号館", floor: "1F・4F", buildingId: "B-08", campus: O },
  { name: "AIラボ", en: "AI Lab", yomi: "えーあいらぼ", building: "31号館", floor: "2F", buildingId: "B-08", campus: O },
  // 公式サイトでは一行にまとめて書いてあるもの。探しやすいよう一つずつに分ける
  { name: "i2lab", en: "i2lab", yomi: "あいつーらぼ", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "AI Dream Factory", en: "AI Dream Factory", yomi: "えーあいどりーむふぁくとりー", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "ロボティクスラボ", en: "Robotics Lab", yomi: "ろぼてぃくすらぼ", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "情報技術AI研究所", en: "Information Technology & AI Institute", yomi: "じょうほうぎじゅつえーあいけんきゅうじょ", building: "31号館", floor: "3F", buildingId: "B-08", campus: O },
  { name: "カウンセリングセンター", en: "Counseling Center", yomi: "かうんせりんぐせんたー", building: "36号館", floor: "", buildingId: "B-38", campus: O },
  { name: "先端半導体教育研究センター", en: "Advanced Semiconductor Education & Research Center", yomi: "せんたんはんどうたいきょういくけんきゅうせんたー", building: "40号館", floor: "", buildingId: "B-27", campus: O },
  { name: "プロジェクト教育センター・夢考房（夢考房41）", en: "Project Education Center / Yumekobo (Yumekobo 41)", yomi: "ぷろじぇくときょういくせんたーゆめこうぼう", building: "41号館", floor: "", buildingId: "B-09", campus: O },
  { name: "心理科学研究所／臨床心理センター", en: "Psychological Science Institute / Clinical Psychology Center", yomi: "しんりかがくけんきゅうじょりんしょうしんりせんたー", building: "43号館", floor: "", buildingId: "B-26", campus: O },

  /* やつかほリサーチキャンパス（この地図の外） */
  { name: "人間情報システム研究所", en: "Human Information Systems Laboratory", yomi: "にんげんじょうほうしすてむけんきゅうじょ", building: "60号館", floor: "", buildingId: null, campus: Y },
  { name: "材料システム研究所", en: "Materials System Research Laboratory", yomi: "ざいりょうしすてむけんきゅうじょ", building: "61号館", floor: "", buildingId: null, campus: Y },
  { name: "高信頼理工学研究センター", en: "High-Reliability Science & Engineering Research Center", yomi: "こうしんらいりこうがくけんきゅうせんたー", building: "61号館", floor: "", buildingId: null, campus: Y },
  { name: "先端材料創製技術研究所", en: "Advanced Materials Science & Technology Institute", yomi: "せんたんざいりょうそうせいぎじゅつけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "医工融合技術研究所", en: "Medical-Engineering Fusion Technology Institute", yomi: "いこうゆうごうぎじゅつけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "生活環境研究所", en: "Living Environment Research Institute", yomi: "せいかつかんきょうけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "Restaurant ENERGY（エナジー）", en: "Restaurant ENERGY", yomi: "れすとらんえなじー", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "ゲノム生物工学研究所", en: "Genome Biotechnology Laboratory", yomi: "げのむせいぶつこうがくけんきゅうじょ", building: "63号館", floor: "", buildingId: null, campus: Y },
  { name: "高信頼理工学研究センター", en: "High-Reliability Science & Engineering Research Center", yomi: "こうしんらいりこうがくけんきゅうせんたー", building: "64号館", floor: "", buildingId: null, campus: Y },
  { name: "八束穂事務室", en: "Yatsukaho Office", yomi: "やつかほじむしつ", building: "65号館", floor: "", buildingId: null, campus: Y },
  { name: "情報技術AI研究所", en: "Information Technology & AI Institute", yomi: "じょうほうぎじゅつえーあいけんきゅうじょ", building: "67号館", floor: "", buildingId: null, campus: Y },
  { name: "感動デザイン工学研究所", en: "Kando Design Engineering Institute", yomi: "かんどうでざいんこうがくけんきゅうじょ", building: "68号館", floor: "", buildingId: null, campus: Y },
  { name: "地域防災環境科学研究所", en: "Regional Disaster Prevention & Environmental Science Institute", yomi: "ちいきぼうさいかんきょうかがくけんきゅうじょ", building: "69号館", floor: "", buildingId: null, campus: Y },
  { name: "FMT研究所", en: "FMT Institute", yomi: "えふえむてぃーけんきゅうじょ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "航空宇宙工学研究所", en: "Aerospace Engineering Institute", yomi: "こうくううちゅうこうがくけんきゅうじょ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "KIT×KAJIMA 3D Printing Lab", en: "KIT×KAJIMA 3D Printing Lab", yomi: "けーあいてぃーかじますりーでぃーぷりんてぃんぐらぼ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "革新複合材料研究開発センター", en: "Innovative Composite Materials R&D Center", yomi: "かくしんふくごうざいりょうけんきゅうかいはつせんたー", building: "75号館", floor: "", buildingId: null, campus: Y },
];

/**
 * 探すときにそろえる形。
 * 全角・半角（ＡＩ と AI）、大文字・小文字、カタカナ・ひらがな、空白の違いを無くす。
 * 「.」「・」「/」「()」も外す。英語の「Bldg. 23」を「bldg 23」と打っても当たるように。
 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s.・/()]+/g, "");
}

/**
 * 英語に切り替えているときに渡す、号館の名前を英語にする関数（i18n の placeName("en", …)）。
 *
 * これを渡すと、施設の英語の名前と号館の英語の名前（Bldg. 23）でも当たり、
 * 並びも英語の ABC 順になる。lib/i18n.ts はこのファイルの一覧を読むので、
 * こちらから i18n を読むと輪になる。そのため関数を受け取る形にしてある。
 */
export type ToEn = (name: string) => string;

const collator = new Intl.Collator("ja");

/** 号館の番号（並べるときの二番目の決め手） */
function buildingNo(f: Facility): number {
  const m = f.building.match(/\d+/);
  return m ? Number(m[0]) : 999;
}

/** あいうえお順。よみが同じなら号館の番号順 */
export function byYomi(a: Facility, b: Facility): number {
  return collator.compare(a.yomi, b.yomi) || buildingNo(a) - buildingNo(b);
}

/** 英語の ABC 順。名前が同じなら号館の番号順 */
export function byEn(a: Facility, b: Facility): number {
  return a.en.localeCompare(b.en, "en", { sensitivity: "base" }) || buildingNo(a) - buildingNo(b);
}

/** 付け替えた名前（建物ID → その人が付けた名前）。カスタマイズで付けるもの */
export type Renames = Record<string, string>;

/** その施設のある号館に、付け替えた名前があればそれ。無ければ空 */
function renamedOf(f: Facility, names: Renames): string {
  return f.buildingId ? (names[f.buildingId] ?? "").trim() : "";
}

/**
 * 施設のある号館を、画面に出す名前で。
 * 号館の名前を付け替えていればそちら（地図・建物一覧と同じ名前にそろえる）。
 */
export function buildingLabel(f: Facility, names: Renames = {}): string {
  return renamedOf(f, names) || f.building;
}

/**
 * 探す。空ならすべて。どちらも、あいうえお順（英語のときは ABC 順）で返す。
 * 名前・よみ・号館・階のどれかに、入れた言葉が入っていれば当たり。
 * 号館は、元の名前でも付け替えた名前でも当たる。
 * toEn を渡すと（英語のとき）、英語の名前・号館でも当たる。日本語でも今までどおり当たる。
 */
export function searchFacilities(
  query: string,
  list: readonly Facility[] = FACILITIES,
  names: Renames = {},
  toEn?: ToEn,
): Facility[] {
  const q = normalize(query);
  const hits = q
    ? list.filter((f) =>
        contains(
          normalize(
            `${f.name} ${f.yomi} ${f.building} ${renamedOf(f, names)} ${f.floor} ${floorJa(f.floor)}` +
              (toEn ? ` ${f.en} ${toEn(f.building)}` : ""),
          ),
          q,
        ),
      )
    : [...list];
  return hits.sort(toEn ? byEn : byYomi);
}

/**
 * 入れた言葉が入っているか。
 *
 * 「bldg 7」のように、文字のあとに番号で終わる言葉は、番号がそこで終わるものだけ当てる。
 * そうしないと「Bldg. 74」にも当たる（日本語は「7号館」と「号館」まで打つので起きない）。
 * 番号だけ（「7」「23」）のときは、打っている途中でも出るよう今までどおり。
 */
function contains(text: string, q: string): boolean {
  if (!/\D\d+$/.test(q)) return text.includes(q);
  for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) {
    if (!/\d/.test(text.charAt(i + q.length))) return true;
  }
  return false;
}

/**
 * 公式サイトの階の書き方（1F、2・3F、1F・4F）を、地図の書き方（1階、2・3階、1階・4階）にそろえる。
 * 書いていないときは空のまま。
 */
export function floorJa(floor: string): string {
  return floor.replace(/(\d+)F/g, "$1階");
}

/**
 * 案内の欄（出発地・目的地）で探すための施設。
 *
 * 地図にある建物の施設だけ（やつかほは案内できないので出さない）。
 * 名前かよみに当たるものを先に、号館だけに当たるもの（「23号館」→ 23号館の施設）を後に出す。
 * 行き先は施設のある号館。階が分かっているものは sub に入れ、案内中の札に「建物の中では 1階」と出す。
 *
 * 号館の名前を付け替えている人（例：41号館 →「夢考房」）には、
 *   ・付け替えた名前でも元の名前でも、その号館の施設が出る（どちらで覚えていても探せる）
 *   ・号館は付け替えた名前で出す（地図・建物一覧と同じ）
 */
export function facilityHits(
  query: string,
  limit = 8,
  names: Renames = {},
  toEn?: ToEn,
): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const rank = (s: string) => {
    const t = normalize(s);
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (t.includes(q)) return 2;
    return -1;
  };
  const found: { f: Facility; buildingId: string; score: number }[] = [];
  for (const f of FACILITIES) {
    if (!f.buildingId) continue;
    // 英語のときは英語の名前・号館（Bldg. 23）でも当てる
    const named = [rank(f.name), rank(f.yomi), toEn ? rank(f.en) : -1].filter((r) => r >= 0);
    const mine = renamedOf(f, names);
    const inBuilding =
      rank(f.building) >= 0 ||
      (mine !== "" && rank(mine) >= 0) ||
      (toEn !== undefined && rank(toEn(f.building)) >= 0);
    const score = named.length ? Math.min(...named) : inBuilding ? 3 : -1;
    if (score >= 0) found.push({ f, buildingId: f.buildingId, score });
  }
  return found
    .sort((a, b) => a.score - b.score || (toEn ? byEn(a.f, b.f) : byYomi(a.f, b.f)))
    .slice(0, limit)
    .map(({ f, buildingId, score }) => ({
      buildingId,
      // 名前は日本語のまま控える。画面では placeName を通して、そのときの言葉で出す
      title: f.name,
      sub: floorJa(f.floor),
      place: buildingLabel(f, names),
      score,
    }));
}

/** よみの最初の文字が、あ行〜わ行のどれか（見出しに使う）。かなでなければ「その他」 */
const ROWS: [string, string][] = [
  ["あ", "あいうえおぁぃぅぇぉゔ"],
  ["か", "かきくけこがぎぐげご"],
  ["さ", "さしすせそざじずぜぞ"],
  ["た", "たちつてとだぢづでどっ"],
  ["な", "なにぬねの"],
  ["は", "はひふへほばびぶべぼぱぴぷぺぽ"],
  ["ま", "まみむめも"],
  ["や", "やゆよゃゅょ"],
  ["ら", "らりるれろ"],
  ["わ", "わをんゎ"],
];

export function kanaRow(yomi: string): string {
  const c = normalize(yomi).charAt(0);
  for (const [row, chars] of ROWS) if (chars.includes(c)) return row;
  return "";
}

/** 英語の名前の最初の文字（A〜Z）。英語の ABC 順の見出しに使う。文字でなければ空 */
export function letterRow(en: string): string {
  const c = en.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "";
}
