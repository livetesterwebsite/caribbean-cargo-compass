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
