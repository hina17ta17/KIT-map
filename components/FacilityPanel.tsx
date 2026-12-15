"use client";

/**
 * 施設をさがす画面。左上の列の「★」の下のボタンから開く。
 *
 * ■ 何ができるか
 *   ・開いた時点で、すべての施設をあいうえお順に並べて見せる（探さなくても選べる）
 *   ・上の欄に入れると、名前・よみ・号館・階で絞り込む（並びはあいうえお順のまま）
 *   ・英語に切り替えているときは、施設と号館の名前を英語で出し、ABC 順に並べる。
 *     英語の名前でも日本語の名前でも探せる
 *   ・施設の横の［ズーム］を押すと、画面を閉じて、その号館まで地図が寄る
 *
 * ■ どこの情報か
 *   lib/facilities.ts。金沢工業大学の公式サイトに載っている施設だけ。
 *   データベースは使わない。そのことを画面のいちばん上に書いておく。
 *
 * ■ 入力欄に最初から文字を入れる状態（autoFocus）にしない
 *   スマホでは開いた瞬間にキーボードが出て、一覧の半分が隠れる。
 *   まず一覧を見せ、探したい人だけが欄を押す。
 */

import { Fragment, useMemo, useState } from "react";
import {
  FACILITIES,
  FACILITY_NOTE,
  buildingLabel,
  floorJa,
  kanaRow,
  letterRow,
  searchFacilities,
  type Facility,
  type Renames,
} from "@/lib/facilities";
import { floorLabelIn, placeName, type Lang } from "@/lib/i18n";

type Props = {
  /** 画面の文言を訳す（地図の画面と同じもの） */
  T: (ja: string) => string;
  onClose: () => void;
  /** その号館まで地図を寄せる（地図の建物の tempId） */
  onZoom: (buildingId: string) => void;
  /**
   * 付け替えた名前（建物ID → その人が付けた名前）。
   * 号館を付け替えていれば、その名前で出し、その名前でも元の名前でも探せる。
   */
  names?: Renames;
  /** いまの言葉。英語なら施設と号館の名前を英語で出し、英語でも探せるようにする */
  lang?: Lang;
};

export default function FacilityPanel({ T, onClose, onZoom, names = {}, lang = "ja" }: Props) {
  const [q, setQ] = useState("");
  const hits = useMemo(
    () => searchFacilities(q, FACILITIES, names, lang === "en" ? (s) => placeName("en", s) : undefined),
    [q, names, lang],
  );
  const near = hits.filter((f) => f.campus === "ogigaoka");
  const far = hits.filter((f) => f.campus === "yatsukaho");

  return (
    <div
      className="absolute inset-0 z-30 flex items-start justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
      onClick={(e) => {
        // まわりの暗いところを押したら閉じる（中の白い札を押したときは閉じない）
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-title"
        className="mt-4 flex max-h-[calc(100dvh-4rem)] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl"
      >
        <div className="mb-1 flex shrink-0 items-center justify-between">
          <h2 id="facility-title" className="text-base font-bold text-slate-900">
            {T("施設をさがす")}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full px-3 py-1 text-sm font-medium text-slate-500 transition hover:bg-slate-100"
          >
            {T("閉じる")}
          </button>
        </div>

        <p className="mb-2 shrink-0 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-500">
          {T(FACILITY_NOTE)}
        </p>

        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={T("施設名・号館・よみで探す（例：自習室、23号館）")}
          aria-label={T("施設をさがす")}
          className="mb-2 w-full shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[16px] text-slate-900 outline-none placeholder:text-[13px] placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />

        <p className="mb-1 shrink-0 text-[11px] text-slate-400">
          {q.trim() ? T("{n}件").replace("{n}", String(hits.length)) : T("あいうえお順")}
          {!q.trim() && <span className="ml-1">{T("{n}件").replace("{n}", String(FACILITIES.length))}</span>}
        </p>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {hits.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-slate-500">{T("見つかりません")}</p>
          )}

          <Rows list={near} T={T} onZoom={onZoom} names={names} lang={lang} />

          {far.length > 0 && (
            <>
              <div className="mt-3 border-t border-slate-200 px-1 pb-1 pt-2 text-[11px] font-bold text-slate-500">
                {T("やつかほリサーチキャンパス（この地図の外）")}
              </div>
              <Rows list={far} T={T} onZoom={onZoom} names={names} lang={lang} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * あいうえお順の並び。行（あ行・か行…）が変わるところに見出しを挟む。
 * 英語のときは ABC 順で、頭の文字（A・B…）が変わるところに挟む。
 */
function Rows({
  list,
  T,
  onZoom,
  names,
  lang,
}: {
  list: Facility[];
  T: Props["T"];
  onZoom: Props["onZoom"];
  names: Renames;
  lang: Lang;
}) {
  const en = lang === "en";
  const rowOf = (f: Facility | undefined) => (f ? (en ? letterRow(f.en) : kanaRow(f.yomi)) : "");
  return (
    <ul>
      {list.map((f, i) => {
        const row = rowOf(f);
        const head = row !== rowOf(list[i - 1]) || i === 0;
        // 階は分かっているものだけ出す（「7号館・1階」。分からなければ「36号館」だけ）
        // 号館は付け替えた名前があればそちら（地図・建物一覧と同じ名前）
        const place = placeName(lang, buildingLabel(f, names));
        const where = [place, floorLabelIn(lang, floorJa(f.floor))]
          .filter(Boolean)
          .join(en ? " · " : "・");
        return (
          <Fragment key={`${f.building}-${f.name}`}>
            {head && (
              <li className="px-1 pb-0.5 pt-2 text-[10px] font-bold text-slate-400">
                {row ? (en ? row : T("{0}行").replace("{0}", row)) : T("その他")}
              </li>
            )}
            <li className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-snug text-slate-900">{en ? f.en : f.name}</div>
                <div className="text-[11px] text-slate-500">{where}</div>
              </div>
              {f.buildingId ? (
                <button
                  onClick={() => onZoom(f.buildingId!)}
                  aria-label={`${place} ${T("ズーム")}`}
                  className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-[12px] font-bold text-white transition hover:bg-blue-700 active:scale-95"
                >
                  {T("ズーム")}
                </button>
              ) : (
                <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-2 text-[11px] font-bold text-slate-400">
                  {T("地図の外")}
                </span>
              )}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}
