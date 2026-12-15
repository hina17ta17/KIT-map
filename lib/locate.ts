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
 * ■ 向き：方位磁針 ＋ 回転の速さ（ジャイロ）
 *   ・方位磁針は向きそのものが分かるが、細かく震え、ならすと遅れる。
 *     ジャイロは「いま何度/秒で回っているか」を遅れなく出すが、足していくと少しずつずれる。
 *     そこで、短い時間はジャイロで回し、長い目では方位磁針へゆっくり引き戻す（相補フィルタ）。
 *     速く回してもすぐついてきて、止めればぴたりと止まる。
 *   ・止まっているときは方位磁針をもっと長く平均して、扇を揺らさない。
 *   ・ジャイロでは回っていないのに方位磁針だけが大きく動いたら、磁石の狂い（鉄・机の近く）と
 *     みなして、しばらく方位磁針を信じない。狂いが続くときは画面で「8の字に回す」を案内する。
 *   ・描くときは、回っている速さぶんだけ少し先回りする（センサーから画面までの遅れを消す）。
 *   ・画面を横にしているときは、そのぶん向きを足す（横向きで90度ずれないように）。
 *   ・アンドロイドは3方向の傾き（alpha・beta・gamma）から計算する。
 *     スマホを平らに持っても、立てて持っても、前を向いた方角が出る。
 *     前は alpha だけを見ていたので、立てて持つと大きくずれた。
 *   ・アンドロイドの方位磁針は「磁石の北」が基準。金沢では地図の北より
 *     約8度西にずれているので、そのぶん直す。iPhone はそのまま使う。
 *   ・ジャイロが無い端末では、前と同じく方位磁針を時間に合わせてならす。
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
 * 画面を横にしているときは、画面の上（screenDeg 回したぶん）を「上の辺」として扱う。
 * screenDeg は screen.orientation.angle（0・90・180・270）。
 *
 * 返すのは「磁石の北」からの角度（度・時計回り）。分からなければ null。
 */
export function headingFromEuler(
  alpha: number,
  beta: number,
  gamma: number,
  screenDeg = 0,
): number | null {
  const a = alpha * RAD;
  const b = beta * RAD;
  const g = gamma * RAD;
  const cA = Math.cos(a), sA = Math.sin(a);
  const cB = Math.cos(b), sB = Math.sin(b);
  const cG = Math.cos(g), sG = Math.sin(g);
  // 端末の向きを、東・北・上の向きに直す表（DeviceOrientation の決まりの回転）
  const m11 = cA * cG - sA * sB * sG; // 右の辺 → 東
  const m21 = cG * sA + cA * sB * sG; // 右の辺 → 北
  const m12 = -cB * sA; // 上の辺 → 東
  const m22 = cA * cB; // 上の辺 → 北
  const m13 = cG * sA * sB + cA * sG; // 画面の表 → 東
  const m23 = sA * sG - cA * cG * sB; // 画面の表 → 北
  // 画面の上。縦なら上の辺、左へ倒して横にしたら（90）右の辺
  const sc = Math.cos(screenDeg * RAD);
  const ss = Math.sin(screenDeg * RAD);
  // 画面の上 ＋ 背面（画面の表の反対）
  const east = sc * m12 + ss * m11 - m13;
  const north = sc * m22 + ss * m21 - m23;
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
/** ジャイロの値が、これより古ければ「ジャイロ無し」として扱う（ミリ秒） */
const GYRO_FRESH = 400;
/**
 * ジャイロがあるとき、方位磁針へ引き戻す速さ（秒）。
 * 速く回したときの追従はジャイロがするので、引き戻しはゆっくりでよい。
 * ゆっくりなほど方位磁針の震えが平均されて消える。
 */
const PULL_TAU = 0.8;
/** 止まっているときの引き戻し（秒）。もっと長く平均して、扇を揺らさない */
const PULL_TAU_STILL = 2.5;
/** 方位磁針を疑っているあいだの引き戻し（秒）。ほとんど引っぱられない */
const PULL_TAU_DOUBT = 30;
/** ジャイロの見込みと方位磁針がこれ以上食い違ったら、磁石の狂いを疑う（度） */
const DOUBT_DEG = 25;
/** 食い違いがこれだけ続いたら、ジャイロのほうがずれたとみなして方位磁針へ戻る（ミリ秒） */
const DOUBT_GIVE_UP = 4000;
/** 描くときの先回り（秒）。センサーから画面に出るまでの遅れぶん */
const LEAD_S = 0.05;
/** 回っていないとみなす速さ（度/秒） */
const STILL_RATE = 3;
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

  /** いまの向きの見込み（度）。方位磁針とジャイロを合わせたもの */
  private compass: number | null = null;
  private compassAt = -Infinity;
  private compassAcc: number | null = null;
  /** 端末の傾き（度）。ジャイロの回転を「水平にどれだけ回ったか」に直すのに使う */
  private tiltBeta = 0;
  private tiltGamma = 0;
  /** 水平に回っている速さ（度/秒・時計回りが正） */
  private gyroRate = 0;
  private gyroAt = -Infinity;
  /** ジャイロが当てにならないと分かった（何度学び直しても合わない端末） */
  private gyroOff = false;
  private gyroGiveUps = 0;
  /**
   * ジャイロの軸の並びと向き（学んだもの）。まだ分からなければ -1。
   * 0・1 は決まり（alpha が z 軸）の並びで符号が逆・同じ、2・3 はクロームの並び（alpha が x 軸）。
   */
  private gyroMap = -1;
  /** 並びを学ぶための足し合わせ。候補ごとに、窓の中で回ったと見込む角度 */
  private calSum = [0, 0, 0, 0];
  private calCompass = 0;
  private calStart = -Infinity;
  private calPrev: number | null = null;
  private calVotes: number[] = [];
  private gyroLastAt = -Infinity;
  /**
   * 最後に届いた方位磁針の値と、そこへ寄せる速さ（秒）。
   * 端末を止めると、ブラウザは値が変わらないので合図を送ってこない。
   * 届いた値へ寄せきる前に合図が止まると、扇が途中で止まったままになる
   * （ヘッドレスのクロームで、回して止めたあと 20度ずれたまま残った）。
   * そこで、合図が来なくても時間に合わせて寄せ続ける。
   */
  private compassTarget: number | null = null;
  private compassTau = 0.12;
  /** 方位磁針を疑い始めた時刻。疑っていなければ null */
  private doubtSince: number | null = null;
  /** 最後に「しばらく疑い続けた」時刻（8の字の案内に使う） */
  private troubleAt = -Infinity;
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
   * 端末の傾きを入れる（DeviceOrientation の beta・gamma）。
   * ジャイロの回転を水平の回転に直すために使う。iPhone でもアンドロイドでも届く。
   */
  feedTilt(beta: number | null, gamma: number | null) {
    if (beta == null || gamma == null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    this.tiltBeta = beta;
    this.tiltGamma = gamma;
  }

  /**
   * ジャイロ（DeviceMotion の rotationRate。度/秒）を入れる。
   *
   * 端末の3つの軸まわりの回転を、いまの傾きから求めた「上」の向きに映すと、
   * 水平にどれだけ回ったかが出る。平らでも、立てて持っても、斜めでも同じ。
   * その分だけ、いまの向きを回す。
   *
   * ■ 軸の並びは端末に学ばせる
   *   rotationRate の alpha・beta・gamma がどの軸かは、ブラウザで違う。
   *   決まりでは alpha が画面に垂直な z 軸だが、クロームは alpha が x 軸・gamma が z 軸で届く
   *   （2026-12-15 にヘッドレスのクロームで確かめた）。iPhone は決まりどおりと言われるが未確認。
   *   決め打ちすると、合わない端末で向きが逆に回ったり止まったりする。
   *   そこで、はじめの何回かの「向きを変えた動き」で、4つの候補（2つの並び × 符号）の
   *   どれが方位磁針の動きと合うかを見て、はっきり合ったものだけを使う。
   *   決まるまでは、ジャイロを使わない（前と同じ動き）。
   */
  feedGyro(rAlpha: number | null, rBeta: number | null, rGamma: number | null, t: number) {
    if (this.gyroOff) return;
    if (rAlpha == null || rBeta == null || rGamma == null) return;
    if (!Number.isFinite(rAlpha) || !Number.isFinite(rBeta) || !Number.isFinite(rGamma)) return;
    const b = this.tiltBeta * RAD;
    const g = this.tiltGamma * RAD;
    // 端末から見た「上」の向き（地面と垂直）。DeviceOrientation の回転の3行目
    const ux = -Math.cos(b) * Math.sin(g);
    const uy = Math.sin(b);
    const uz = Math.cos(b) * Math.cos(g);
    // 上の向きまわりの回転（反時計回りが正）。決まりの並び と クロームの並び
    const spec = rBeta * ux + rGamma * uy + rAlpha * uz;
    const chrome = rAlpha * ux + rBeta * uy + rGamma * uz;
    // 向きは時計回りが正なので、反時計回りの回転は引く
    const cands = [-spec, spec, -chrome, chrome];

    const gap = (t - this.gyroLastAt) / 1000;
    const dt = gap > 0 && gap < 0.25 ? gap : 0;
    this.gyroLastAt = t;
    for (let i = 0; i < 4; i++) this.calSum[i] += cands[i] * dt;

    if (this.gyroMap < 0) return;
    const rate = cands[this.gyroMap];
    this.gyroRate = rate;
    this.gyroAt = t;
    if (this.compass != null && dt > 0 && t - this.compassAt < COMPASS_FRESH) {
      this.compass = normDeg(this.compass + rate * dt);
      this.emit();
    }
  }

  /**
   * 方位磁針の生の値で、ジャイロの並びを学ぶ。
   * 1.5秒以内に 30度以上向きを変えたら、その間に各候補が見込んだ角度と比べる。
   * いちばん合う候補の差が回った角度の 1/4 未満で、次の候補が 6割より外れていれば一票。
   * 同じ候補に二票入ったら決める。
   */
  private learnGyro(raw: number, t: number) {
    if (this.calPrev == null || t - this.calStart > 1500) {
      this.calPrev = raw;
      this.calCompass = 0;
      this.calStart = t;
      this.calSum = [0, 0, 0, 0];
      return;
    }
    this.calCompass += angleDelta(this.calPrev, raw);
    this.calPrev = raw;
    const turned = this.calCompass;
    if (Math.abs(turned) < 30) return;
    const errs = this.calSum.map((v, i) => ({ i, e: Math.abs(v - turned) })).sort((x, y) => x.e - y.e);
    if (errs[0].e < Math.abs(turned) * 0.25 && errs[1].e > Math.abs(turned) * 0.6) {
      this.calVotes.push(errs[0].i);
      const n = this.calVotes.filter((v) => v === errs[0].i).length;
      if (n >= 2) this.gyroMap = errs[0].i;
    }
    // 次の窓へ
    this.calStart = -Infinity;
  }

  /** ジャイロがいま使えるか */
  private gyroFresh(t: number): boolean {
    return !this.gyroOff && t - this.gyroAt < GYRO_FRESH;
  }

  /** 端末が回っていないか（ジャイロが無ければ、歩数の「止まっている」で見る） */
  private notTurning(t: number): boolean {
    if (this.gyroFresh(t)) return Math.abs(this.gyroRate) < STILL_RATE;
    return this.isStill();
  }

  /**
   * 方位磁針の値を入れる。
   * @param deg 地図の北からの角度（度）。磁石の北のときは呼ぶ側で直しておく
   * @param accDeg 方位磁針の誤差（度）。分からなければ null。iPhone は -1 で「直しが要る」
   */
  feedCompass(deg: number, accDeg: number | null, t: number) {
    if (!Number.isFinite(deg)) return;
    const dt = Math.min(0.5, Math.max(0, (t - this.compassAt) / 1000));
    if (this.gyroMap < 0 && !this.gyroOff) this.learnGyro(normDeg(deg), t);
    const badAcc = accDeg != null && Number.isFinite(accDeg) && (accDeg < 0 || accDeg > 45);
    if (badAcc) this.troubleAt = t;

    if (this.compass == null || dt >= 0.5) {
      // はじめて、または久しぶり。そのまま使う
      this.compass = normDeg(deg);
      this.doubtSince = null;
    } else if (this.gyroFresh(t)) {
      // ジャイロで回しているので、方位磁針へはゆっくり引き戻すだけ
      const e = angleDelta(this.compass, deg);
      let tau = this.notTurning(t) ? PULL_TAU_STILL : PULL_TAU;
      if (accDeg != null && accDeg > 30) tau *= 2;
      if (Math.abs(e) > DOUBT_DEG) {
        // ジャイロでは回っていないのに、方位磁針だけが大きく違う → 磁石の狂いを疑う
        this.doubtSince ??= t;
        if (t - this.doubtSince > 1500) this.troubleAt = t;
        if (t - this.doubtSince > DOUBT_GIVE_UP) {
          // 長く食い違い続けるなら、こちら（ジャイロ）がずれた。方位磁針へ移る
          this.compass = normDeg(deg);
          this.doubtSince = null;
          // 学んだ並びが違っていたのかもしれない。学び直す。
          // 何度学び直しても合わない端末は、ジャイロを使うのをやめる
          this.gyroMap = -1;
          this.gyroAt = -Infinity;
          this.calVotes = [];
          this.calStart = -Infinity;
          if (++this.gyroGiveUps >= 3) this.gyroOff = true;
          tau = 0;
        } else {
          tau = PULL_TAU_DOUBT;
        }
      } else {
        this.doubtSince = null;
      }
      if (tau > 0) this.compass = easeAngle(this.compass, deg, 1 - Math.exp(-dt / tau));
      this.compassTau = tau > 0 ? tau : PULL_TAU;
    } else {
      // ジャイロが無い端末。細かい震えはならし、大きく回したときは速くついていく。
      // 止まっているときの小さな揺れ（8度まで）は、もっと長くならして揺らさない。
      // その場で端末を回したとき（8度を超える）は、止まっていても素直についていく
      const d = Math.abs(angleDelta(this.compass, deg));
      const tau = d > 25 ? 0.05 : d > 8 ? 0.12 : this.isStill() ? 0.4 : 0.12;
      this.compass = easeAngle(this.compass, deg, 1 - Math.exp(-dt / tau));
      this.compassTau = tau;
    }
    this.compassTarget = normDeg(deg);
    this.compassAt = t;
    this.compassAcc = accDeg != null && Number.isFinite(accDeg) && accDeg >= 0 ? accDeg : null;
    this.emit();
  }

  /**
   * 方位磁針が狂っていそうか（20秒以内に、しばらく食い違った・端末が誤差大と言った）。
   * 画面で「スマホを8の字に回すと直ります」と出すのに使う。
   */
  compassTrouble(t: number = Date.now()): boolean {
    return t - this.troubleAt < 20_000;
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
    if (this.compass != null && t - this.compassAt < COMPASS_FRESH) {
      h = this.compass;
      if (this.compassTarget != null) {
        // 次の合図が来なくても、最後の値へ寄せ続ける（ジャイロがあるときは、ゆっくりの引き戻し）
        const since = Math.max(0, (t - this.compassAt) / 1000);
        h = easeAngle(h, this.compassTarget, 1 - Math.exp(-since / this.compassTau));
      }
      if (this.gyroFresh(t)) {
        // 回っている最中は、画面に出るまでの遅れぶん先回りする（大きくは回さない）
        h = normDeg(h + Math.max(-8, Math.min(8, this.gyroRate * LEAD_S)));
      }
    }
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
      // 方位磁針を疑っているとき・狂っていそうなときは広く出す
      if (this.doubtSince != null || this.compassTrouble(t)) return 50;
      return Math.min(60, Math.max(18, this.compassAcc ?? 24));
    }
    return 40;
  }

  /** 止まっているか（加速度で分かるときだけ true になりうる） */
  isStill(): boolean {
    return this.motionSeen && this.steps.still;
  }
}
