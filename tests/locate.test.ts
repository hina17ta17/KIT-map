import { describe, expect, it } from "vitest";
import {
  Locator,
  StepDetector,
  STEP_M,
  angleDelta,
  bearingDeg,
  easeAngle,
  headingFromEuler,
  meters,
  moveBy,
  normDeg,
} from "@/lib/locate";

/*
 * 現在地と向きの計算（lib/locate.ts）。
 *
 * ■ 見張ること
 *   ・向き：平らに持っても立てて持っても前の方角が出る。0度をまたいでも近い回りで回る
 *   ・位置：誤差が少し悪くなっただけで止まらない（前は最大15秒止まっていた）
 *   ・外れ値の飛びは捨てる。続けば移る
 *   ・一歩ごとに、向いている方へ進む。止まっているときは揺れを抑える
 *   ・ジャイロがあれば、速く回しても遅れずについてくる。止まれば揺れない
 *   ・ジャイロで回っていないのに方位磁針だけ大きく動いたら、磁石の狂いとして信じない
 */

const BASE: [number, number] = [136.6277, 36.5313];
const at = (deg: number, m: number) => moveBy(BASE, deg, m);
const close = (a: number, b: number, tol = 1) => Math.abs(angleDelta(a, b)) <= tol;

describe("向きの計算", () => {
  it("平らに置いて上の辺が北なら 0度、左へ90度回すと西（270度）", () => {
    expect(close(headingFromEuler(0, 0, 0)!, 0)).toBe(true);
    expect(close(headingFromEuler(90, 0, 0)!, 270)).toBe(true);
    expect(close(headingFromEuler(270, 0, 0)!, 90)).toBe(true);
  });

  it("立てて持っても、背面（前）の方角が出る", () => {
    // 北を向いて、画面を顔の前に立てる
    expect(close(headingFromEuler(0, 90, 0)!, 0)).toBe(true);
    // 東を向いて立てる（alpha は反時計回りなので 270）
    expect(close(headingFromEuler(270, 90, 0)!, 90)).toBe(true);
    // 斜め（60度）に持っても同じ方角
    expect(close(headingFromEuler(270, 60, 0)!, 90)).toBe(true);
  });

  it("0度をまたぐときは、近い回りで回る（350度 → 10度は 0度を通る）", () => {
    expect(angleDelta(350, 10)).toBe(20);
    expect(easeAngle(350, 10, 0.5)).toBeCloseTo(0, 5);
  });

  it("方位磁針の細かい震えをならす", () => {
    const loc = new Locator();
    let t = 1_000;
    loc.feedCompass(90, null, t);
    for (let i = 0; i < 30; i++) {
      t += 20;
      loc.feedCompass(i % 2 ? 96 : 84, null, t);
    }
    const h = loc.heading(t)!;
    expect(Math.abs(angleDelta(h, 90))).toBeLessThan(4);
  });

  it("方位磁針が無ければ、動いてきた向きを使う。何も無くなっても最後の向きを出し続ける", () => {
    const loc = new Locator();
    loc.feedFix({ lon: BASE[0], lat: BASE[1], acc: 5, t: 0 });
    for (let i = 1; i <= 6; i++) {
      const p = at(90, i * 1.4);
      loc.feedFix({ lon: p[0], lat: p[1], acc: 5, t: i * 1000 });
    }
    expect(close(loc.heading(6000)!, 90, 10)).toBe(true);
    expect(loc.heading(60_000)).not.toBeNull();
  });
});

describe("位置のならし", () => {
  it("歩いていて誤差が少し悪くなっても、点が止まらない", () => {
    const loc = new Locator();
    const accs = [6, 9, 7, 11, 8, 10];
    loc.feedFix({ lon: BASE[0], lat: BASE[1], acc: 5, t: 0 });
    let prev = loc.estimate()!.pos;
    for (let i = 0; i < accs.length; i++) {
      const p = at(0, (i + 1) * 1.4);
      loc.feedFix({ lon: p[0], lat: p[1], acc: accs[i], t: (i + 1) * 1000 });
      const now = loc.estimate()!.pos;
      // 毎回、北へ進んでいる
      expect(bearingDeg(prev, now)).toBeLessThan(30);
      expect(meters(prev, now)).toBeGreaterThan(0.2);
      prev = now;
    }
  });

  it("一度だけの大きな飛びは捨て、3回続けばそちらへ移る", () => {
    const loc = new Locator();
    for (let i = 0; i < 5; i++) loc.feedFix({ lon: BASE[0], lat: BASE[1], acc: 5, t: i * 1000 });
    const far = at(45, 300);
    loc.feedFix({ lon: far[0], lat: far[1], acc: 20, t: 5000 });
    expect(meters(loc.estimate()!.pos, BASE)).toBeLessThan(1);
    loc.feedFix({ lon: far[0], lat: far[1], acc: 20, t: 6000 });
    loc.feedFix({ lon: far[0], lat: far[1], acc: 20, t: 7000 });
    expect(meters(loc.estimate()!.pos, far)).toBeLessThan(1);
  });

  it("一歩ごとに、向いている方へ進む", () => {
    const loc = new Locator();
    loc.feedFix({ lon: BASE[0], lat: BASE[1], acc: 5, t: 0 });
    loc.feedCompass(90, null, 0);
    const before = loc.estimate()!.pos;
    // 歩いたときの加速度の上下（1秒に2歩）を、50コマ/秒で入れる
    let t = 0;
    for (let i = 0; i < 100; i++) {
      t += 20;
      const mag = 9.8 + 2.5 * Math.sin((2 * Math.PI * 2 * t) / 1000);
      loc.feedCompass(90, null, t);
      loc.feedMotion(0, 0, mag, t);
    }
    const after = loc.estimate()!.pos;
    const d = meters(before, after);
    expect(d).toBeGreaterThan(STEP_M * 2);
    expect(close(bearingDeg(before, after), 90, 5)).toBe(true);
  });

  it("止まっているときは、GPS の揺れをほとんど受け取らない", () => {
    const still = new Locator();
    const moving = new Locator();
    let t = 0;
    for (const loc of [still, moving]) loc.feedFix({ lon: BASE[0], lat: BASE[1], acc: 6, t: 0 });
    // still にだけ、動いていない加速度を5秒ぶん入れる
    for (let i = 0; i < 250; i++) {
      t += 20;
      still.feedMotion(0, 0, 9.81, t);
    }
    expect(still.isStill()).toBe(true);
    const wobble = at(30, 8);
    for (const loc of [still, moving]) loc.feedFix({ lon: wobble[0], lat: wobble[1], acc: 8, t: 6000 });
    expect(meters(still.estimate()!.pos, BASE)).toBeLessThan(meters(moving.estimate()!.pos, BASE) / 2);
  });
});

describe("歩数", () => {
  it("1秒に2歩の上下を、だいたい2歩と数える。止まっていれば数えない", () => {
    const sd = new StepDetector();
    let steps = 0;
    let t = 0;
    for (let i = 0; i < 250; i++) {
      t += 20;
      if (sd.push(9.81, t)) steps++;
    }
    expect(steps).toBe(0);
    for (let i = 0; i < 250; i++) {
      t += 20;
      if (sd.push(9.8 + 2.5 * Math.sin((2 * Math.PI * 2 * t) / 1000), t)) steps++;
    }
    // 5秒で10歩（最初の1歩は数え始めに使う）
    expect(steps).toBeGreaterThanOrEqual(8);
    expect(steps).toBeLessThanOrEqual(11);
  });
});

/* ---------------------------------------------------------------- ジャイロ */

/** 決まった並びの乱数（毎回同じ結果にする） */
function rng(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

/** ジャイロの軸の並び。spec は alpha が z 軸、chrome は gamma が z 軸 */
type Style = "spec" | "chrome" | "none";

/** 平らに持って時計回りに rate 度/秒で回すときの rotationRate */
function gyroOf(rate: number, style: Style): [number, number, number] {
  return style === "spec" ? [-rate, 0, 0] : [0, 0, -rate];
}

/**
 * 平らに持った端末を、rate 度/秒（時計回り）で secs 秒回す。60コマ/秒。
 * 方位磁針は本当の向きに noise 度の震えを足したもの。
 */
function spin(loc: Locator, from: number, rate: number, secs: number, t0: number, noise: number, style: Style, rand = rng(7)) {
  let t = t0;
  let truth = from;
  const n = Math.round(secs * 60);
  for (let i = 0; i < n; i++) {
    t += 1000 / 60;
    truth += rate / 60;
    loc.feedCompass(normDeg(truth + (rand() * 2 - 1) * noise), null, t);
    if (style !== "none") loc.feedGyro(...gyroOf(rate, style), t);
  }
  return { t, truth: normDeg(truth) };
}

/** はじめに向きを2回変えて、ジャイロの軸の並びを学ばせる。終わったら 0度を向いている */
function learn(loc: Locator, style: Style) {
  loc.feedCompass(0, null, 0);
  let r = spin(loc, 0, 120, 0.5, 0, 0, style);
  r = spin(loc, r.truth, -120, 0.5, r.t, 0, style);
  r = spin(loc, r.truth, 120, 0.5, r.t, 0, style);
  r = spin(loc, r.truth, -120, 0.5, r.t, 0, style);
  return spin(loc, r.truth, 0, 0.5, r.t, 0, style);
}

describe("ジャイロと方位磁針", () => {
  it("速く回しても、ジャイロがあれば遅れずについてくる（無いと遅れる）", () => {
    const withG = new Locator();
    const without = new Locator();
    const s0 = learn(withG, "spec");
    const n0 = learn(without, "none");
    const a = spin(withG, s0.truth, 180, 0.5, s0.t, 4, "spec");
    const b = spin(without, n0.truth, 180, 0.5, n0.t, 4, "none");
    // ジャイロありは、先回り（180度/秒 × 0.05秒 = 9度、上限8度）を除けばほぼ本当の向き
    expect(Math.abs(angleDelta(withG.heading(a.t)! - 8, a.truth))).toBeLessThan(3);
    // ジャイロなしは遅れる
    expect(Math.abs(angleDelta(without.heading(b.t)!, b.truth))).toBeGreaterThan(5);
  });

  it("クロームの並び（gamma が z 軸）でも学んで使う", () => {
    const loc = new Locator();
    const s0 = learn(loc, "chrome");
    const a = spin(loc, s0.truth, 180, 0.5, s0.t, 4, "chrome");
    expect(Math.abs(angleDelta(loc.heading(a.t)! - 8, a.truth))).toBeLessThan(3);
  });

  it("並びを学ぶまでは、ジャイロを使わない（合わない値で向きを狂わせない）", () => {
    const loc = new Locator();
    loc.feedCompass(0, null, 0);
    let t = 0;
    // 回っていないのに、ジャイロだけがでたらめに大きな値を出す
    for (let i = 0; i < 120; i++) {
      t += 1000 / 60;
      loc.feedCompass(0, null, t);
      loc.feedGyro(300, -200, 150, t);
    }
    expect(Math.abs(angleDelta(loc.heading(t)!, 0))).toBeLessThan(1);
  });

  it("止まっているときは、方位磁針の震えをほとんど出さない", () => {
    const loc = new Locator();
    let r = learn(loc, "spec");
    r = spin(loc, 0, 0, 2, r.t, 8, "spec");
    const seen: number[] = [];
    for (let k = 0; k < 60; k++) {
      r = spin(loc, 0, 0, 1 / 60, r.t, 8, "spec", rng(100 + k));
      seen.push(angleDelta(0, loc.heading(r.t)!));
    }
    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(2);
    expect(Math.abs(seen[seen.length - 1])).toBeLessThan(3);
  });

  it("回っていないのに方位磁針だけ大きく動いたら信じない。続けば移り、8の字を案内する", () => {
    const loc = new Locator();
    let r = learn(loc, "spec");
    r = spin(loc, 0, 0, 1, r.t, 0, "spec");
    // 鉄の近くで、方位磁針だけが 50度ずれる
    r = spin(loc, 50, 0, 2, r.t, 0, "spec");
    expect(Math.abs(angleDelta(loc.heading(r.t)!, 0))).toBeLessThan(10);
    expect(loc.compassTrouble(r.t)).toBe(true);
    expect(loc.headingSpread(r.t)).toBeGreaterThanOrEqual(50);
    // ずっと続けば、ジャイロのほうがずれたとみなして方位磁針へ移る
    r = spin(loc, 50, 0, 3, r.t, 0, "spec");
    expect(Math.abs(angleDelta(loc.heading(r.t)!, 50))).toBeLessThan(3);
  });

  it("立てて持って体ごと回っても、水平の回転として数える", () => {
    const loc = new Locator();
    const r = learn(loc, "spec");
    loc.feedTilt(90, 0);
    let t = r.t;
    for (let i = 0; i < 60; i++) {
      t += 1000 / 60;
      // 立てたとき、時計回りは y 軸まわりの負の回転（決まりの並びでは gamma）。方位磁針は古いまま（0度）
      loc.feedGyro(0, 0, -90, t);
      if (i % 20 === 0) loc.feedCompass(0, null, t);
    }
    // 1秒で90度。方位磁針（0度）へは少ししか引き戻されない
    expect(angleDelta(0, loc.heading(t)!)).toBeGreaterThan(60);
  });

  it("ジャイロが無くても、止めたあと合図が来なくなっても、最後の向きまで寄せきる", () => {
    const loc = new Locator();
    loc.feedCompass(0, null, 0);
    loc.feedCompass(10, null, 20);
    loc.feedCompass(20, null, 40);
    // 端末を止めたので、これより後は合図が来ない
    expect(Math.abs(angleDelta(loc.heading(1000)!, 20))).toBeLessThan(0.5);
  });

  it("画面を横にしているときは、そのぶん向きを足す", () => {
    expect(close(headingFromEuler(0, 0, 0, 90)!, 90)).toBe(true);
    expect(close(headingFromEuler(0, 0, 0, 270)!, 270)).toBe(true);
    expect(close(headingFromEuler(0, 0, 0, 0)!, 0)).toBe(true);
  });
});
