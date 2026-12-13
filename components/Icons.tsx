/**
 * 地図の上のボタンに使う、手書き風のアイコン。
 *
 * ■ なぜ手書き風か
 *   絵文字（🎨）は端末ごとに絵が違い、色も KIT の紺と合わない。
 *   ペンでさっと描いたような少し揺れた線にして、どの端末でも同じ形・同じ色で出す。
 *   線の色は currentColor。ボタンの文字色（KIT の紺 #00447E）をそのまま使う。
 *
 * ■ 揺れの付け方
 *   円や直線をきれいに描かず、少しずらした曲線でつなぐ。
 *   描き終わりを描き始めに少し重ねると、ペンで一筆描きしたように見える。
 */

type P = { size?: number; className?: string };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.1,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** お気に入り（★）。filled で塗る（お気に入りがあるとき） */
export function StarIcon({ size = 22, className, filled }: P & { filled?: boolean }) {
  return (
    <svg {...base} width={size} height={size} className={className}>
      <path
        d="M12.2 3.1 14.6 8.6 20.4 9.1 16 12.9 17.5 18.8 12.1 15.7 6.7 18.9 8.1 13 3.6 9.2 9.5 8.5Z"
        fill={filled ? "currentColor" : "none"}
      />
    </svg>
  );
}

/** 施設をさがす（虫めがね） */
export function SearchIcon({ size = 22, className }: P) {
  return (
    <svg {...base} width={size} height={size} className={className}>
      {/* 円を一筆で描き、終わりを少し重ねる */}
      <path d="M10.6 4.2c3.6-.2 6.3 2.5 6.1 6.2-.2 3.4-3 5.9-6.4 5.7-3.3-.2-5.9-3-5.6-6.4.2-3 2.4-5.2 5.4-5.6.9-.1 1.7 0 2.3.2" />
      <path d="M15.4 15.6l5 5.1" strokeWidth={2.6} />
    </svg>
  );
}

/** 表示のカスタマイズ（つまみの付いた3本の線） */
export function TuneIcon({ size = 22, className }: P) {
  return (
    <svg {...base} width={size} height={size} className={className}>
      <path d="M3.5 6.3c5.6-.3 11.3.2 17 0" />
      <path d="M3.6 12.1c5.5.2 11.2-.2 16.9.1" />
      <path d="M3.4 17.8c5.7-.2 11.4.3 17.1 0" />
      <path d="M8.3 4.1c-1.2.1-1.9 1.1-1.8 2.2.1 1.1 1.1 1.9 2.2 1.8 1.1-.1 1.8-1.1 1.7-2.2-.1-1-1-1.9-2.1-1.8Z" fill="currentColor" />
      <path d="M15.6 9.9c-1.2.1-1.9 1.1-1.8 2.2.1 1.1 1.1 1.9 2.2 1.8 1.1-.1 1.8-1.1 1.7-2.2-.1-1-1-1.9-2.1-1.8Z" fill="currentColor" />
      <path d="M10.4 15.6c-1.2.1-1.9 1.1-1.8 2.2.1 1.1 1.1 1.9 2.2 1.8 1.1-.1 1.8-1.1 1.7-2.2-.1-1-1-1.9-2.1-1.8Z" fill="currentColor" />
    </svg>
  );
}

/** 使い方（チュートリアル）。手書きの「？」 */
export function HelpIcon({ size = 22, className }: P) {
  return (
    <svg {...base} width={size} height={size} className={className}>
      <path d="M8.2 8.6c.1-2.4 2-4 4.2-3.9 2.2.1 3.8 1.7 3.6 3.7-.2 1.7-1.4 2.4-2.6 3.2-1 .7-1.5 1.4-1.5 2.8" strokeWidth={2.4} />
      <path d="M11.9 18.6h.1" strokeWidth={3.2} />
    </svg>
  );
}

/** 案内（道すじの線と行き先の旗） */
export function RouteIcon({ size = 22, className }: P) {
  return (
    <svg {...base} width={size} height={size} className={className}>
      <path d="M5.2 19.2c2.3-.4 3.6-1.9 3.4-3.8-.2-1.8-2.6-2.4-2.4-4.3.2-1.9 3-2.4 5.3-2.6 2.6-.2 4.6-.4 5.6-1.7" strokeDasharray="0.1 3.4" strokeWidth={2.4} />
      <path d="M17.1 10.2V3.4c1.4.6 2.6.4 3.8 1.1-1.2.6-2.4.8-3.8 1.6" />
    </svg>
  );
}
