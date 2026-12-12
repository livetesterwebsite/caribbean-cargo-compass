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

import { availableOf, emptyItems, adjustStock } from "./empties";
describe("empties stock", () => {
  const line = (qty: number) => ({ ...input, items: [{ itemId: "EMP-2", description: "", qty, price: 0 }] });
  const bin = () => emptyItems.find(i => i.id === "EMP-2")!;
  it("reserves on schedule, deducts on completion, releases on cancel, and never oversells", async () => {
    const start = availableOf(bin());
    expect(() => createDelivery(line(start + 1))).toThrow(/available/);
    expect(availableOf(bin())).toBe(start);
    const a = await createDelivery(line(2));
    expect(a.items[0]).toMatchObject({ description: "Storage bin", price: 35 });
    expect(availableOf(bin())).toBe(start - 2);
    const stockBefore = bin().stock;
    await setDeliveryStatus(a.id, "Completed");
    expect([bin().stock, availableOf(bin())]).toEqual([stockBefore - 2, start - 2]);
    const b = await createDelivery(line(3));
    await setDeliveryStatus(b.id, "Canceled");
    expect(availableOf(bin())).toBe(start - 2);
  });
  it("refuses to remove stock that is reserved", async () => {
    const d = await createDelivery(line(1));
    expect(() => adjustStock("EMP-2", -bin().stock, "Lost")).toThrow(/reserved/);
    await setDeliveryStatus(d.id, "Canceled");
  });
});
