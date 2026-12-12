import { describe, expect, it } from "vitest";
import { createPreAlert, receivePackage } from "./courier";
import { billPackages, collectPackages, courierRates, markReady, payCourierInvoice, updateCourierRate } from "./courier-billing";

const invoice = { name: "i.pdf", type: "application/pdf", size: 10, data: "data:application/pdf;base64,AA==" };

describe("courier billing and pickup", () => {
  it("bills by country rate with insurance, and releases only after full payment", async () => {
    await updateCourierRate("Guyana", { perLb: 4, minCharge: 10, handling: 5, insurancePct: 2 });
    await createPreAlert({ account: "BX-10482", retailer: "Shop", tracking: "BB444444", description: "Phone", value: 500, insure: true, invoice });
    const p = await receivePackage({ tracking: "BB444444", account: "", weightLb: 2.2, note: "" });
    expect(() => billPackages("BX-10482", [p.id, "PKG-999"])).toThrow(/Choose received/);
    const inv = await billPackages("BX-10482", [p.id]);
    expect(inv.total).toBe(3 * 4 + 5 + 10);
    expect(() => billPackages("BX-10482", [p.id])).toThrow(/already billed|not already/);
    expect(() => collectPackages(inv.id, "Sam")).toThrow(/ready/);
    await markReady(inv.id);
    expect(() => collectPackages(inv.id, "Sam")).toThrow(/Balance/);
    expect(() => payCourierInvoice(inv.id, 1000, "Cash")).toThrow(/balance/);
    await payCourierInvoice(inv.id, inv.total, "Cash");
    expect(() => collectPackages(inv.id, " ")).toThrow(/name/);
    await collectPackages(inv.id, "Sam");
    expect(() => collectPackages(inv.id, "Sam")).toThrow(/ready/);
  });
  it("rejects negative rates", () => {
    expect(() => updateCourierRate(courierRates[0]!.country, { perLb: -1 })).toThrow(/zero or more/);
  });
});
