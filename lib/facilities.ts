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
  { name: "キャンパス見学受付・入試センター", yomi: "きゃんぱすけんがくうけつけにゅうしせんたー", building: "1号館", floor: "1F", buildingId: "B-01", campus: O },
  { name: "大学事務局", yomi: "だいがくじむきょく", building: "1号館", floor: "2F", buildingId: "B-01", campus: O },
  { name: "教職支援室", yomi: "きょうしょくしえんしつ", building: "1号館", floor: "4F", buildingId: "B-01", campus: O },
  { name: "ライブラリーセンター", yomi: "らいぶらりーせんたー", building: "6号館", floor: "", buildingId: "B-41", campus: O },
  { name: "情報処理サービスセンター", yomi: "じょうほうしょりさーびすせんたー", building: "6号館", floor: "2F", buildingId: "B-42", campus: O },
  { name: "五十嵐威暢アーカイブ", yomi: "いがらしたけのぶあーかいぶ", building: "6号館", floor: "2F（ライブラリーセンター内）", buildingId: "B-41", campus: O },
  { name: "多目的ホール", yomi: "たもくてきほーる", building: "6号館", floor: "3F", buildingId: "B-42", campus: O },
  { name: "PMC（ポピュラー・ミュージック・コレクション）", yomi: "ぴーえむしーぽぴゅらーみゅーじっくこれくしょん", building: "6号館", floor: "3F（ライブラリーセンター内）", buildingId: "B-41", campus: O },
  { name: "自習室", yomi: "じしゅうしつ", building: "7号館", floor: "1F", buildingId: "B-02", campus: O },
  { name: "自己開発センター", yomi: "じこかいはつせんたー", building: "8号館（講義棟）", floor: "2F", buildingId: "B-05", campus: O },
  { name: "進路開発センター", yomi: "しんろかいはつせんたー", building: "10号館", floor: "2F", buildingId: "B-11", campus: O },
  { name: "扇が丘診療所", yomi: "おうぎがおかしんりょうじょ", building: "11号館", floor: "1F", buildingId: "B-10", campus: O },
  { name: "Beyond SDGs推進センター", yomi: "びよんどえすでぃーじーずすいしんせんたー", building: "12号館（Co-Creation Nexus棟）", floor: "1F", buildingId: "B-12", campus: O },
  { name: "地方創生研究所サテライトラボ", yomi: "ちほうそうせいけんきゅうじょさてらいとらぼ", building: "12号館（Co-Creation Nexus棟）", floor: "2F", buildingId: "B-12", campus: O },
  { name: "産学連携局", yomi: "さんがくれんけいきょく", building: "12号館（Co-Creation Nexus棟）", floor: "3F", buildingId: "B-12", campus: O },
  { name: "イノベーションホール", yomi: "いのべーしょんほーる", building: "12号館（Co-Creation Nexus棟）", floor: "4F", buildingId: "B-12", campus: O },
  { name: "電気・光・エネルギー応用研究センター", yomi: "でんきひかりえねるぎーおうようけんきゅうせんたー", building: "17号館", floor: "", buildingId: "B-15", campus: O },
  { name: "KIT×NTT-AEスマートエネルギーラボ", yomi: "けーあいてぃーえぬてぃーてぃーえーいーすまーとえねるぎーらぼ", building: "17号館", floor: "", buildingId: "B-15", campus: O },
  { name: "学生食堂", yomi: "がくせいしょくどう", building: "21号館", floor: "1F", buildingId: "B-06", campus: O },
  { name: "CDIOイノベーション＆デザインスタジオ", yomi: "しーでぃーあいおーいのべーしょんあんどでざいんすたじお", building: "23号館", floor: "1F", buildingId: "B-04", campus: O },
  { name: "学生ステーション", yomi: "がくせいすてーしょん", building: "23号館", floor: "1F", buildingId: "B-04", campus: O },
  { name: "留学支援・国際交流センター", yomi: "りゅうがくしえんこくさいこうりゅうせんたー", building: "23号館", floor: "2F", buildingId: "B-04", campus: O },
  { name: "基礎英語教育センター／講義室", yomi: "きそえいごきょういくせんたーこうぎしつ", building: "23号館", floor: "2・3F", buildingId: "B-04", campus: O },
  { name: "数理工教育研究センター／講義室", yomi: "すうりこうきょういくけんきゅうせんたーこうぎしつ", building: "23号館", floor: "4・5F", buildingId: "B-04", campus: O },
  { name: "Challenge Lab", yomi: "ちゃれんじらぼ", building: "26号館", floor: "", buildingId: "B-21", campus: O },
  { name: "Yショップ アクア店", yomi: "わいしょっぷあくあてん", building: "27号館", floor: "", buildingId: "B-22", campus: O },
  { name: "国際高等専門学校", yomi: "こくさいこうとうせんもんがっこう", building: "31号館", floor: "1F・4F", buildingId: "B-08", campus: O },
  { name: "AIラボ", yomi: "えーあいらぼ", building: "31号館", floor: "2F", buildingId: "B-08", campus: O },
  // 公式サイトでは一行にまとめて書いてあるもの。探しやすいよう一つずつに分ける
  { name: "i2lab", yomi: "あいつーらぼ", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "AI Dream Factory", yomi: "えーあいどりーむふぁくとりー", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "ロボティクスラボ", yomi: "ろぼてぃくすらぼ", building: "31号館", floor: "", buildingId: "B-08", campus: O },
  { name: "情報技術AI研究所", yomi: "じょうほうぎじゅつえーあいけんきゅうじょ", building: "31号館", floor: "3F", buildingId: "B-08", campus: O },
  { name: "カウンセリングセンター", yomi: "かうんせりんぐせんたー", building: "36号館", floor: "", buildingId: "B-38", campus: O },
  { name: "先端半導体教育研究センター", yomi: "せんたんはんどうたいきょういくけんきゅうせんたー", building: "40号館", floor: "", buildingId: "B-27", campus: O },
  { name: "プロジェクト教育センター・夢考房（夢考房41）", yomi: "ぷろじぇくときょういくせんたーゆめこうぼう", building: "41号館", floor: "", buildingId: "B-09", campus: O },
  { name: "心理科学研究所／臨床心理センター", yomi: "しんりかがくけんきゅうじょりんしょうしんりせんたー", building: "43号館", floor: "", buildingId: "B-26", campus: O },

  /* やつかほリサーチキャンパス（この地図の外） */
  { name: "人間情報システム研究所", yomi: "にんげんじょうほうしすてむけんきゅうじょ", building: "60号館", floor: "", buildingId: null, campus: Y },
  { name: "材料システム研究所", yomi: "ざいりょうしすてむけんきゅうじょ", building: "61号館", floor: "", buildingId: null, campus: Y },
  { name: "高信頼理工学研究センター", yomi: "こうしんらいりこうがくけんきゅうせんたー", building: "61号館", floor: "", buildingId: null, campus: Y },
  { name: "先端材料創製技術研究所", yomi: "せんたんざいりょうそうせいぎじゅつけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "医工融合技術研究所", yomi: "いこうゆうごうぎじゅつけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "生活環境研究所", yomi: "せいかつかんきょうけんきゅうじょ", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "Restaurant ENERGY（エナジー）", yomi: "れすとらんえなじー", building: "62号館", floor: "", buildingId: null, campus: Y },
  { name: "ゲノム生物工学研究所", yomi: "げのむせいぶつこうがくけんきゅうじょ", building: "63号館", floor: "", buildingId: null, campus: Y },
  { name: "高信頼理工学研究センター", yomi: "こうしんらいりこうがくけんきゅうせんたー", building: "64号館", floor: "", buildingId: null, campus: Y },
  { name: "八束穂事務室", yomi: "やつかほじむしつ", building: "65号館", floor: "", buildingId: null, campus: Y },
  { name: "情報技術AI研究所", yomi: "じょうほうぎじゅつえーあいけんきゅうじょ", building: "67号館", floor: "", buildingId: null, campus: Y },
  { name: "感動デザイン工学研究所", yomi: "かんどうでざいんこうがくけんきゅうじょ", building: "68号館", floor: "", buildingId: null, campus: Y },
  { name: "地域防災環境科学研究所", yomi: "ちいきぼうさいかんきょうかがくけんきゅうじょ", building: "69号館", floor: "", buildingId: null, campus: Y },
  { name: "FMT研究所", yomi: "えふえむてぃーけんきゅうじょ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "航空宇宙工学研究所", yomi: "こうくううちゅうこうがくけんきゅうじょ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "KIT×KAJIMA 3D Printing Lab", yomi: "けーあいてぃーかじますりーでぃーぷりんてぃんぐらぼ", building: "74号館", floor: "", buildingId: null, campus: Y },
  { name: "革新複合材料研究開発センター", yomi: "かくしんふくごうざいりょうけんきゅうかいはつせんたー", building: "75号館", floor: "", buildingId: null, campus: Y },
];

/**
 * 探すときにそろえる形。
 * 全角・半角（ＡＩ と AI）、大文字・小文字、カタカナ・ひらがな、空白の違いを無くす。
 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s+/g, "");
}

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
 * 探す。空ならすべて。どちらも、あいうえお順で返す。
 * 名前・よみ・号館・階のどれかに、入れた言葉が入っていれば当たり。
 * 号館は、元の名前でも付け替えた名前でも当たる。
 */
export function searchFacilities(
  query: string,
  list: readonly Facility[] = FACILITIES,
  names: Renames = {},
): Facility[] {
  const q = normalize(query);
  const hits = q
    ? list.filter((f) =>
        normalize(
          `${f.name} ${f.yomi} ${f.building} ${renamedOf(f, names)} ${f.floor} ${floorJa(f.floor)}`,
        ).includes(q),
      )
    : [...list];
  return hits.sort(byYomi);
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
export function facilityHits(query: string, limit = 8, names: Renames = {}): SearchHit[] {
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
    const named = [rank(f.name), rank(f.yomi)].filter((r) => r >= 0);
    const mine = renamedOf(f, names);
    const inBuilding = rank(f.building) >= 0 || (mine !== "" && rank(mine) >= 0);
    const score = named.length ? Math.min(...named) : inBuilding ? 3 : -1;
    if (score >= 0) found.push({ f, buildingId: f.buildingId, score });
  }
  return found
    .sort((a, b) => a.score - b.score || byYomi(a.f, b.f))
    .slice(0, limit)
    .map(({ f, buildingId, score }) => ({
      buildingId,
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
