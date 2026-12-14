"use client";

/**
 * 使い方（チュートリアル）の画面と、最初に一度だけ出す呼びかけの吹き出し。
 *
 * ■ 画面
 *   一枚に一つのボタン。上にそのボタンの見本を大きく出し、
 *   「どこにあるか」と「何ができるか」を書く。［次へ］［戻る］と下の点で行き来する。
 *   最後の1枚は紹介サイト（CM つき）。ボタンで別のタブに開く。
 *   中身は lib/tutorial.ts。
 *
 * ■ 吹き出し
 *   右上の「？」の下から「使い方を見る？」と呼びかける。
 *   その端末で一度も見ていないときだけ。開いても閉じても、もう出さない。
 */

import { useEffect, useState } from "react";
import { TUTORIAL_STEPS, type TutorialIcon } from "@/lib/tutorial";
import { HelpIcon, RouteIcon, SearchIcon, StarIcon, TuneIcon } from "./Icons";

type T = (ja: string) => string;

/** ボタンの見本。地図の上の本物と同じ形・同じ色で描く */
function Sample({ icon, T }: { icon: TutorialIcon; T: T }) {
  const box = "kit-btn h-14 w-14";
  switch (icon) {
    case "lang":
      return <span className={`${box} text-base font-bold`}>あ</span>;
    case "search":
      return (
        <span className={box}>
          <SearchIcon size={28} />
        </span>
      );
    case "star":
      return (
        <span className={box}>
          <StarIcon size={28} filled className="kit-gold" />
        </span>
      );
    case "tune":
      return (
        <span className={box}>
          <TuneIcon size={28} />
        </span>
      );
    case "route":
      return (
        <span className="kit-btn kit-btn-solid h-14 gap-1.5 px-6 text-base font-bold">
          <RouteIcon size={22} />
          {T("案内")}
        </span>
      );
    case "compass":
      // MapLibre の向きのボタン（上が濃い色、下が灰の三角。本物と同じ色）
      return (
        <span className={box}>
          <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
            <path d="M12 2.5 17 11.5H7Z" fill="#333333" />
            <path d="M12 21.5 7 12.5h10Z" fill="#94a3b8" />
          </svg>
        </span>
      );
    case "home":
      return <span className={`${box} text-xl text-slate-400`}>▲</span>;
    case "help":
      return (
        <span className={box}>
          <HelpIcon size={28} />
        </span>
      );
    case "promo":
      // CM の再生ボタン（紺の丸に白い三角。紹介サイトのボタンと同じ形）
      return (
        <span className={`${box} kit-btn-solid`}>
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <path d="M9 6.8v10.4c0 .6.7 1 1.2.7l8-5.2c.5-.3.5-1 0-1.3l-8-5.2c-.5-.4-1.2 0-1.2.6Z" fill="currentColor" />
          </svg>
        </span>
      );
  }
}

export default function Tutorial({ T, onClose }: { T: T; onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = TUTORIAL_STEPS[i];
  const last = i === TUTORIAL_STEPS.length - 1;

  // Esc で閉じる、左右の矢印で行き来する（キーボードで使う人のため）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((v) => Math.min(v + 1, TUTORIAL_STEPS.length - 1));
      if (e.key === "ArrowLeft") setI((v) => Math.max(v - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        className="kit-bubble kit-bubble-plain flex max-h-[calc(100dvh-2rem)] w-full max-w-sm flex-col p-5"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-[#00447E]">
            {T("使い方")}　{i + 1} / {TUTORIAL_STEPS.length}
          </span>
          <button
            onClick={onClose}
            className="rounded-full px-3 py-1 text-sm font-medium text-slate-500 transition hover:bg-slate-100"
          >
            {T("閉じる")}
          </button>
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col items-center overflow-y-auto text-center">
          <Sample icon={step.icon} T={T} />
          <h2 id="tutorial-title" className="mt-4 text-lg font-bold leading-snug text-slate-900">
            {T(step.title)}
          </h2>
          <p className="mt-1.5 rounded-full bg-[#E5ECF2] px-3 py-1 text-[11px] font-bold text-[#00447E]">
            {T("場所")}：{T(step.where)}
          </p>
          <div className="mt-3 space-y-2 text-left text-sm leading-relaxed text-slate-700">
            {step.body.map((b) => (
              <p key={b}>{T(b)}</p>
            ))}
          </div>
          {/* 外のページへのボタン（紹介サイトなど）。地図はそのまま残るよう、別のタブで開く */}
          {step.link ? (
            <a
              href={step.link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="kit-btn kit-btn-solid mt-4 h-11 gap-1.5 px-6 text-sm font-bold"
            >
              {T(step.link.label)}
              <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          {step.link ? (
            <p className="mt-1.5 break-all text-[11px] text-slate-400">{step.link.href.replace(/^https:\/\//, "").replace(/\/$/, "")}</p>
          ) : null}
        </div>

        {/* 点。押すとその説明へ飛ぶ */}
        <div className="mt-4 flex justify-center gap-1.5">
          {TUTORIAL_STEPS.map((s, k) => (
            <button
              key={s.icon}
              onClick={() => setI(k)}
              aria-label={`${k + 1} / ${TUTORIAL_STEPS.length}：${T(s.title)}`}
              aria-current={k === i ? "step" : undefined}
              className={`h-2.5 rounded-full transition-all ${k === i ? "w-6 bg-[#00447E]" : "w-2.5 bg-[#CEDBE6]"}`}
            />
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setI((v) => Math.max(v - 1, 0))}
            disabled={i === 0}
            className="kit-btn h-11 flex-1 text-sm font-bold disabled:opacity-40"
          >
            {T("戻る")}
          </button>
          <button
            onClick={() => (last ? onClose() : setI((v) => v + 1))}
            className="kit-btn kit-btn-solid h-11 flex-[2] text-sm font-bold"
          >
            {last ? T("地図をつかう") : T("次へ")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 最初に一度だけ出す呼びかけ。右上の「？」のすぐ下に、上向きのしっぽを付けて出す。
 * 位置は Guide 側で決める（ボタンの並びが変わってもここを直さずに済むように）。
 */
export function TutorialHint({ T, onOpen, onDismiss }: { T: T; onOpen: () => void; onDismiss: () => void }) {
  return (
    <div role="status" className="kit-bubble kit-bubble-in w-52 p-3">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug">{T("はじめての方へ。ボタンの使い方を見ますか？")}</p>
        <button
          onClick={onDismiss}
          aria-label={T("閉じる")}
          className="-mr-1 -mt-1 shrink-0 rounded-full px-1.5 text-base leading-none text-slate-400 hover:text-slate-700"
        >
          ×
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <button onClick={onOpen} className="kit-btn kit-btn-solid h-9 flex-1 text-xs font-bold">
          {T("使い方を見る")}
        </button>
        <button onClick={onDismiss} className="kit-btn h-9 px-3 text-xs font-bold">
          {T("あとで")}
        </button>
      </div>
    </div>
  );
}
