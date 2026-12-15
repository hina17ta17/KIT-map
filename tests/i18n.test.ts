import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { EN, fill, t } from "@/lib/i18n";

/*
 * 言葉の切り替え（lib/i18n.ts）。
 *
 * ■ 訳し漏れを見張る
 *   T("…") に渡した日本語が英語の対応表に無いと、英語にしても日本語のまま出る。
 *   画面のファイルを読んで、対応表に無い鍵が一つも無いことを確かめる。
 *
 * ■ 使わない言葉を見張る
 *   対応表は配信されるファイルにそのまま載る。画面から消した言葉が
 *   残っていると、そのぶん重くなる（2026-12-15 に 1,500 個あまりを外した）。
 *   コードにもデータにも出てこない鍵が無いことも確かめる。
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
  it("英語のときだけ対応表を引く", () => {
    expect(t("en", "案内")).toBe("Route");
    expect(t("ja", "案内")).toBe("案内");
  });

  it("言葉の無い切れはしは、記号だけ英語に直す", () => {
    expect(t("en", "{0}（{1}）")).toBe("{0} ({1})");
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

describe("訳し漏れ", () => {
  it("英語の訳に、鍵と同じ番号（{0} など）が入っている", () => {
    const bad = Object.entries(EN).filter(([k, v]) => {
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

  it("対応表の鍵は、どれも画面のコードか地図データのどこかに出てくる", () => {
    const ROOT = join(__dirname, "..");
    const seen = new Set<string>();
    const walk = (dir: string, f: (p: string) => void) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p, f);
        else f(p);
      }
    };
    const code = (p: string) => {
      if (!/\.tsx?$/.test(p) || /[\\/]i18n\.ts$/.test(p)) return;
      const kind = p.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
      const sf = ts.createSourceFile(p, readFileSync(p, "utf8"), ts.ScriptTarget.Latest, true, kind);
      const visit = (n: ts.Node) => {
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) seen.add(n.text);
        if (ts.isJsxText(n)) seen.add(n.text.trim());
        if (ts.isTemplateExpression(n)) {
          seen.add(n.head.text);
          for (const s of n.templateSpans) seen.add(s.literal.text);
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    };
    for (const dir of ["app", "components", "lib"]) walk(join(ROOT, dir), code);
    // 建物や部屋の名前は地図データから来る
    const data = (x: unknown): void => {
      if (typeof x === "string") seen.add(x);
      else if (Array.isArray(x)) x.forEach(data);
      else if (x && typeof x === "object") Object.values(x).forEach(data);
    };
    walk(join(ROOT, "public", "data"), (p) => {
      if (/\.(geo)?json$/.test(p)) data(JSON.parse(readFileSync(p, "utf8")));
    });
    expect(Object.keys(EN).filter((k) => !seen.has(k))).toEqual([]);
  });
});
