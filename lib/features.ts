/**
 * 地図データの型定義。
 *
 * public/data/ の地図データ（建物・出入口・接続・部屋）の形をここで決める。
 * 作図用の道具（下書きの保存や番号の採番など）は公開版には入れていない。
 */

import type { Feature, Point } from "geojson";

/**
 * 場所の種別。
 * 号館だけでなく、屋外設備（グラウンド・駐輪場）も目的地になりうるため分類する。
 */
export type Category = "hall" | "facility" | "outdoor" | "other";

/** 種別ごとの枠線の色。地図の名札のふちに使う */
const CATEGORIES: { id: Category; lineColor: string }[] = [
  { id: "hall", lineColor: "#475569" },
  { id: "facility", lineColor: "#059669" },
  { id: "outdoor", lineColor: "#0284c7" },
  { id: "other", lineColor: "#475569" },
];

export function categoryOf(c: Category) {
  return CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[3];
}

export type BuildingProps = {
  /** 仮ID。作図順に自動採番される（B-01, B-02, ...）。名前が判明しても変更しない */
  tempId: string;
  /** 種別。号館・施設・屋外・その他 */
  category: Category;
  /** 号館番号。号館のときだけ使う。現地の看板を確認してから入れる。例: "23" */
  code: string;
  /** 名称。例: "23号館" "図書館" "第2グラウンド" "自転車小屋（東）" */
  name: string;
  /** 階数。分かる範囲で。0 は未確認。屋外では使わない */
  floors: number;
  /** メモ（現地確認時の気づきなど） */
  note: string;
};

export type CampusProps = {
  name: string;
};

/** 接続（通路）の種別 */
export type PathKind = "main" | "normal" | "narrow" | "stairs";

/* ---------------- チェックポイント ---------------- */

/**
 * 到着判定・経路の目印に使う点。
 *
 * 屋内測位が無いので「建物に着いたか」を面で判定するのは精度が足りない。
 * 出入口に半径付きの点を置き、そこに入ったら到着とみなす。
 */
export type CheckpointKind = "entrance" | "gate" | "waypoint";

export type CheckpointProps = {
  /** チェックポイントID。C-01, C-02, ... */
  id: string;
  kind: CheckpointKind;
  /** 表示名。例: "23号館 南口" */
  name: string;
  /** 到着判定の対象となる場所の tempId。空なら判定に使わない */
  linkedTo: string;
  /** この距離（m）以内に入ったら到着とみなす */
  radius: number;
  note: string;

  /**
   * 階層の深さ。
   * 1 = 外から直接入れる（門・建物の入口・屋外の分岐点）
   * 2以上 = 親を通らないと入れない（建物の中など）
   */
  level: number;

  /**
   * 親のチェックポイントID。
   *
   * **このうち「どれか1つ」を通れば入れる（OR条件）。**
   * 例：23号館に南口と北口があるなら、中の場所の親は2つ。
   *     どちらの入口から入っても到達できる。
   *
   * level 1 では空。level 2以上で空だと、どこからも入れない状態になる。
   */
  parents: string[];
};

export type CheckpointFeature = Feature<Point, CheckpointProps>;

/* ---------------- 部屋（建物の中身） ---------------- */

/**
 * 建物の中の部屋。
 *
 * 経路案内は建物の入口までなので、部屋に座標は要らない。
 * 「どの建物の何階にあるか」だけ分かれば
 * 「302 は 3階です」と案内の最後に出せる。
 */
export type RoomCategory = "class" | "lab" | "office" | "facility" | "other";

export type Room = {
  /** 部屋ID。R-001, R-002, ... */
  id: string;
  /** どの建物か。BuildingProps.tempId */
  buildingId: string;
  /** 部屋番号。例: "302"。番号が無い部屋は空でよい */
  code: string;
  /** 名称。例: "情報演習室"。番号だけなら空でよい */
  name: string;
  /** 階。地下は負の数（B1 = -1）。0 は未確認 */
  floor: number;
  category: RoomCategory;
  /** 補足。「南口から入って正面の階段」など案内の最後に出す */
  hint: string;
};

/* ---------------- 接続（経路グラフの辺） ---------------- */

/**
 * チェックポイントどうしの接続。
 *
 * 経路探索はこの接続の上だけを通る。接続していない区間は通れない。
 * 線の形はチェックポイントの座標から毎回作るので、点を動かしても線がずれない。
 */
export type LinkProps = {
  /** 接続ID。L-01, L-02, ... */
  id: string;
  /** つなぐチェックポイントのID */
  from: string;
  to: string;
  kind: PathKind;
  /** 屋根があるか */
  roofed: boolean;
  /** 案内に使ってよいか。false なら経路探索のグラフに入らない */
  enabled: boolean;
  note: string;
};
