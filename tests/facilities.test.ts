import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  FACILITIES,
  buildingLabel,
  facilityHits,
  floorJa,
  kanaRow,
  normalize,
  searchFacilities,
} from "@/lib/facilities";
import { floorLabelIn, placeName } from "@/lib/i18n";
import { search, type AppData } from "@/lib/appdata";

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

describe("階の書き方", () => {
  it("公式サイトの 1F を、地図と同じ 1階 にそろえる", () => {
    expect(floorJa("1F")).toBe("1階");
    expect(floorJa("2・3F")).toBe("2・3階");
    expect(floorJa("1F・4F")).toBe("1階・4階");
    expect(floorJa("2F（ライブラリーセンター内）")).toBe("2階（ライブラリーセンター内）");
    expect(floorJa("")).toBe("");
  });

  it("英語では 1F に戻す（いくつか並んでいても）", () => {
    expect(floorLabelIn("en", "1階")).toBe("1F");
    // 英語では「・」も「, 」にする（日本語の区切りが英語の中に残らないように）
    expect(floorLabelIn("en", "1階・4階")).toBe("1F, 4F");
    expect(floorLabelIn("en", "地下1階")).toBe("B1F");
    expect(floorLabelIn("ja", "2・3階")).toBe("2・3階");
  });

  it("階で探しても当たる（1階 でも 1F でも）", () => {
    expect(searchFacilities("1階").map((f) => f.name)).toContain("自習室");
    expect(searchFacilities("1階").map((f) => f.name)).toEqual(searchFacilities("1F").map((f) => f.name));
  });
});

describe("案内の欄で施設を探す", () => {
  it("選ぶと施設のある号館が行き先になり、階が分かれば sub に入る", () => {
    const [h] = facilityHits("自習室");
    expect(h).toMatchObject({ buildingId: "B-02", title: "自習室", sub: "1階", place: "7号館" });
  });

  it("階が書いていない施設は sub が空（案内中の札に階を出さない）", () => {
    const [h] = facilityHits("カウンセリング");
    expect(h).toMatchObject({ title: "カウンセリングセンター", sub: "", place: "36号館" });
  });

  it("よみ・カタカナでも当たる", () => {
    expect(facilityHits("がくせいしょくどう").map((h) => h.title)).toContain("学生食堂");
    expect(facilityHits("ジシュウ").map((h) => h.title)).toEqual(["自習室"]);
  });

  it("名前に当たるものを先に、号館だけに当たるものを後に", () => {
    const hits = facilityHits("23号館");
    expect(hits).toHaveLength(5);
    expect(hits.every((h) => h.buildingId === "B-04" && h.score === 3)).toBe(true);
  });

  it("やつかほ（地図の外）は案内できないので出さない", () => {
    expect(facilityHits("八束穂")).toEqual([]);
    expect(facilityHits("航空宇宙")).toEqual([]);
  });

  it("空なら何も出さない", () => {
    expect(facilityHits("")).toEqual([]);
    expect(facilityHits("  ")).toEqual([]);
  });
});

describe("号館の名前を付け替えているとき", () => {
  // 7号館（B-02）を「自習棟」、23号館（B-04）を「メイン棟」に付け替えた人
  const names = { "B-02": "自習棟", "B-04": "メイン棟" };

  it("案内の欄：付け替えた名前でその号館の施設が出る", () => {
    const hits = facilityHits("メイン棟", 8, names);
    expect(hits).toHaveLength(5);
    expect(hits.every((h) => h.buildingId === "B-04" && h.place === "メイン棟")).toBe(true);
  });

  it("案内の欄：元の名前（23号館）でも今までどおり出る。号館は付け替えた名前で出す", () => {
    const hits = facilityHits("23号館", 8, names);
    expect(hits).toHaveLength(5);
    expect(hits.every((h) => h.place === "メイン棟")).toBe(true);
  });

  it("案内の欄：施設の名前で探しても、号館は付け替えた名前で出る", () => {
    expect(facilityHits("自習室", 8, names)[0]).toMatchObject({ place: "自習棟", sub: "1階", buildingId: "B-02" });
  });

  it("付け替えていない号館は元の名前のまま", () => {
    expect(facilityHits("学生食堂", 8, names)[0].place).toBe("21号館");
    expect(buildingLabel(FACILITIES.find((f) => f.name === "学生食堂")!, names)).toBe("21号館");
  });

  it("施設をさがす画面：付け替えた名前でも元の名前でも当たる", () => {
    expect(searchFacilities("自習棟", FACILITIES, names).map((f) => f.name)).toEqual(["自習室"]);
    // 「7号館」は 17号館・27号館 などにも入っているので、自習室が含まれることだけを見る
    expect(searchFacilities("7号館", FACILITIES, names).map((f) => f.name)).toContain("自習室");
  });

  it("案内の欄の建物：付け替えた名前でも元の名前でも当たり、付け替えた名前で出る", () => {
    const data = {
      buildings: { features: [{ properties: { tempId: "B-02", name: "", code: "7" } }] },
      rooms: [],
    } as unknown as AppData;
    expect(search(data, "自習棟", 8, names).map((h) => h.title)).toEqual(["自習棟"]);
    expect(search(data, "7号館", 8, names).map((h) => h.title)).toEqual(["自習棟"]);
  });

  it("空白だけの名前は付け替えていない扱い", () => {
    expect(facilityHits("自習室", 8, { "B-02": "  " })[0].place).toBe("7号館");
  });
});

/* ---------------------------------------------------------------- 英語 */

describe("英語に切り替えたとき", () => {
  const toEn = (s: string) => placeName("en", s);

  it("すべての施設に英語の名前があり、日本語の文字が入っていない", () => {
    const bad = FACILITIES.filter((f) => !f.en || /[ぁ-ゖァ-ヺ一-鿿]/.test(f.en));
    expect(bad.map((f) => f.name)).toEqual([]);
  });

  it("施設の名前は placeName で英語になり、英語から日本語にも戻る", () => {
    expect(placeName("en", "自習室")).toBe("Study Room");
    expect(placeName("en", "学生食堂")).toBe("Student Cafeteria");
    expect(placeName("ja", "Study Room")).toBe("自習室");
    // 棟の呼び名がつく号館も、日本語が残らない
    for (const f of FACILITIES) expect(toEn(f.building), f.building).not.toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
  });

  it("階の添え書きも英語にする", () => {
    expect(floorLabelIn("en", floorJa("2F（ライブラリーセンター内）"))).toBe("2F (in the Library Center)");
    expect(floorLabelIn("en", floorJa("1F・4F"))).toBe("1F, 4F");
    expect(floorLabelIn("ja", floorJa("1F・4F"))).toBe("1階・4階");
  });

  it("施設をさがす画面は、英語の名前・号館でも当たり、ABC 順に並ぶ", () => {
    expect(searchFacilities("study room", FACILITIES, {}, toEn).map((f) => f.name)).toEqual(["自習室"]);
    expect(searchFacilities("bldg 7", FACILITIES, {}, toEn).map((f) => f.name)).toEqual(["自習室"]);
    // 日本語でも今までどおり当たる
    expect(searchFacilities("自習", FACILITIES, {}, toEn).map((f) => f.name)).toEqual(["自習室"]);
    // 日本語のときは英語では当てない（今までどおり）
    expect(searchFacilities("study room")).toEqual([]);
    const all = searchFacilities("", FACILITIES, {}, toEn).map((f) => f.en);
    expect(all).toEqual([...all].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
  });

  it("案内の欄の施設も、英語で当たる", () => {
    const hit = facilityHits("Cafeteria", 8, {}, toEn);
    expect(hit.map((h) => h.title)).toEqual(["学生食堂"]);
    expect(facilityHits("Cafeteria")).toEqual([]);
  });

  it("案内の欄の建物も、英語（Bldg. 23・Tennis Courts）で当たる", () => {
    const geo = JSON.parse(readFileSync(join(__dirname, "..", "public", "data", "buildings.geojson"), "utf8"));
    const data = { buildings: geo, rooms: [] } as unknown as AppData;
    expect(search(data, "Bldg. 23", 8, {}, toEn)[0]?.title).toBe("23号館");
    expect(search(data, "bldg23", 8, {}, toEn)[0]?.title).toBe("23号館");
    expect(search(data, "tennis", 8, {}, toEn)[0]?.title).toBe("テニスコート");
    expect(search(data, "tennis", 8, {})).toEqual([]);
  });
});
