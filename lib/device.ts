/**
 * 「この端末では本人確認を済ませた」という覚え。
 *
 * ■ 何のためか
 *   知らない端末から入ろうとした人には、認証アプリで確かめてもらう。
 *   一度確かめた端末では、次から求めない（60日まで）。
 *
 *   毎回求めると使ってもらえないが、一度きりだと、パスワードが漏れた
 *   時点でどこからでも入れてしまう。その間を取る。
 *
 * ■ 確かめるのはデータベース
 *   前は「確かめた」という印をこの端末に置くだけで、データベースは見ていなかった。
 *   画面を通さずにパスワードだけで入れば、6桁なしで学生として読めた。
 *
 *   いまは、6桁を確かめたときにデータベースが合言葉を作って渡す
 *   （register_trusted_device）。端末には合言葉を、データベースには
 *   元に戻せない形だけを置く。次からはパスワードで入ったあと合言葉を見せ
 *   （use_trusted_device）、データベースがそのログインを確かめ済みにする。
 *   6桁も合言葉も無いログインは、データベースが承認待ちとして扱う（base/01_core.sql の my_role）。
 *
 *   合言葉は、覚えたときの席（アカウント）にだけ結びつく。
 *   同じ端末で別の人が入っても、その人の合言葉にはならない。
 *
 * ■ 覚えるのはこの端末の中だけ
 *   ブラウザを変えたり、履歴を消したりすれば、もう一度求められる。それは想定どおりの動き。
 */

import { createClient } from "@/lib/supabase/client";

/** 覚えた端末の記録。版を上げるときにも消すので、外からも使えるようにする */
export const TRUSTED_KEY = "kitmap.trusted.v2";
/** 前の形（印だけで、データベースは知らない）。読まずに消す */
export const OLD_TRUSTED_KEYS = ["kitmap.trusted.v1"];

/** 期限。これを過ぎたら、同じ端末でももう一度確かめる（データベースの側も60日） */
const DAYS = 60;

/** t は合言葉。データベースが古く合言葉を作れなかったときは空 */
type Entry = { t: string; at: number };
type Store = Record<string, Entry>;

function read(): Store {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(TRUSTED_KEY);
    const s = raw ? (JSON.parse(raw) as Store) : {};
    return s && typeof s === "object" ? s : {};
  } catch {
    return {};
  }
}

function write(s: Store) {
  try {
    window.localStorage.setItem(TRUSTED_KEY, JSON.stringify(s));
    for (const k of OLD_TRUSTED_KEYS) window.localStorage.removeItem(k);
  } catch {
    // 覚えられなくても動く。次に入るときまた確かめるだけ
  }
}

function entry(userId: string): Entry | null {
  if (!userId) return null;
  const e = read()[userId];
  if (!e || typeof e.at !== "number") return null;
  const days = (Date.now() - e.at) / 86_400_000;
  return days >= 0 && days < DAYS ? e : null;
}

/** この端末に、その人の覚えがあるか（データベースに訊く前の目安） */
export function isTrustedDevice(userId: string): boolean {
  return entry(userId) !== null;
}

/** その人の覚えを、この端末から消す */
export function forgetDevice(userId: string) {
  if (typeof window === "undefined" || !userId) return;
  const s = read();
  delete s[userId];
  write(s);
}

/** 関数がまだ無いデータベース（base/01_core.sql の 01-10 を貼る前） */
function missing(e: { code?: string } | null): boolean {
  return e?.code === "PGRST202";
}

/**
 * 6桁を確かめた直後に呼ぶ。この端末をデータベースに覚えてもらい、合言葉をしまう。
 *
 * データベースが古くて合言葉を作れないときは、前と同じく印だけを置く。
 */
export async function rememberDevice(userId: string): Promise<void> {
  if (typeof window === "undefined" || !userId) return;
  const s = read();
  const old = s[userId]?.t || null;
  try {
    const { data, error } = await createClient().rpc("register_trusted_device", { p_old: old });
    if (error) {
      if (missing(error)) {
        s[userId] = { t: "", at: Date.now() };
        write(s);
      }
      return;
    }
    if (typeof data === "string" && data) {
      s[userId] = { t: data, at: Date.now() };
      write(s);
    }
  } catch {
    // つながらなかった。次に入るときにもう一度6桁を求めるだけ
  }
}

/**
 * いまのログインが、データベースから見て確かめ済みか。
 * まだなら、この端末の合言葉を見せて確かめ済みにしてもらう。
 *
 *   ok        … 6桁を確かめたログインか、確かめ済みの端末から入ったログイン
 *   need-code … 6桁を入れてもらう必要がある
 *   error     … 訊けなかった（つながらない）
 */
export async function checkDevice(userId: string): Promise<"ok" | "need-code" | "error"> {
  if (!userId) return "need-code";
  try {
    const supabase = createClient();
    const { data: lv } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (lv?.currentLevel === "aal2") return "ok";

    const { data: now, error: e0 } = await supabase.rpc("session_trusted");
    if (e0) {
      // 01-10 を貼る前のデータベースは見ていない。前と同じく端末の印で決める
      if (missing(e0)) return isTrustedDevice(userId) ? "ok" : "need-code";
      return "error";
    }
    if (now === true) return "ok";

    const e = entry(userId);
    if (!e?.t) return "need-code";
    const { data: used, error: e1 } = await supabase.rpc("use_trusted_device", { p_token: e.t });
    if (e1) return missing(e1) ? "ok" : "error";
    if (used === true) return "ok";

    // 期限切れか、データベースに忘れられた合言葉。持っていても役に立たないので消す
    forgetDevice(userId);
    return "need-code";
  } catch {
    return "error";
  }
}
