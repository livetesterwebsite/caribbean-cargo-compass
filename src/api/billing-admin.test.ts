import { describe, expect, it } from "vitest";
import { generateAll, generateInvoice, getPlatformInvoices, plans, prices, recordCompanyPayment, setPrice, statusOf, updatePlan } from "./billing-admin";
import { createCompany, updateCompany } from "./admin";
import { companies } from "@/mocks/data";

describe("packages, pricing and company payments", () => {
  it("validates plan edits", async () => {
    expect(() => updatePlan("Starter", { monthlyPrice: -1 })).toThrow(/zero or more/);
    expect(() => updatePlan("Starter", { includedUsers: 2.5 })).toThrow(/whole/);
    expect((await updatePlan("Starter", { features: { palletScan: true } })).features.palletScan).toBe(true);
    await updatePlan("Starter", { features: { palletScan: false } });
  });
  it("records price changes and rejects no-ops", async () => {
    await setPrice("extraOrder", 1, "t");
    expect(prices.extraOrder).toBe(1);
    expect(() => setPrice("extraOrder", 1, "t")).toThrow(/unchanged/);
    expect(() => setPrice("extraUser", -1, "t")).toThrow(/zero or more/);
  });
  it("bills the plan plus overage once a month, and later price changes do not alter it", async () => {
    const c = await createCompany({ name: "Billing Test Co", plan: "Starter" }, "t");
    await updateCompany(c.id, { status: "Active" }, "t");
    companies.find(x => x.id === c.id)!.orders = plans[0]!.includedOrders + 10;
    await setPrice("extraOrder", 2, "t");
    const inv = await generateInvoice(c.id, "2026-12");
    expect(inv.total).toBe(plans[0]!.monthlyPrice + 20);
    await setPrice("extraOrder", 9, "t");
    expect((await getPlatformInvoices()).find(i => i.id === inv.id)!.total).toBe(plans[0]!.monthlyPrice + 20);
    expect(() => generateInvoice(c.id, "2026-12")).toThrow(/already/);
    expect(() => generateInvoice(c.id, "Dec")).toThrow(/Month must/);
  });
  it("takes partial then full payment, never overpays, and flags overdue", async () => {
    const c = await createCompany({ name: "Pay Test Co", plan: "Growth" }, "t");
    await updateCompany(c.id, { status: "Active" }, "t");
    const inv = await generateInvoice(c.id, "2020-01");
    expect(statusOf(inv)).toBe("Overdue");
    expect(() => recordCompanyPayment(inv.id, inv.total + 1, "Cash")).toThrow(/balance/);
    await recordCompanyPayment(inv.id, 10, "Cash");
    await recordCompanyPayment(inv.id, inv.total - 10, "Cash");
    expect(statusOf((await getPlatformInvoices()).find(i => i.id === inv.id)!)).toBe("Paid");
    await updateCompany(c.id, { status: "Suspended" }, "t", "test");
    expect(() => generateInvoice(c.id, "2020-02")).toThrow(/suspended/);
    expect(await generateAll("2026-11")).toBeGreaterThan(0);
  });
});
