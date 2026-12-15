import { describe, expect, it } from "vitest";
import { agents, createAgent, setAgentActive, updateAgent } from "./agents";
import { runReport } from "./reports";
import { findCargo } from "./inventory";
import { receiveCargo } from "./operations";
import { AGENTS, orders, PORTS } from "@/mocks/data";
import { toCsv } from "@/lib/csv";

describe("agents", () => {
  it("validates, keeps the order form's list in step, and blocks deactivating agents with open BOLs", async () => {
    expect(() => createAgent({ name: "X", ports: [], contact: "", phone: "", email: "", address: "" })).toThrow(/agent name/);
    expect(() => createAgent({ name: "Port Co", ports: [], contact: "", phone: "", email: "", address: "" })).toThrow(/port/);
    const a = await createAgent({ name: "Test Agency", ports: [PORTS[0]!.name], contact: "Sam", phone: "5925550100", email: "t@x.com", address: "" });
    expect(AGENTS).toContain("Test Agency");
    expect(() => createAgent({ ...a, name: "test agency" })).toThrow(/exists/);
    expect(() => updateAgent(a.id, { email: "bad" })).toThrow(/email/);
    const busy = agents.find(x => orders.some(o => o.agent === x.name && !["Delivered", "Cancelled"].includes(o.status)))!;
    expect(() => setAgentActive(busy.id, false)).toThrow(/open BOL/);
    await setAgentActive(a.id, false);
    expect(AGENTS).not.toContain("Test Agency");
  });
});

describe("reports", () => {
  it("checks dates, totals shipments by status, and escapes CSV formulas", async () => {
    await expect(runReport("shipments-status", "2026-12-31", "2026-01-01")).rejects.toThrow(/start date/);
    const r = await runReport("shipments-status", "2000-01-01", "2100-01-01");
    expect(r.rows.reduce((s, row) => s + Number(row[1]), 0)).toBe(orders.length);
    expect((await runReport("containers", "2000-01-01", "2100-01-01")).columns[0]).toBe("Container");
    expect(toCsv([["=SUM(A1)", 'a "q"']])).toBe(`"'=SUM(A1)","a ""q"""`);
  });
});

describe("inventory scanner", () => {
  it("finds a BOL by number and a receipt by package tracking number", async () => {
    expect((await findCargo(orders[0]!.bol.toLowerCase()))[0]).toMatchObject({ kind: "BOL", ref: orders[0]!.bol });
    const r = await receiveCargo({ shipper: "A", shipperPhone: "3055550100", consignee: "B", consigneePhone: "5925550100", destinationPort: PORTS[0]!.name, portOfLoading: "Miami", hazardous: false, date: "2026-12-11", location: "Z-9", notes: "", packages: [{ trackingNumber: "SCAN-123456", description: "Box", lengthIn: 1, widthIn: 1, heightIn: 1, grossWeightLb: 1 }] });
    expect((await findCargo("scan-123456"))[0]).toMatchObject({ kind: "Warehouse receipt", ref: r.id, where: "Z-9" });
    expect(await findCargo("nothing-here")).toEqual([]);
    await expect(findCargo("ab")).rejects.toThrow(/3 characters/);
  });
});
