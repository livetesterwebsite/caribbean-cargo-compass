import { describe, expect, it } from "vitest";
import { getAudit } from "./audit";
import { getSettings, updateSettings } from "./settings";
import { getAlerts } from "./notifications";
import { setCustoms } from "./compliance";
import { recordPayment } from "./payments";
import { cloneOrder, getOrders, cancelOrder } from "./orders";
import { getCourierSettings } from "./courier";

describe("audit log", () => {
  it("records status changes, payments and customs, newest first", async () => {
    const o = await cloneOrder((await getOrders())[0]!.id);
    await recordPayment(o.id, 5, "Cash", "2026-12-12");
    await setCustoms(o.id, "Hold", "Missing invoice", "tester");
    await cancelOrder(o.id, "Customer request", "tester");
    const log = await getAudit();
    expect(log.slice(0, 3).map(e => e.action)).toEqual(["BOL status", "Customs", "Payment"]);
    expect(log[0]).toMatchObject({ subject: o.bol, user: "tester" });
  });
});

describe("settings", () => {
  it("validates, saves, shares the warehouse address with courier, and audits", async () => {
    expect(() => updateSettings({ email: "nope" })).toThrow(/valid email/);
    expect(() => updateSettings({ name: " " })).toThrow(/company name/);
    expect(() => updateSettings({ invoiceFooter: "x".repeat(301) })).toThrow(/300/);
    await updateSettings({ warehouseAddress: "1 Dock Rd, Miami, FL" });
    expect((await getCourierSettings()).warehouseAddress).toBe("1 Dock Rd, Miami, FL");
    expect((await getSettings()).warehouseAddress).toBe("1 Dock Rd, Miami, FL");
    expect((await getAudit())[0]).toMatchObject({ action: "Settings changed", detail: "warehouseAddress" });
  });
});

describe("notifications", () => {
  it("raises a customs alert and clears it when cleared", async () => {
    const o = await cloneOrder((await getOrders())[0]!.id);
    await setCustoms(o.id, "Hold", "Docs", "t");
    expect((await getAlerts()).some(a => a.id === `cus-${o.id}`)).toBe(true);
    await setCustoms(o.id, "Cleared", "Docs in", "t");
    expect((await getAlerts()).some(a => a.id === `cus-${o.id}`)).toBe(false);
  });
});
