import { describe, expect, it } from "vitest";
import { savePallet } from "./pallets";
import { createLimiter } from "@/lib/ai-guard";

const ok = { lengthIn: 48, widthIn: 40, heightIn: 50, weightLb: 600, flags: ["fragile" as const], source: "Scan" as const, receiptId: "", notes: "" };

describe("pallet scan", () => {
  it("saves only confirmed, complete values", async () => {
    expect((await savePallet(ok)).id).toMatch(/^PLT-/);
    expect(() => savePallet({ ...ok, weightLb: 0 })).toThrow(/weight/);
    expect(() => savePallet({ ...ok, heightIn: 0 })).toThrow(/inches/);
    expect(() => savePallet({ ...ok, flags: ["bogus" as never] })).toThrow(/flag/);
  });
  it("limits how often one client can use AI scans", () => {
    let t = 0;
    const allow = createLimiter(2, 1000, () => t);
    expect([allow("a"), allow("a"), allow("a"), allow("b")]).toEqual([true, true, false, true]);
    t = 1500;
    expect(allow("a")).toBe(true);
  });
});
