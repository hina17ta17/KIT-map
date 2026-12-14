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
} from "@/lib/locate";

/*
 * 現在地と向きの計算（lib/locate.ts）。
 *
 * ■ 見張ること
 *   ・向き：平らに持っても立てて持っても前の方角が出る。0度をまたいでも近い回りで回る
 *   ・位置：誤差が少し悪くなっただけで止まらない（前は最大15秒止まっていた）
 *   ・外れ値の飛びは捨てる。続けば移る
 *   ・一歩ごとに、向いている方へ進む。止まっているときは揺れを抑える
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
