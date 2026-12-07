/**
 * サイトの処理より先に動くところ。二つの役目がある。
 *
 * 公開版はログインが無いので、ログインの札（セッション）の更新はしない。
 *
 * ■ ① AgentGuard の検査（いちばん先）
 *   届いたアクセスを AgentGuard に見てもらい、攻撃と判断されたものは
 *   403 で止める。止まったものは、この下の処理にもページにも届かない。
 *   中身は lib/agentguard.ts。
 *
 * ■ ② 正しい URL へ集める
 *   使い捨ての URL から来た人を、配っている URL へ送り返す。
 *
 * ■ 順番が大事
 *   検査を先にする。攻撃は、送り返す前に止める。
 *
 * ■ 通す範囲（matcher）
 *   AgentGuard は「組み立て済みのファイル以外ぜんぶ」を見る決まりなので、
 *   範囲をそちらに合わせて広げてある。
 *
 * この版の Next.js では `middleware` は非推奨で、`proxy` に改名された。
 */

import { NextResponse, type NextRequest } from "next/server";
import { agentguard } from "@/lib/agentguard";

/**
 * 配る URL。ここ以外から来た人は、ここへ送り返す。
 *
 * Vercel はデプロイのたびに使い捨ての URL を作る（kit-map-xxxx-… など）。
 * それらは消せないので、Vercel の入場確認で守ったうえで、
 * 万一そこへ辿り着いた人もここへ集める。
 *
 * 学生に配る URL を一つに保つためのもの。二つ以上の入口があると、
 * 古い版を見ている人が出たり、ブラウザに詐欺サイトと疑われたりする。
 *
 * 値はコードに書かず、環境変数から読む（.env.local と Vercel の設定）。
 * 決めていなければ、送り返しはしない。入れ忘れで全部の入口を
 * 塞いでしまうより、そのまま通すほうが安全なため。
 */
const CANONICAL_HOST = process.env.NEXT_PUBLIC_CANONICAL_HOST ?? "";

/** 送り返さない相手。手元での開発と、Vercel の入場確認そのもの */
function isExempt(host: string): boolean {
  return (
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.") ||
    host.startsWith("172.") ||
    host.endsWith(".local")
  );
}

export async function proxy(request: NextRequest) {
  /*
   * ① AgentGuard の検査。
   *
   * null 以外が返ってきたら、それが答え（403・503・404・確認の答え）。
   * そのまま返して、ここで終わる。
   */
  const guard = await agentguard(request);
  if (guard) return guard;

  /*
   * 正しい URL へ集める。
   *
   * 手元での開発は素通しにする。ここで送り返すと、
   * localhost:3000 で開いた地図が公開サイトへ飛んでしまう。
   */
  const host = request.headers.get("host") ?? "";
  /*
   * CANONICAL_HOST を先に見るのが要。
   *
   * 決めていない（空の）ときに host との比較だけで判断すると、
   * すべての行き先が「空のホスト」へ送り返され、どこも開けなくなる。
   * 決めていないなら、送り返しそのものをしない。
   */
  if (CANONICAL_HOST && host && host !== CANONICAL_HOST && !isExempt(host)) {
    const to = new URL(request.url);
    to.host = CANONICAL_HOST;
    to.protocol = "https:";
    to.port = "";
    return NextResponse.redirect(to, 308);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    /*
     * AgentGuard の範囲に合わせてある（組み立て済みのファイルと favicon だけ除く）。
     *
     * /_vercel/ はバーセルそのものの受け口（アクセス解析の数え口など）で、
     * こちらのコードは無い。ページを開くたびに届くので、検査から外す。
     */
    "/((?!_next/static|_next/image|_vercel/|favicon.ico).*)",
  ],
};
