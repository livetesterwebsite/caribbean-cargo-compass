import { describe, expect, it } from "vitest";
import { ledger, recordPayment, reversePayment } from "./payments";
import { cloneOrder, getOrders } from "./orders";

const balanced = () => { const t = ledger(); expect(t.charged - t.collected).toBeCloseTo(t.outstanding - t.credit, 2); };

describe("payments and ledger", () => {
  it("reconciles through payment and reversal, and rejects overpayment", async () => {
    balanced();
    const o = await cloneOrder((await getOrders())[0]!.id);
    expect(() => recordPayment(o.id, 1_000_000, "Cash", "2026-12-11")).toThrow(/balance/);
    const p = await recordPayment(o.id, 10, "Cash", "2026-12-11");
    balanced();
    await reversePayment(p.id);
    expect(() => reversePayment(p.id)).toThrow(/already/);
    balanced();
  });
});
