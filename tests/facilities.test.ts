import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FACILITIES, kanaRow, normalize, searchFacilities } from "@/lib/facilities";

/*
 * 施設をさがす画面のデータ（lib/facilities.ts）。
 *
 * ■ 見張ること
 *   ・開いたときの並びが、あいうえお順になっている
 *   ・ひらがな／カタカナ／全角／半角のどれで探しても当たる
 *   ・［ズーム］の行き先が、地図の建物に本当にある（無いと押しても動かない）
 */

describe("施設の一覧", () => {
  it("公式サイトの一覧の数（扇が丘 36・やつかほ 17）", () => {
    expect(FACILITIES.filter((f) => f.campus === "ogigaoka")).toHaveLength(36);
    expect(FACILITIES.filter((f) => f.campus === "yatsukaho")).toHaveLength(17);
  });

  it("よみは、ひらがなと「ー」だけ", () => {
    const bad = FACILITIES.filter((f) => !/^[ぁ-ゖー]+$/.test(f.yomi));
    expect(bad.map((f) => f.name)).toEqual([]);
  });

  it("扇が丘の施設は、すべて地図の建物に寄れる。やつかほは地図の外", () => {
    const geo = JSON.parse(readFileSync(join(__dirname, "..", "public", "data", "buildings.geojson"), "utf8"));
    const ids = new Set(geo.features.map((f: { properties: { tempId: string } }) => f.properties.tempId));
    for (const f of FACILITIES) {
      if (f.campus === "ogigaoka") expect(ids.has(f.buildingId), `${f.name} → ${f.buildingId}`).toBe(true);
      else expect(f.buildingId).toBeNull();
    }
  });

  it("号館の番号が、寄る先の建物の番号と合っている", () => {
    const geo = JSON.parse(readFileSync(join(__dirname, "..", "public", "data", "buildings.geojson"), "utf8"));
    const byId = new Map<string, { code?: string; name?: string }>(
      geo.features.map((f: { properties: { tempId: string; code?: string; name?: string } }) => [f.properties.tempId, f.properties]),
    );
    for (const f of FACILITIES.filter((x) => x.buildingId)) {
      const p = byId.get(f.buildingId!)!;
      const no = f.building.match(/\d+/)![0];
      // LC(6号館) は番号を持たないので、名前に 6号館 と入っていればよい
      expect(p.code === no || (p.name ?? "").includes(`${no}号館`), `${f.name}`).toBe(true);
    }
  });
});

describe("あいうえお順", () => {
  it("何も入れないときは、すべてをあいうえお順で出す", () => {
    const all = searchFacilities("");
    expect(all).toHaveLength(FACILITIES.length);
    const ogi = all.filter((f) => f.campus === "ogigaoka").map((f) => f.name);
    expect(ogi.slice(0, 3)).toEqual(["i2lab", "五十嵐威暢アーカイブ", "イノベーションホール"]);
    expect(ogi.at(-1)).toBe("Yショップ アクア店");
    // 漢字の文字の順ではなく、読みの順（がくせい → じしゅう）
    expect(ogi.indexOf("学生食堂")).toBeLessThan(ogi.indexOf("自習室"));
  });

  it("行（あ行・か行…）の見出し", () => {
    expect(kanaRow("がくせいしょくどう")).toBe("か");
    expect(kanaRow("ぴーえむしー")).toBe("は");
    expect(kanaRow("わいしょっぷ")).toBe("わ");
  });
});

describe("探す", () => {
  it("名前・よみ・号館・階で当たる", () => {
    expect(searchFacilities("自習").map((f) => f.name)).toEqual(["自習室"]);
    expect(searchFacilities("じしゅう").map((f) => f.name)).toEqual(["自習室"]);
    expect(searchFacilities("23号館").every((f) => f.building === "23号館")).toBe(true);
    expect(searchFacilities("23号館")).toHaveLength(5);
  });

  it("カタカナ・全角・大文字小文字・空白の違いを気にしない", () => {
    expect(normalize("ＡＩ ラボ")).toBe(normalize("aiらぼ"));
    expect(searchFacilities("ライブラリー").map((f) => f.name)).toContain("ライブラリーセンター");
    expect(searchFacilities("らいぶらりー").map((f) => f.name)).toContain("ライブラリーセンター");
    expect(searchFacilities("ｃｈａｌｌｅｎｇｅ").map((f) => f.name)).toEqual(["Challenge Lab"]);
  });

  it("当たらなければ空", () => {
    expect(searchFacilities("存在しない施設")).toEqual([]);
  });
});
