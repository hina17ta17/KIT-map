import { afterEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";
import { PROMO_URL, TUTORIAL_KEY, TUTORIAL_STEPS, markTutorialSeen, tutorialSeen } from "@/lib/tutorial";

/*
 * 使い方（チュートリアル）。
 *
 * ■ 見張ること
 *   ・頼まれたボタン（翻訳・サーチ・お気に入り・名前の付け替え・案内・△・はじめの見え方に戻す）を、すべて説明している
 *   ・英語に切り替えても、説明が日本語のまま残らない
 *   ・一度見たら、その端末では呼びかけない
 */

describe("説明するボタン", () => {
  it("頼まれたボタンをすべて、この順で説明する。そのあと見返し方、最後は紹介サイト", () => {
    expect(TUTORIAL_STEPS.map((s) => s.icon)).toEqual([
      "lang",
      "search",
      "star",
      "tune",
      "route",
      "compass",
      "home",
      "help",
      "promo",
    ]);
  });

  it("最後の1枚に、紹介サイトへのボタンがある（https のみ）", () => {
    const last = TUTORIAL_STEPS[TUTORIAL_STEPS.length - 1];
    expect(last.link?.href).toBe(PROMO_URL);
    expect(PROMO_URL).toMatch(/^https:\/\/[^/]+\/$/);
    // ほかの説明には外へのボタンを付けない（地図から離れる入口を増やさない）
    expect(TUTORIAL_STEPS.slice(0, -1).filter((s) => s.link)).toEqual([]);
  });

  it("どの説明にも、見出し・場所・本文がある", () => {
    for (const s of TUTORIAL_STEPS) {
      expect(s.title, s.icon).not.toBe("");
      expect(s.where, s.icon).not.toBe("");
      expect(s.body.length, s.icon).toBeGreaterThan(0);
    }
  });

  it("英語に切り替えても、説明が日本語のまま残らない", () => {
    const missing = TUTORIAL_STEPS.flatMap((s) => [s.title, s.where, ...s.body, ...(s.link ? [s.link.label] : [])]).filter(
      (ja) => t("en", ja) === ja,
    );
    expect(missing).toEqual([]);
  });
});

describe("一度見たら呼びかけない", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** 試すための、端末の控え（localStorage）の代わり */
  const fakeStorage = () => {
    const box = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => box.get(k) ?? null,
        setItem: (k: string, v: string) => void box.set(k, v),
      },
    });
    return box;
  };

  it("はじめは見ていない。見たら控え、次からは見た扱い", () => {
    const box = fakeStorage();
    expect(tutorialSeen()).toBe(false);
    markTutorialSeen();
    expect(box.get(TUTORIAL_KEY)).toBe("1");
    expect(tutorialSeen()).toBe(true);
  });

  it("控えを読めない端末では、呼びかけない（毎回出て邪魔にならないように）", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
    });
    expect(tutorialSeen()).toBe(true);
    expect(() => markTutorialSeen()).not.toThrow();
  });
});
