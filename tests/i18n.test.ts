import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { dayLabel, fill, monthDay, monthDayTime, t } from "@/lib/i18n";
import { EN_SCREENS } from "@/lib/i18nScreens";

/*
 * 言葉の切り替え（lib/i18n.ts と lib/i18nScreens.ts）。
 *
 * ■ 訳し漏れを見張る
 *   T("…") に渡した日本語が英語の対応表に無いと、英語にしても日本語のまま出る。
 *   管理画面の多くがそうなっていたので、画面のファイルを読んで、
 *   対応表に無い鍵が一つも無いことを確かめる。
 */

describe("fill", () => {
  it("番号の場所に値を入れる。英語で語順が変わっても入る", () => {
    expect(fill("{0}名を「{1}」にしました", 3, "学生")).toBe("3名を「学生」にしました");
    expect(fill("Set {1} for {0} people", 3, "Student")).toBe("Set Student for 3 people");
  });

  it("値が無いところは空にする", () => {
    expect(fill("{0}{1}", "a", undefined)).toBe("a");
  });
});

describe("t", () => {
  it("管理画面の表（EN_SCREENS）も引く", () => {
    expect(t("en", "予定の確認")).toBe("Schedule check");
    expect(t("ja", "予定の確認")).toBe("予定の確認");
  });

  it("言葉の無い切れはしは、記号だけ英語に直す", () => {
    expect(t("en", "{0}（{1}）")).toBe(EN_SCREENS["{0}（{1}）"]);
    expect(t("en", "（{0}）")).toBe("({0})");
    expect(t("en", "：")).toBe(": ");
  });

  it("表に無い言葉は日本語のまま返す（消えるより読めるほうがよい）", () => {
    expect(t("en", "表に無い言葉")).toBe("表に無い言葉");
  });

  it("文字でないものが来ても落ちない", () => {
    expect(t("en", undefined as unknown as string)).toBeUndefined();
    expect(t("en", "")).toBe("");
  });
});

describe("日付の書き方", () => {
  const d = new Date(2026, 8, 8, 10, 23); // 2026-09-08（火）10:23
  it("日本語と英語", () => {
    expect(monthDay(d, "ja")).toBe("9月8日");
    expect(monthDay(d, "en")).toBe("Sep 8");
    expect(monthDayTime(d, "en")).toBe("Sep 8 10:23");
    expect(dayLabel(d, "ja")).toBe("9月8日（火）");
    expect(dayLabel(d, "ja", true)).toBe("9月8日(火)");
    expect(dayLabel(d, "en")).toBe("Tue, Sep 8");
  });
});

describe("訳し漏れ", () => {
  it("英語の訳に、鍵と同じ番号（{0} など）が入っている", () => {
    const bad = Object.entries(EN_SCREENS).filter(([k, v]) => {
      const a = (k.match(/\{\w+\}/g) ?? []).sort().join();
      const b = (v.match(/\{\w+\}/g) ?? []).sort().join();
      return a !== b;
    });
    expect(bad).toEqual([]);
  });

  it("画面で T(\"…\") に渡している日本語は、すべて英語の対応表にある", () => {
    const ROOT = join(__dirname, "..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx$/.test(name) && !/\.dev\.tsx$/.test(name)) files.push(p);
      }
    };
    walk(join(ROOT, "app"));
    walk(join(ROOT, "components"));

    const LETTER = /[ぁ-ゖァ-ヺー㐀-鿿]/;
    const missing: string[] = [];
    for (const file of files) {
      // 作図の道具は手元で使うだけで、配る画面ではない
      if (/MapEditor|PerfHud/.test(file)) continue;
      const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const visit = (n: ts.Node) => {
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "T") {
          const a = n.arguments[0];
          if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) && LETTER.test(a.text)) {
            if (t("en", a.text) === a.text) missing.push(`${file.slice(ROOT.length + 1)}: ${a.text}`);
          }
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
    expect(missing).toEqual([]);
  });
});
