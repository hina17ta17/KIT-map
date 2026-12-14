import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteAnalytics } from "@/components/SiteAnalytics";

export const metadata: Metadata = {
  // タブに出る名前。案内画面が入口なのでこれだけにする
  title: "KIT map",
  description: "金沢工業大学扇が丘キャンパスの案内マップ、KIT-map。このマップは大学内の人でなくても、迷子になることはない。現在地をキャンパス内に入るとGPS機能で取得でき、現在地から目的地までの最短経路を案内できる、とても便利なマップです!!",
};

/**
 * 画面そのものは拡大させない。
 *
 * iOS Safari はボタンの二度押しをダブルタップとみなしてページを拡大する。
 * 地図には自前の拡大縮小があるので、ページ側の拡大は邪魔にしかならない。
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="h-full overflow-hidden">
        {/* 公開版はログインもデータベースも持たない。地図だけを出す */}
        {children}
        {/* アクセス解析。バーセルの上でだけ（手元には受け口が無い） */}
        {process.env.VERCEL ? <SiteAnalytics /> : null}
      </body>
    </html>
  );
}
