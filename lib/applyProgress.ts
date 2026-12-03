/**
 * 申請した人が、どこまで進んだか（承認の画面で出すもの）。
 *
 * ■ なぜ画面から出したか
 *   前は承認の画面が、申請の画面とは別の決まりで「どこまで進んだか」を
 *   組み立てていた。そのため、承認の画面で見えるものが本人の画面と食い違った。
 *
 *   ・本人確認を、印（profiles.verified）だけで見ていた。印は一度立つと
 *     下りないので、認証アプリを外した人も「済み」に見えた
 *   ・情報の決まりが本人の画面より甘かった。クラス・8桁の番号・担当学科を
 *     見ておらず、身分が空の人は何も入れていなくても「済み」になった
 *   ・最後の段（パスワードを決めて［申請する］）が見えていなかった。
 *     途中で閉じた人も「申請が出そろった」と出た
 *   ・kit-agent が本人確認を待っているときも「まだ見ていません」と出た。
 *     落ちて止まったままのときも「確認しています」と出つづけた
 *
 * ■ いまの決め方
 *   本人確認は、データベースに実体（認証アプリ）を訊く（application_progress）。
 *   情報は、本人の画面と同じ決まり（lib/loginStep.ts の infoState）で見る。
 *   パスワードの段も、データベースから受け取る。
 *   訊けなかったものは「分からない」として出し、済みとも、まだとも言わない。
 */

import { infoState, pickAff, type Row as StepRow } from "@/lib/loginStep";

/** profiles の行のうち、ここで使うぶん */
export type ApplyRow = StepRow & {
  full_name?: string | null;
  verified?: boolean | null;
  auto_done_at?: string | null;
  auto_claimed_at?: string | null;
};

/** データベースに訊いた、その人の実体（application_progress） */
export type Live = {
  /** 認証アプリが登録され、確認まで済んでいるか */
  has_totp: boolean;
  /** パスワードを決めて［申請する］を押したか。前の申請の形で作った席は分からない（null） */
  pw_set: boolean | null;
};

/**
 * kit-agent の様子。
 *
 *   done      … 見終わった（見たうえで、人に回ってきた）
 *   now       … いま見ている
 *   stuck     … 見ている途中で止まった（15分たつと、データベースが戻して見直す）
 *   wait-mfa  … 本人確認（認証アプリ）が済むのを待っている。名簿とは照らしていない
 *   wait-info … 大学の情報がそろうのを待っている
 *   no        … まだ一度も見ていない
 */
export type AgentState = "done" | "now" | "stuck" | "wait-mfa" | "wait-info" | "no";

export type Step = { label: string; done: boolean | null };

export type Progress = {
  steps: Step[];
  /** 本人確認が済んでいるか（訊けたときは実体、訊けなかったときは印） */
  mfa: boolean;
  /** 大学の情報がそろったか（本人の画面と同じ決まり） */
  info: boolean;
  /** 足りない情報の名前 */
  missing: string[];
  /** 最後の段を済ませたか。分からないときは null */
  pw: boolean | null;
  /** 承認してよいか（本人確認と情報がそろっている） */
  ready: boolean;
  /** 段を全部済ませたか */
  complete: boolean;
  agent: AgentState;
};

/** データベースが「取ったまま落ちた」とみなして戻すまでの分（base/03_roster.sql の requeue_stuck） */
export const STUCK_MINUTES = 15;

/**
 * kit-agent が見に行く条件（base/03_roster.sql の trg_auto_assign と同じ）。
 * 本人の画面の決まりより少し甘い（クラスと担当学科は見ない）。
 */
export function agentWouldLook(r: ApplyRow): boolean {
  const aff = r.affiliation ?? "student";
  if (aff === "student") {
    const g = r.grade ?? 0;
    return g >= 1 && g <= 4 && (r.class_code ?? "") !== "" && r.seat_no != null;
  }
  if (aff === "teacher" || aff === "other") return (r.staff_no ?? "").trim().length === 8;
  return false;
}

/** その人がどこまで進んだか。live が無いとき（データベースが古い）は印で見る */
export function progressOf(r: ApplyRow, live?: Live | null, now: number = Date.now()): Progress {
  const mfa = live ? live.has_totp : r.verified === true;
  const st = infoState(r, pickAff(r));
  const missing = [...((r.full_name ?? "").trim() === "" ? ["氏名"] : []), ...st.missing];
  const info = missing.length === 0;
  const pw = live ? live.pw_set : null;

  let agent: AgentState;
  if (r.auto_done_at) agent = "done";
  else if (r.auto_claimed_at) {
    const mins = (now - new Date(r.auto_claimed_at).getTime()) / 60_000;
    agent = mins < STUCK_MINUTES ? "now" : "stuck";
  } else if (!mfa) agent = "wait-mfa";
  else if (!agentWouldLook(r)) agent = "wait-info";
  else agent = "no";

  return {
    steps: [
      { label: "席をつくった", done: true },
      { label: "本人確認（認証アプリ）", done: mfa },
      { label: "大学の情報を入れた", done: info },
      { label: "パスワードを決めて申請した", done: pw },
    ],
    mfa,
    info,
    missing,
    pw,
    ready: mfa && info,
    complete: mfa && info && pw === true,
    agent,
  };
}

/** 並べる順。出そろった人を上に、そのあと進んだ段の多い順 */
export function progressRank(p: Progress): number {
  return (p.complete ? 8 : 0) + (p.ready ? 4 : 0) + (p.mfa ? 2 : 0) + (p.info ? 1 : 0);
}
