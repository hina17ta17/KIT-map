/**
 * サイトの処理より先に動くところ。役目は一つ。
 *
 * ■ 正しい URL へ集める
 *   使い捨ての URL から来た人を、配っている URL へ送り返す。
 *
 * 公開版はログインが無いので、ログインの札（セッション）の更新はしない。
 * 前はここで AgentGuard（攻撃の検査）にも問い合わせていたが、2026-12 につなぐのをやめた。
 *
 * この版の Next.js では `middleware` は非推奨で、`proxy` に改名された。
 */

import { NextResponse, type NextRequest } from "next/server";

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

export function proxy(request: NextRequest) {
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
     * 組み立て済みのファイルと favicon は除く。
     *
     * /_vercel/ はバーセルそのものの受け口（アクセス解析の数え口など）で、
     * こちらのコードは無い。ページを開くたびに届くので、ここは通さない。
     */
    "/((?!_next/static|_next/image|_vercel/|favicon.ico).*)",
  ],
};
