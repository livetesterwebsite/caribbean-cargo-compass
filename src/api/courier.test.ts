import { describe, expect, it } from "vitest";
import { assignPackage, createPreAlert, notices, receivePackage, setCourierEnabled, signupCourier } from "./courier";

const invoice = { name: "inv.pdf", type: "application/pdf", size: 1000, data: "data:application/pdf;base64,AA==" };
const alert = (tracking: string) => ({ account: "BX-10482", retailer: "Shop", tracking, description: "Shoes", value: 50, invoice });

describe("courier", () => {
  it("creates unique BX accounts and refuses duplicate emails", async () => {
    const a = await signupCourier({ name: "Test User", email: "t@example.com", phone: "5925550100", country: "Guyana" });
    expect(a.number).toMatch(/^BX-\d{5}$/);
    expect(() => signupCourier({ name: "Other", email: "T@example.com", phone: "5925550100", country: "Guyana" })).toThrow(/exists/);
  });
  it("needs a valid invoice and one pre-alert per tracking number", async () => {
    expect(() => createPreAlert({ ...alert("ZZ111111"), invoice: null })).toThrow(/invoice/);
    expect(() => createPreAlert({ ...alert("ZZ111111"), invoice: { ...invoice, type: "text/html" } })).toThrow(/PNG/);
    await createPreAlert(alert("ZZ111111"));
    expect(() => createPreAlert(alert("zz 111111"))).toThrow(/already/);
  });
  it("matches received packages to pre-alerts and flags conflicts", async () => {
    await createPreAlert(alert("YY222222"));
    expect(() => receivePackage({ tracking: "YY222222", account: "BX-99999", weightLb: 2, note: "" })).toThrow(/No account/);
    const other = await signupCourier({ name: "Another", email: "a2@example.com", phone: "5925550100", country: "Guyana" });
    expect(() => receivePackage({ tracking: "YY222222", account: other.number, weightLb: 2, note: "" })).toThrow(/belongs to BX-10482/);
    const p = await receivePackage({ tracking: "YY222222", account: "", weightLb: 2, note: "" });
    expect(p.account).toBe("BX-10482");
    expect(notices[0]!.account).toBe("BX-10482");
    expect(() => receivePackage({ tracking: "YY222222", account: "", weightLb: 2, note: "" })).toThrow(/already received/);
    const loose = await receivePackage({ tracking: "XX333333", account: "", weightLb: 1, note: "" });
    expect(loose.account).toBeNull();
    await assignPackage(loose.id, other.number);
    expect(() => assignPackage(loose.id, "BX-10482")).toThrow(/already/);
  });
  it("can be switched off for a company", async () => {
    await setCourierEnabled(false);
    expect(() => signupCourier({ name: "N", email: "n@example.com", phone: "5925550100", country: "Guyana" })).toThrow(/switched off/);
    await setCourierEnabled(true);
  });
});
