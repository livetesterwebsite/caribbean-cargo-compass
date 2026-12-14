import { describe, expect, it } from "vitest";
import { canAccess, createCompany, createUser, setUserActive, setUserLevel, updateCompany, users } from "./admin";

describe("companies", () => {
  it("creates trials, blocks duplicate names, and needs a reason to suspend", async () => {
    const c = await createCompany({ name: "Test Freight Co", plan: "Growth" }, "t");
    expect(c.status).toBe("Trial");
    expect(() => createCompany({ name: "test freight co", plan: "Starter" }, "t")).toThrow(/exists/);
    expect(() => updateCompany(c.id, { status: "Suspended" }, "t", " ")).toThrow(/reason/);
    expect((await updateCompany(c.id, { status: "Suspended" }, "t", "Unpaid")).status).toBe("Suspended");
    expect((await updateCompany(c.id, { status: "Active" }, "t")).status).toBe("Active");
  });
});

describe("users and access levels", () => {
  it("lower levels cannot open higher-level features", () => {
    expect(canAccess(1, "Warehouse receipts and tally")).toBe(true);
    expect(canAccess(1, "Payments, ledger and invoices")).toBe(false);
    expect(canAccess(3, "Payments, ledger and invoices")).toBe(true);
    expect(canAccess(3, "Users and company settings")).toBe(false);
    expect(canAccess(null, "Orders and BOLs")).toBe(false);
  });
  it("validates new users", () => {
    const co = users.find(u => u.companyId)!.companyId;
    expect(() => createUser({ name: "A", email: "bad", role: "staff", companyId: co, level: 1 })).toThrow(/valid email/);
    expect(() => createUser({ name: "A", email: "a@x.com", role: "staff", companyId: co, level: null })).toThrow(/level/);
    expect(() => createUser({ name: "A", email: "a@x.com", role: "customer", companyId: co, level: 2 })).toThrow(/Only staff/);
    expect(() => createUser({ name: "A", email: "a@x.com", role: "superadmin", companyId: co, level: null })).toThrow(/does not belong/);
    expect(() => createUser({ name: "A", email: users[1]!.email, role: "staff", companyId: co, level: 1 })).toThrow(/exists/);
  });
  it("keeps at least one company admin and one super admin", async () => {
    const admin = users.find(u => u.level === 4)!;
    expect(() => setUserActive(admin.id, false)).toThrow(/company admin/);
    expect(() => setUserLevel(admin.id, 2)).toThrow(/company admin/);
    const second = await createUser({ name: "Second", email: "second@x.com", role: "staff", companyId: admin.companyId, level: 4 });
    await setUserLevel(admin.id, 2);
    expect(() => setUserActive(second.id, false)).toThrow(/company admin/);
    expect(() => setUserActive(users.find(u => u.role === "superadmin")!.id, false)).toThrow(/super admin/);
  });
});
