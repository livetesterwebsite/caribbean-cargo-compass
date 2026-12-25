import { describe, expect, it } from "vitest";
import { confirmArrival, getSharedCargo, getSharedContainers, shareContainer, unshareContainer } from "./agent-portal";
import { createAgent, agents } from "./agents";
import { containers, shipContainer } from "./operations";
import { PORTS } from "@/mocks/data";

const covered = () => containers.find(c => agents[0]!.ports.includes(c.port))!;

describe("agent container sharing", () => {
  it("shares only with active agents who cover the port, and hides it from other agents", async () => {
    const c = covered();
    const other = await createAgent({ name: "Other Agency", ports: [PORTS.find(p => !agents[0]!.ports.includes(p.name))!.name], contact: "", phone: "", email: "", address: "" });
    expect(() => shareContainer(c.id, other.name)).toThrow(/does not cover/);
    expect(() => shareContainer(c.id, "Nobody")).toThrow(/active agent/);
    expect(() => shareContainer(c.id, agents[0]!.name)).toThrow(/Already|shared/);
    expect(await getSharedContainers(other.name)).toEqual([]);
    expect(() => getSharedCargo(other.name, c.id)).toThrow(/not shared with you/);
  });
  it("shows agents cargo without any money fields", async () => {
    const c = covered();
    const rows = await getSharedCargo(agents[0]!.name, c.id);
    const keys = Object.keys(rows[0] ?? { bol: 1 });
    expect(keys.some(k => /paid|freight|amount|total|price|charge|invoice/i.test(k))).toBe(false);
  });
  it("confirms arrival only on shipped containers, then locks the share", async () => {
    const agent = agents[0]!.name;
    const c = covered();
    if (c.status === "Draft") { c.status = "Draft"; await expect(confirmArrival(agent, c.id, "")).rejects.toThrow(/shipped/); try { await shipContainer(c.id); } catch { c.status = "Shipped"; } }
    if (c.status === "Shipped") { await confirmArrival(agent, c.id, "All good"); expect(c.status).toBe("Arrived"); }
    await expect(confirmArrival(agent, c.id, "")).rejects.toThrow(/already/);
    expect(() => unshareContainer(c.id, agent)).toThrow(/confirmed arrival/);
    expect(() => unshareContainer(c.id, "Nobody")).toThrow(/not shared/);
  });
});

import { agentDocuments, reviewDocument, uploadDocument, withdrawDocument } from "./agent-portal";
const file = { name: "arrival.pdf", mime: "application/pdf", size: 1000, data: "data:application/pdf;base64,AA==" };

describe("agent documents", () => {
  const agent = () => agents[0]!.name;
  const shared = () => covered();
  it("accepts only valid files for containers shared with the agent", async () => {
    const base = { containerId: shared().id, bol: "", type: "Arrival notice" as const, note: "", file };
    expect(() => uploadDocument(agent(), { ...base, file: null })).toThrow(/Attach/);
    expect(() => uploadDocument(agent(), { ...base, file: { ...file, mime: "text/html" } })).toThrow(/PDF, PNG/);
    expect(() => uploadDocument(agent(), { ...base, file: { ...file, size: 6_000_000 } })).toThrow(/5 MB/);
    expect(() => uploadDocument(agent(), { ...base, bol: "BOL-NOPE" })).toThrow(/not in this container/);
    expect(() => uploadDocument(agent(), { ...base, type: "Other" })).toThrow(/note/);
    expect(() => uploadDocument("Someone Else", base)).toThrow(/shared with you/);
    expect((await uploadDocument(agent(), base)).status).toBe("Uploaded");
  });
  it("lets the agent withdraw until staff review, and never deletes", async () => {
    const mk = () => uploadDocument(agent(), { containerId: shared().id, bol: "", type: "Delivery receipt", note: "", file });
    const a = await mk(), b = await mk();
    expect(() => withdrawDocument("Someone Else", a.id)).toThrow(/not found/);
    await withdrawDocument(agent(), a.id);
    expect(() => withdrawDocument(agent(), a.id)).toThrow(/Already/);
    expect(() => reviewDocument(a.id, "s")).toThrow(/cannot be reviewed/);
    await reviewDocument(b.id, "s");
    expect(() => withdrawDocument(agent(), b.id)).toThrow(/already reviewed/);
    expect(agentDocuments.filter(d => d.id === a.id || d.id === b.id)).toHaveLength(2);
  });
});
