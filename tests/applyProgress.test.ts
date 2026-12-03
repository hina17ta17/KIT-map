import { describe, expect, it } from "vitest";
import { progressOf, progressRank, type ApplyRow } from "@/lib/applyProgress";

/*
 * 承認の画面で出す「申請のどこまで行ったか」（lib/applyProgress.ts）。
 * 前に食い違っていた場面を、一つずつ確かめる。
 */
const NOW = Date.parse("2026-12-04T10:00:00+09:00");

const student: ApplyRow = {
  role: "pending",
  full_name: "山田 太郎",
  affiliation: "student",
  grade: 2,
  class_code: "EE",
  class_no: 3,
  seat_no: 12,
  staff_no: "",
  dept_codes: [],
  verified: true,
};

const live = { has_totp: true, pw_set: true };

describe("本人確認", () => {
  it("印が立っていても、認証アプリが外れていれば済みにしない", () => {
    const p = progressOf(student, { has_totp: false, pw_set: true }, NOW);
    expect(p.mfa).toBe(false);
    expect(p.ready).toBe(false);
    expect(p.steps[1].done).toBe(false);
  });

  it("データベースに訊けないときは、印で見る", () => {
    expect(progressOf(student, null, NOW).mfa).toBe(true);
    expect(progressOf({ ...student, verified: false }, null, NOW).mfa).toBe(false);
  });
});

describe("大学の情報（本人の画面と同じ決まり）", () => {
  it("クラスが空の学生は、まだ", () => {
    const p = progressOf({ ...student, class_no: 0 }, live, NOW);
    expect(p.info).toBe(false);
    expect(p.missing).toEqual(["クラス"]);
    expect(p.ready).toBe(false);
  });

  it("身分が空の人は学生として見る（前は何も入れていなくても済みになった）", () => {
    const p = progressOf(
      { ...student, affiliation: null, grade: 0, class_code: "", class_no: 0, seat_no: null },
      live,
      NOW,
    );
    expect(p.info).toBe(false);
    expect(p.missing).toEqual(["学年", "学科", "クラス", "名列番号"]);
  });

  it("教授は8桁の番号と担当学科", () => {
    const t: ApplyRow = { ...student, affiliation: "teacher", grade: 0, class_code: "", class_no: 0, seat_no: null };
    expect(progressOf({ ...t, staff_no: "1234567" }, live, NOW).missing).toEqual(["8桁の番号", "担当学科"]);
    expect(progressOf({ ...t, staff_no: "12345678", dept_codes: ["EE"] }, live, NOW).info).toBe(true);
  });

  it("氏名が空なら足りない", () => {
    expect(progressOf({ ...student, full_name: " " }, live, NOW).missing).toEqual(["氏名"]);
  });
});

describe("最後の段（パスワードを決めて申請）", () => {
  it("途中で閉じた人は、出そろったことにしない", () => {
    const p = progressOf(student, { has_totp: true, pw_set: false }, NOW);
    expect(p.ready).toBe(true);
    expect(p.complete).toBe(false);
    expect(p.steps[3].done).toBe(false);
  });

  it("分からないときは「分からない」として出す", () => {
    expect(progressOf(student, { has_totp: true, pw_set: null }, NOW).steps[3].done).toBeNull();
    expect(progressOf(student, null, NOW).steps[3].done).toBeNull();
  });

  it("全部済んだ人がいちばん上に来る", () => {
    const all = progressRank(progressOf(student, live, NOW));
    const noPw = progressRank(progressOf(student, { has_totp: true, pw_set: false }, NOW));
    const noMfa = progressRank(progressOf(student, { has_totp: false, pw_set: true }, NOW));
    expect(all).toBeGreaterThan(noPw);
    expect(noPw).toBeGreaterThan(noMfa);
  });
});

describe("kit-agent の様子", () => {
  it("本人確認の前は「待っています」", () => {
    expect(progressOf(student, { has_totp: false, pw_set: true }, NOW).agent).toBe("wait-mfa");
  });

  it("情報がそろうまでは「待っています」", () => {
    expect(progressOf({ ...student, seat_no: null }, live, NOW).agent).toBe("wait-info");
  });

  it("見終わった人", () => {
    expect(progressOf({ ...student, auto_done_at: "2026-12-04T09:00:00+09:00" }, live, NOW).agent).toBe("done");
  });

  it("取ったばかりなら「見ています」、15分を過ぎたら「止まりました」", () => {
    const at = (min: number) => new Date(NOW - min * 60_000).toISOString();
    expect(progressOf({ ...student, auto_claimed_at: at(3) }, live, NOW).agent).toBe("now");
    expect(progressOf({ ...student, auto_claimed_at: at(20) }, live, NOW).agent).toBe("stuck");
  });

  it("条件はそろっているのに、まだ見ていない", () => {
    expect(progressOf(student, live, NOW).agent).toBe("no");
  });
});
