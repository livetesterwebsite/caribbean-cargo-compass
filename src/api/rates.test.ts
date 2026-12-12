import { describe, expect, it } from "vitest";
import { bookQuote, createQuote, rateCards, updateRateCard } from "./rates";
import { orderTotal } from "@/mocks/data";
import { getOrders } from "./orders";

const who = { shipper: "A", shipperPhone: "3055550100", consignee: "B", consigneePhone: "5925550100" };

describe("rates and quotes", () => {
  it("prices from the rate card and books once at the quoted total", async () => {
    const port = rateCards[0]!.port;
    await updateRateCard(port, { perCubicFoot: 10, minPerItem: 45, handling: 25, pickupFee: 35, insurancePct: 2 });
    const q = await createQuote({ port, pickup: true, declaredValue: 1000, items: [{ qty: 2, commodity: "Barrel", weight: 50, cubicFeet: 10 }, { qty: 1, commodity: "Box", weight: 5, cubicFeet: 1 }] });
    expect(q.total).toBe(200 + 45 + 35 + 25 + 20);
    await updateRateCard(port, { perCubicFoot: 99 });
    const order = await bookQuote(q.id, who);
    expect(orderTotal(order)).toBe(q.total);
    expect((await getOrders())[0]!.status).toBe("Pending");
    await expect(bookQuote(q.id, who)).rejects.toThrow(/already booked/);
  });
  it("rejects bad input", () => {
    expect(() => createQuote({ port: "", pickup: false, declaredValue: 0, items: [] })).toThrow();
    expect(() => updateRateCard(rateCards[0]!.port, { handling: -1 })).toThrow(/zero or more/);
  });
});
