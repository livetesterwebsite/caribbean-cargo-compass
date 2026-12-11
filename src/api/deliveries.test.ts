import { describe, expect, it } from "vitest";
import { createDelivery, getDeliveries, setDeliveryStatus } from "./deliveries";
import { getOrders } from "./orders";

const input = { consignee: "A", phone: "3055550100", address: "1 Main St", date: "2026-12-20", instructions: "", items: [{ description: "Barrel", qty: 2, price: 45 }], dropOffFee: 10, discount: 5 };

describe("stand-alone deliveries", () => {
  it("gets its own BOL number and leaves shipping orders alone", async () => {
    const before = JSON.stringify(await getOrders());
    const a = await createDelivery(input);
    const b = await createDelivery(input);
    expect(a.bol).not.toBe(b.bol);
    await setDeliveryStatus(a.id, "Completed");
    expect(JSON.stringify(await getOrders())).toBe(before);
  });
  it("never reopens a canceled delivery and keeps its record", async () => {
    const d = await createDelivery(input);
    await setDeliveryStatus(d.id, "Canceled");
    expect(() => setDeliveryStatus(d.id, "Completed")).toThrow(/cannot be changed/);
    expect((await getDeliveries()).some(x => x.bol === d.bol)).toBe(true);
  });
});
