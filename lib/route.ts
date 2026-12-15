/**
 * 経路探索。
 *
 * チェックポイントを節点、接続を辺とするグラフで、いちばん短い道すじを探す。
 *
 * 案内で使っているのは findBestPath（ダイクストラ）。建物には出入口が
 * いくつもあるので、出発側の出入口すべてから同時に広げて、目的側で最初に
 * 着いた出入口を選ぶ。最初に使っていた A*（一対一の探し方）は、
 * 答え合わせ用として tests/route.test.ts に移した。
 *
 * いまは節点 5,169・辺 5,442（2026-12-15 時点の public/data）。
 * この大きさなら、外部ライブラリを使わず自前で持てる。
 * 依存が減るぶん、型の食い違いやビルドの失敗も起きない。
 *
 * ※ 描き足せば増える数なので、目安として書いてある。
 *   コードのどこも、この数には頼っていない。
 */

import type { Position } from "geojson";
import type { AppData } from "./appdata";
import { metersBetween } from "./geo";
import type { CheckpointFeature } from "./features";

export type Graph = {
  pos: Map<string, Position>;
  /** 節点ID → [相手のID, コスト, 実距離(m)][] */
  adj: Map<string, { to: string; cost: number; meters: number }[]>;
  cp: Map<string, CheckpointFeature>;
};

/**
 * 経路の網を組む。
 *
 * outdoorOnly を立てると、建物の中の点（レベル2以上）を外して組む。
 * 「中を通らない道すじ」を出すために使う。中を通れないぶん遠回りになり、
 * 行き先によっては道が無くなる（実測で 409 通り中 83 通りは出せない）。
 */
export function buildGraph(data: AppData, opts?: { outdoorOnly?: boolean }): Graph {
  const all = data.checkpoints.features as CheckpointFeature[];
  const cps = opts?.outdoorOnly ? all.filter((c) => c.properties.level < 2) : all;
  const pos = new Map<string, Position>();
  const cp = new Map<string, CheckpointFeature>();
  for (const c of cps) {
    pos.set(c.properties.id, c.geometry.coordinates);
    cp.set(c.properties.id, c);
  }

  const adj = new Map<string, { to: string; cost: number; meters: number }[]>();
  const add = (a: string, b: string, cost: number, meters: number) => {
    const list = adj.get(a);
    if (list) list.push({ to: b, cost, meters });
    else adj.set(a, [{ to: b, cost, meters }]);
  };

  for (const l of data.links) {
    if (!l.enabled) continue; // 案内に使わない区間は入れない
    const a = pos.get(l.from);
    const b = pos.get(l.to);
    if (!a || !b) continue;
    const m = metersBetween(a, b);
    // いちばん短い距離で行ける経路を出す。
    // 種別ごとの重みはデータに持っているが、探索では使わない
    // （使うと「少し遠回りでも大通り」になり、最短ではなくなる）。
    add(l.from, l.to, m, m);
    add(l.to, l.from, m, m);
  }

  /*
   * 親子関係は、歩ける道として足さない。
   *
   * 親子は「どの入口から入れるか」の指定であって、道ではない。
   * 実際、親子の組 1380 本のうち線が引いてあるのは 29 本だけで、
   * 距離は中央値 47m・最長 141m ある。
   *
   * これを直線の辺として入れていたため、建物の中の点から
   * 遠くの入口へ 77m まっすぐ飛ぶ、といった道すじが選ばれていた。
   * 画面では「途中が飛ばされた」ように見える。
   *
   * 歩ける道は、引いてある接続だけ。親子はそちらで表す。
   * 5,169 点すべてが接続だけでひと続きになっていることは確かめてある（tests/route.test.ts）。
   */

  return { pos, adj, cp };
}

/** 指定した位置にいちばん近い節点。maxMeters より遠ければ null */
export function nearestNode(
  graph: Graph,
  at: Position,
  maxMeters = 50,
): { id: string; meters: number } | null {
  let best: string | null = null;
  let bestD = maxMeters;
  for (const [id, p] of graph.pos) {
    const d = metersBetween(at, p);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best ? { id: best, meters: bestD } : null;
}

/**
 * 出入口が複数あるとき、いちばん短くなる組み合わせを選ぶ。
 *
 * ■ なぜ要るか
 *   建物には出入口がいくつもある。直線でいちばん近い出入口が、
 *   道なりでも近いとはかぎらない。壁や建物を回り込むと、
 *   遠く見えた出入口のほうが早く着くことがある。
 *   直線で決め打つと、そこで最短を取り逃す。
 *
 * ■ 進め方
 *   出発側の出入口すべてを距離0として同時に広げる（多点始点）。
 *   近い順に一つずつ確定させ、目的側の出入口のどれかを
 *   確定させたところで止める。近い順に確定するので、
 *   最初に確定した目的側の出入口が、そのままいちばん近いものになる。
 *   出入口の数が増えても探索は一度で済む。
 *
 *   推定値を使わない素直な広げ方（ダイクストラ）にしている。
 *   行き先が複数あると、推定値の置き方が難しくなるため。
 *
 * ■ 速さ（2026-09-11 に直した）
 *   前は、次に確定させる点を「候補を毎回ぜんぶ見比べて」選び、
 *   目的地に着いたあとも網の端まで広げきっていた。
 *   648点の網ではそれで差が出なかったが、いまは 5,000点を超える。
 *   目的地を押したときの画面の組み直しの中でこれが走り、
 *   スマホ相当の速さで一回 30ms ほど、画面が止まっていた。
 *
 *   いまは候補を下の MinHeap に積んで小さい順に取り出し、着いたら止める。
 *   本物の地図データで 600通り（中を通る網・外だけの網 各300）比べて、
 *   距離も道すじもすべて前と同じ。平均で 4〜5倍速い。
 */
export function findBestPath(
  graph: Graph,
  fromIds: string[],
  toIds: string[],
): { path: string[]; meters: number } | null {
  const starts = fromIds.filter((id) => graph.pos.has(id));
  const goals = new Set(toIds.filter((id) => graph.pos.has(id)));
  if (starts.length === 0 || goals.size === 0) return null;

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const done = new Set<string>();
  const heap = new MinHeap();
  for (const s of starts) {
    dist.set(s, 0);
    heap.push(0, s);
  }

  let best: string | null = null;
  while (heap.size > 0) {
    const curD = heap.topKey();
    const cur = heap.pop();
    // 距離を縮めるたびに積み直しているので、同じ点が何度も出てくる。確定済みなら捨てる
    if (done.has(cur)) continue;
    done.add(cur);

    // 近い順に確定するので、最初に確定した目的側の出入口がいちばん近い
    if (goals.has(cur)) {
      best = cur;
      break;
    }

    for (const e of graph.adj.get(cur) ?? []) {
      if (done.has(e.to)) continue;
      const nd = curD + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, cur);
        heap.push(nd, e.to);
      }
    }
  }
  if (!best) return null;

  const path = [best];
  let cur = best;
  for (;;) {
    const p = prev.get(cur);
    if (!p) break;
    path.unshift(p);
    cur = p;
  }
  return { path, meters: dist.get(best) ?? 0 };
}

/**
 * 小さい順に取り出す山（二分ヒープ）。findBestPath の候補置き場。
 *
 * 距離を縮めた点は、古いものを消さずに新しく積む。
 * 山の途中から探して消すより、積んで、取り出したときに捨てるほうが速い。
 */
class MinHeap {
  private keys: number[] = [];
  private vals: string[] = [];

  get size(): number {
    return this.keys.length;
  }

  /** いちばん小さい距離。空のときに呼ばないこと */
  topKey(): number {
    return this.keys[0];
  }

  push(key: number, val: string): void {
    const k = this.keys;
    const v = this.vals;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }

  /** いちばん小さいものを取り出す。空のときに呼ばないこと */
  pop(): string {
    const k = this.keys;
    const v = this.vals;
    const top = v[0];
    const lastK = k.pop()!;
    const lastV = v.pop()!;
    const n = k.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && k[r] < k[l] ? r : l;
        if (k[c] >= lastK) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = lastK;
      v[i] = lastV;
    }
    return top;
  }
}
