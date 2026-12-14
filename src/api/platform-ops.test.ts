import { describe, expect, it } from "vitest";
import { acceptTerms, latestTerms, openIncident, publishTerms, serviceLevels, updateIncident, whatsappStatus } from "./platform-ops";
import { getSystemStatus } from "./platform";
import { updateCompany, createCompany } from "./admin";
import { updatePlan } from "./billing-admin";

describe("WhatsApp terms", () => {
  it("needs the current version accepted, and a new version resets acceptance", async () => {
    const c = await createCompany({ name: "WA Test Co", plan: "Growth" }, "t");
    await updateCompany(c.id, { status: "Active" }, "t");
    expect(whatsappStatus(c.id).reason).toBe("Terms not accepted");
    expect(() => acceptTerms(c.id, 99, "Sam")).toThrow(/current version/);
    expect(() => acceptTerms(c.id, latestTerms().version, " ")).toThrow(/name/);
    await acceptTerms(c.id, latestTerms().version, "Sam");
    expect(whatsappStatus(c.id).allowed).toBe(true);
    expect(() => acceptTerms(c.id, latestTerms().version, "Sam")).toThrow(/already/);
    expect(() => publishTerms("short", "t")).toThrow(/at least/);
    await publishTerms("Updated terms for WhatsApp messaging, version two.", "t");
    expect(whatsappStatus(c.id)).toMatchObject({ allowed: false, reason: "Needs the new terms accepted" });
    await acceptTerms(c.id, latestTerms().version, "Sam");
    await updatePlan("Growth", { features: { whatsapp: false } });
    expect(whatsappStatus(c.id).reason).toBe("Plan does not include WhatsApp");
    await updatePlan("Growth", { features: { whatsapp: true } });
    await updateCompany(c.id, { status: "Suspended" }, "t", "test");
    expect(whatsappStatus(c.id).allowed).toBe(false);
  });
});

describe("incidents", () => {
  it("follows the worst open incident and keeps resolved ones final", async () => {
    await expect(openIncident({ service: "Email", title: " ", level: "degraded", note: "" }, "t")).rejects.toThrow(/title/);
    const a = await openIncident({ service: "Email", title: "Slow", level: "degraded", note: "" }, "t");
    const b = await openIncident({ service: "Email", title: "Down", level: "outage", note: "Provider down" }, "t");
    expect(serviceLevels.Email).toBe("outage");
    expect((await getSystemStatus()).level).toBe("outage");
    await expect(updateIncident(b.id, " ", "t", true)).rejects.toThrow(/note/);
    await updateIncident(b.id, "Restored", "t", true);
    expect(serviceLevels.Email).toBe("degraded");
    await updateIncident(a.id, "Back to normal", "t", true);
    expect(serviceLevels.Email).toBe("operational");
    expect((await getSystemStatus()).level).toBe("operational");
    await expect(updateIncident(a.id, "again", "t", false)).rejects.toThrow(/resolved/);
  });
});
