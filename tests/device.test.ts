import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * 確かめ済みの端末（lib/device.ts）。
 * データベースの代わりに、rpc の答えを手で用意して試す。
 */
const rpc = vi.fn();
const aal = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  supabaseReady: true,
  createClient: () => ({ rpc, auth: { mfa: { getAuthenticatorAssuranceLevel: aal } } }),
}));

import { checkDevice, isTrustedDevice, rememberDevice, TRUSTED_KEY } from "@/lib/device";

const m = new Map<string, string>();
const storage = {
  getItem: (k: string) => m.get(k) ?? null,
  setItem: (k: string, v: string) => void m.set(k, v),
  removeItem: (k: string) => void m.delete(k),
};

function saved() {
  return JSON.parse(m.get(TRUSTED_KEY) ?? "{}") as Record<string, { t: string; at: number }>;
}

beforeEach(() => {
  m.clear();
  rpc.mockReset();
  aal.mockReset();
  aal.mockResolvedValue({ data: { currentLevel: "aal1" } });
  vi.stubGlobal("window", { localStorage: storage });
});
afterEach(() => vi.unstubAllGlobals());

describe("6桁を確かめたあと", () => {
  it("データベースが作った合言葉を、その人の席にだけしまう", async () => {
    rpc.mockResolvedValueOnce({ data: "tok-a", error: null });
    await rememberDevice("user-a");
    expect(rpc).toHaveBeenCalledWith("register_trusted_device", { p_old: null });
    expect(saved()["user-a"].t).toBe("tok-a");
    expect(isTrustedDevice("user-a")).toBe(true);
    expect(isTrustedDevice("user-b")).toBe(false);
  });

  it("前の合言葉があれば、取り替えてもらう", async () => {
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "old", at: Date.now() } }));
    rpc.mockResolvedValueOnce({ data: "new", error: null });
    await rememberDevice("user-a");
    expect(rpc).toHaveBeenCalledWith("register_trusted_device", { p_old: "old" });
    expect(saved()["user-a"].t).toBe("new");
  });

  it("データベースに断られたら、何も覚えない", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001" } });
    await rememberDevice("user-a");
    expect(isTrustedDevice("user-a")).toBe(false);
  });
});

describe("次に入ったとき", () => {
  it("6桁を確かめたログインなら、そのまま通す", async () => {
    aal.mockResolvedValue({ data: { currentLevel: "aal2" } });
    expect(await checkDevice("user-a")).toBe("ok");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("合言葉をデータベースが認めたら通す", async () => {
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "tok-a", at: Date.now() } }));
    rpc
      .mockResolvedValueOnce({ data: false, error: null }) // session_trusted
      .mockResolvedValueOnce({ data: true, error: null }); // use_trusted_device
    expect(await checkDevice("user-a")).toBe("ok");
    expect(rpc).toHaveBeenLastCalledWith("use_trusted_device", { p_token: "tok-a" });
  });

  it("別の人の合言葉は見せない（同じ端末でも6桁を求める）", async () => {
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "tok-a", at: Date.now() } }));
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await checkDevice("user-b")).toBe("need-code");
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("データベースに認められなかった合言葉は消す", async () => {
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "tok-a", at: Date.now() } }));
    rpc
      .mockResolvedValueOnce({ data: false, error: null })
      .mockResolvedValueOnce({ data: false, error: null });
    expect(await checkDevice("user-a")).toBe("need-code");
    expect(isTrustedDevice("user-a")).toBe(false);
  });

  it("60日を過ぎた覚えは使わない", async () => {
    const old = Date.now() - 61 * 86_400_000;
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "tok-a", at: old } }));
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await checkDevice("user-a")).toBe("need-code");
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("つながらなかったときは、決めつけずに error を返す", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "08006" } });
    expect(await checkDevice("user-a")).toBe("error");
  });

  it("データベースがまだ古い（関数が無い）ときは、前と同じく端末の印で決める", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    expect(await checkDevice("user-a")).toBe("need-code");
    m.set(TRUSTED_KEY, JSON.stringify({ "user-a": { t: "", at: Date.now() } }));
    expect(await checkDevice("user-a")).toBe("ok");
  });
});
