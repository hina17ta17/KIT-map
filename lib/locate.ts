/**
 * 現在地と向きを、なめらかに・正確に出すための計算。
 *
 * 画面（React）からは切り離してある。センサーの値を流し込むと、
 * いまの位置・誤差・向きを返す。地図の上の点を毎コマ動かすのは
 * components/LiveMarker.tsx、GPS とセンサーをつなぐのは components/Guide.tsx。
 *
 * ■ 位置：GPS ＋ 歩数（加速度）
 *   GPS はだいたい1秒に1回しか届かず、届くたびに数メートル揺れる。
 *   ・カルマンフィルタ（誤差の大きさで重みを決めて、前の位置と混ぜる）でならす。
 *     誤差の小さい GPS ほど強く信じ、大きいものは少しだけ動かす。
 *     前は「前より精度が良いものだけ使う（15秒たてば入れかえ）」だったので、
 *     歩いていて誤差が少し悪くなっただけで、点が最大15秒止まっていた。
 *   ・加速度から歩数を数え、一歩ごとに向いている方へ少し進める（歩行者の推測航法）。
 *     GPS が届くあいだの1秒も点が進むので、カクカクしない。ずれは次の GPS が直す。
 *   ・揺れていない（止まっている）と分かるときは、GPS の揺れをほとんど受け取らない。
 *   ・ありえない飛び（屋内やビルの谷間の外れ値）は、続かないかぎり捨てる。
 *
 * ■ 向き：方位磁針
 *   ・アンドロイドは3方向の傾き（alpha・beta・gamma）から計算する。
 *     スマホを平らに持っても、立てて持っても、前を向いた方角が出る。
 *     前は alpha だけを見ていたので、立てて持つと大きくずれた。
 *   ・アンドロイドの方位磁針は「磁石の北」が基準。金沢では地図の北より
 *     約8度西にずれているので、そのぶん直す。iPhone はそのまま使う。
 *   ・細かい震えは、時間に合わせてならす（速く回したときは素直についてくる）。
 *   ・方位磁針が使えないときは、GPS の進む向き → 動いてきた向きの順で代わりに使う。
 *     どれも無くなっても、最後に分かった向きを出し続ける。
 */

import type { Position } from "geojson";

const M_PER_DEG_LAT = 111_320;
const RAD = Math.PI / 180;

/**
 * 磁石の北と地図の北のずれ（度。東がプラス）。
 *
 * 金沢（扇が丘）では、磁石の北は地図の北より約8度西を指す（国土地理院の地磁気の値）。
 * アンドロイドの方位磁針は磁石の北が基準なので、この値を足して地図の北に合わせる。
 */
export const DECLINATION_DEG = -8;

/** 一歩で進む長さ（メートル）。大人が普通に歩いたときの目安 */
export const STEP_M = 0.65;

/** 0〜360 に収める */
export function normDeg(a: number): number {
  const r = a % 360;
  return r < 0 ? r + 360 : r;
}

/** a から b へ、近い回りで何度か（-180〜180） */
export function angleDelta(a: number, b: number): number {
  return ((((b - a) % 360) + 540) % 360) - 180;
}

/** a を b へ、k（0〜1）だけ近づける。350度 → 10度 は 0度をまたいで回る */
export function easeAngle(a: number, b: number, k: number): number {
  return normDeg(a + angleDelta(a, b) * k);
}

/** 2点の方位（度・北が0・時計回り） */
export function bearingDeg(a: Position, b: Position): number {
  const lat = ((a[1] + b[1]) / 2) * RAD;
  const dx = (b[0] - a[0]) * Math.cos(lat);
  const dy = b[1] - a[1];
  return normDeg(Math.atan2(dx, dy) / RAD);
}

/** 2点間の距離（メートル）。構内なら平面で十分 */
export function meters(a: Position, b: Position): number {
  const lat = ((a[1] + b[1]) / 2) * RAD;
  return Math.hypot((a[0] - b[0]) * M_PER_DEG_LAT * Math.cos(lat), (a[1] - b[1]) * M_PER_DEG_LAT);
}

/** 点を、方位 deg の向きへ m メートル動かす */
export function moveBy(p: Position, deg: number, m: number): Position {
  const lat = p[1] * RAD;
  return [
    p[0] + (Math.sin(deg * RAD) * m) / (M_PER_DEG_LAT * Math.cos(lat)),
    p[1] + (Math.cos(deg * RAD) * m) / M_PER_DEG_LAT,
  ];
}

/**
 * 端末の傾き（alpha・beta・gamma）から、前を向いている方角を出す。
 *
 * 端末の「上の辺の向き」と「背面の向き」を、それぞれ地面に平らに映して足す。
 *   ・平らに持つと、背面は真下を向くので消え、上の辺の向きが残る
 *   ・立てて持つと、上の辺は空を向くので消え、背面（カメラの向き）が残る
 * どちらの持ち方でも、画面を見ている人の前の方角になる。
 * alpha だけを使うと、立てて持ったときに大きくずれる。
 *
 * 返すのは「磁石の北」からの角度（度・時計回り）。分からなければ null。
 */
export function headingFromEuler(alpha: number, beta: number, gamma: number): number | null {
  const a = alpha * RAD;
  const b = beta * RAD;
  const g = gamma * RAD;
  const cA = Math.cos(a), sA = Math.sin(a);
  const cB = Math.cos(b), sB = Math.sin(b);
  const cG = Math.cos(g), sG = Math.sin(g);
  // 端末の向きを、東・北・上の向きに直す表（DeviceOrientation の決まりの回転）
  const m12 = -cB * sA; // 上の辺 → 東
  const m22 = cA * cB; // 上の辺 → 北
  const m13 = cG * sA * sB + cA * sG; // 画面の表 → 東
  const m23 = sA * sG - cA * cG * sB; // 画面の表 → 北
  // 上の辺 ＋ 背面（画面の表の反対）
  const east = m12 - m13;
  const north = m22 - m23;
  if (Math.hypot(east, north) < 0.2) return null;
  return normDeg(Math.atan2(east, north) / RAD);
}

/* ---------------- 歩数（加速度） ---------------- */

/**
 * 加速度から一歩を数え、止まっているかを見分ける。
 *
 * 重力を含んだ加速度の大きさは、止まっていれば約 9.8 でほとんど動かない。
 * 歩くと一歩ごとに上下し、山を1つ作る。谷を通ってから山を越えたら一歩と数える。
 */
export class StepDetector {
  private lp = 9.8;
  private mean = 9.8;
  private varc = 0;
  private armed = false;
  private lastStep = -Infinity;
  private lastT = -Infinity;
  /** 止まっているか */
  still = false;

  /** 1回ぶんの値を入れる。一歩と数えたら true */
  push(mag: number, t: number): boolean {
    if (!Number.isFinite(mag)) return false;
    const dt = Math.min(0.2, Math.max(0.001, (t - this.lastT) / 1000));
    this.lastT = t;
    // 細かいふるえをならす（約0.05秒）と、ゆっくりした平均（約2秒）
    this.lp += (mag - this.lp) * (1 - Math.exp(-dt / 0.05));
    const km = 1 - Math.exp(-dt / 2);
    this.mean += (mag - this.mean) * km;
    this.varc += ((mag - this.mean) ** 2 - this.varc) * (1 - Math.exp(-dt / 0.6));

    let step = false;
    if (this.lp < this.mean - 0.35) this.armed = true;
    if (this.armed && this.lp > this.mean + 0.9 && t - this.lastStep > 280) {
      step = true;
      this.armed = false;
      this.lastStep = t;
    }

    if (step || this.varc > 0.35) this.still = false;
    else if (this.varc < 0.05 && t - this.lastStep > 2500) this.still = true;
    return step;
  }
}

/* ---------------- 位置と向き ---------------- */

export type FixIn = {
  lon: number;
  lat: number;
  /** 誤差（メートル） */
  acc: number;
  /** 時刻（ミリ秒） */
  t: number;
  /** 速さ（m/s）。分からなければ null */
  speed?: number | null;
  /** GPS の進む向き（度）。分からなければ null */
  course?: number | null;
};

export type Estimate = {
  pos: Position;
  /** ならしたあとの誤差（メートル） */
  accuracy: number;
  /** 最後に届いた GPS の誤差（メートル）。点の濃さに使う */
  rawAccuracy: number;
};

/** 方位磁針の値が、これより古ければ使わない（ミリ秒） */
const COMPASS_FRESH = 1500;
/** GPS の進む向きを使ってよい時間（ミリ秒） */
const COURSE_FRESH = 5000;

export class Locator {
  private x: Position | null = null;
  /** 位置の誤差の2乗（m²） */
  private v = 0;
  private t = 0;
  private rawAcc = Infinity;
  private misses = 0;

  private steps = new StepDetector();
  private motionSeen = false;

  private compass: number | null = null;
  private compassAt = -Infinity;
  private compassAcc: number | null = null;
  private course: number | null = null;
  private courseAt = -Infinity;
  private trail: { pos: Position; t: number }[] = [];
  private moveDir: number | null = null;
  private last: number | null = null;

  private subs = new Set<() => void>();

  /** 変わったら呼んでもらう。戻り値で外す */
  subscribe(fn: () => void): () => void {
    this.subs.add(fn);
    return () => {
      this.subs.delete(fn);
    };
  }

  private emit() {
    for (const fn of this.subs) fn();
  }

  /** 位置を忘れる（現在地をやめたとき）。向きのセンサーはそのまま */
  reset() {
    this.x = null;
    this.v = 0;
    this.rawAcc = Infinity;
    this.misses = 0;
    this.trail = [];
    this.moveDir = null;
    this.course = null;
    this.emit();
  }

  /**
   * 時間が経ったぶん、位置の誤差を広げる（そのあいだに動いたかもしれないので）。
   * 止まっていると分かっていれば、ほとんど広げない。
   */
  private predict(t: number) {
    const dt = Math.max(0, (t - this.t) / 1000);
    this.t = Math.max(this.t, t);
    // 1秒あたりに広げる量（m²）。歩数で進めている間は、そのぶん小さくてよい
    const q = this.motionSeen ? (this.steps.still ? 0.03 : 1.5) : 3;
    this.v += dt * q;
  }

  /** GPS の位置を入れる */
  feedFix(f: FixIn) {
    if (!Number.isFinite(f.lon) || !Number.isFinite(f.lat) || !(f.acc > 0)) return;
    const z: Position = [f.lon, f.lat];
    this.rawAcc = f.acc;
    if (f.course != null && Number.isFinite(f.course) && (f.speed ?? 0) > 0.8) {
      this.course = normDeg(f.course);
      this.courseAt = f.t;
    }
    if (!this.x) {
      this.x = z;
      this.v = f.acc * f.acc;
      this.t = f.t;
      this.pushTrail(f.t);
      this.emit();
      return;
    }
    this.predict(f.t);

    // 外れ値。いまの見込みから、誤差を考えてもありえないほど遠い
    const d = meters(this.x, z);
    const gate = 3 * Math.sqrt(this.v + f.acc * f.acc) + 10;
    if (d > gate) {
      this.misses++;
      // 3回続いたら、こちらの見込みのほうが古い。素直に移る
      if (this.misses < 3) return;
      this.x = z;
      this.v = f.acc * f.acc;
      this.misses = 0;
      this.trail = [];
      this.pushTrail(f.t);
      this.emit();
      return;
    }
    this.misses = 0;

    // 止まっているあいだは、GPS の揺れを弱く受け取る（精度が上がったときは別）
    let r = f.acc * f.acc;
    if (this.steps.still && f.acc * f.acc >= this.v) r *= 6;

    const k = this.v / (this.v + r);
    this.x = [this.x[0] + (z[0] - this.x[0]) * k, this.x[1] + (z[1] - this.x[1]) * k];
    this.v = (1 - k) * this.v;
    this.pushTrail(f.t);
    this.emit();
  }

  /** 動いてきた向き。10秒以内に4m以上動いていれば、その向き */
  private pushTrail(t: number) {
    if (!this.x) return;
    this.trail.push({ pos: this.x, t });
    while (this.trail.length && t - this.trail[0].t > 10_000) this.trail.shift();
    const from = this.trail[0]?.pos;
    if (from && meters(from, this.x) >= 4) this.moveDir = bearingDeg(from, this.x);
  }

  /**
   * 加速度（重力を含む）を入れる。一歩と数えたら、向いている方へ進める。
   * 向きが分からないときは進めない（間違った方へ進めるより、GPS を待つ）。
   */
  feedMotion(ax: number, ay: number, az: number, t: number) {
    this.motionSeen = true;
    const step = this.steps.push(Math.hypot(ax, ay, az), t);
    if (!step || !this.x) return;
    const h = this.heading(t);
    if (h == null) return;
    this.predict(t);
    this.x = moveBy(this.x, h, STEP_M);
    // 一歩の長さも向きも、少しは外れる
    this.v += 0.3;
    this.emit();
  }

  /**
   * 方位磁針の値を入れる。
   * @param deg 地図の北からの角度（度）。磁石の北のときは呼ぶ側で直しておく
   * @param accDeg 方位磁針の誤差（度）。分からなければ null
   */
  feedCompass(deg: number, accDeg: number | null, t: number) {
    if (!Number.isFinite(deg)) return;
    const dt = Math.min(0.5, Math.max(0, (t - this.compassAt) / 1000));
    if (this.compass == null || dt >= 0.5) {
      this.compass = normDeg(deg);
    } else {
      // 細かい震えはならす。大きく回したときは速くついていく
      const big = Math.abs(angleDelta(this.compass, deg)) > 25;
      const tau = big ? 0.05 : 0.12;
      this.compass = easeAngle(this.compass, deg, 1 - Math.exp(-dt / tau));
    }
    this.compassAt = t;
    this.compassAcc = accDeg != null && Number.isFinite(accDeg) && accDeg >= 0 ? accDeg : null;
    this.emit();
  }

  /** いまの位置。まだ無ければ null */
  estimate(): Estimate | null {
    if (!this.x) return null;
    return { pos: this.x, accuracy: Math.max(2, Math.sqrt(this.v)), rawAccuracy: this.rawAcc };
  }

  /**
   * いまの向き（度）。方位磁針 → GPS の進む向き → 動いてきた向き → 最後に分かった向き。
   * 一度も分かっていなければ null。
   */
  heading(t: number = Date.now()): number | null {
    let h: number | null = null;
    if (this.compass != null && t - this.compassAt < COMPASS_FRESH) h = this.compass;
    else if (this.course != null && t - this.courseAt < COURSE_FRESH) h = this.course;
    else if (this.moveDir != null) h = this.moveDir;
    if (h != null) this.last = h;
    return this.last;
  }

  /**
   * 向きの扇の半分の開き（度）。向きが怪しいほど広く出す。
   * 方位磁針が誤差を教えてくれる端末（iPhone）はその値、そうでなければ決まった幅。
   */
  headingSpread(t: number = Date.now()): number {
    if (this.compass != null && t - this.compassAt < COMPASS_FRESH) {
      return Math.min(60, Math.max(18, this.compassAcc ?? 24));
    }
    return 40;
  }

  /** 止まっているか（加速度で分かるときだけ true になりうる） */
  isStill(): boolean {
    return this.motionSeen && this.steps.still;
  }
}
