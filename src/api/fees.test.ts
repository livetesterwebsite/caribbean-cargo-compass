import { describe, expect, it } from "vitest";
import { applyStorage, setCollect } from "./fees";
import { feeSettings, storageDue } from "./fee-settings";
import { cloneOrder, getOrder, getOrders, updateOrder } from "./orders";
import { orderTotal, type Order } from "@/mocks/data";

const base = (cuft: number, since: string) => ({ bookDate: since, items: [{ qty: 1, cubicFeet: cuft }] }) as unknown as Order;

describe("storage and collect fees", () => {
  it("charges nothing inside the free days, a capped daily fee after, and per cubic foot for large cargo", () => {
    expect(storageDue(base(10, "2026-12-01"), "2026-12-15").amount).toBe(0);
    expect(storageDue(base(10, "2026-12-01"), "2026-12-20").amount).toBe(5 * feeSettings.dailyFee);
    expect(storageDue(base(10, "2026-01-01"), "2026-12-01").amount).toBeLessThanOrEqual(12 * feeSettings.monthlyCap);
    expect(storageDue(base(30, "2026-12-01"), "2026-12-20").amount).toBeCloseTo(5 * 0.4 * 30, 2);
  });
  it("adds the collect fee to the total and keeps it in step with edits", async () => {
    const o = await cloneOrder((await getOrders())[0]!.id);
    const before = orderTotal(o);
    await setCollect(o.id, true);
    const fresh = async () => (await getOrder(o.id))!;
    expect((await fresh()).collectFee).toBe(Math.max(feeSettings.collectMin, (before * feeSettings.collectPct) / 100));
    await updateOrder(o.id, { handling: o.handling + 100 });
    expect(orderTotal(await fresh())).toBeCloseTo((before + 100) * 1.2, 1);
    await updateOrder(o.id, { status: "Cancelled" });
    expect(() => setCollect(o.id, false)).toThrow(/cannot change/);
    expect(() => applyStorage(o.id)).toThrow(/warehouse/);
  });
});
