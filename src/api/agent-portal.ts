import { delay } from "./_client";
import { agents } from "./agents";
import { audit } from "./audit";
import { arriveContainer, containers, weightOf, type Container } from "./operations";
import { onCustomsHold } from "./compliance";
import { orders } from "@/mocks/data";

// A container is visible to an agent only after staff share it, and the agent never sees money fields.
const first = containers.find(c => agents[0]!.ports.includes(c.port));
if (first && !first.sharedWith) first.sharedWith = [agents[0]!.name];

const mine = (agent: string) => containers.filter(c => c.sharedWith?.includes(agent));
const active = (c: Container) => orders.filter(o => c.orderIds.includes(o.id) && o.status !== "Cancelled");

export function shareContainer(containerId: string, agentName: string) {
  const c = containers.find(x => x.id === containerId);
  const a = agents.find(x => x.name === agentName);
  if (!c) throw new Error("Container not found.");
  if (!a || !a.active) throw new Error("Choose an active agent.");
  if (!a.ports.includes(c.port)) throw new Error(`${a.name} does not cover ${c.port}.`);
  if (c.sharedWith?.includes(a.name)) throw new Error("Already shared with this agent.");
  c.sharedWith = [...(c.sharedWith ?? []), a.name];
  audit("Container shared", c.number, a.name);
  return delay(c);
}

export function unshareContainer(containerId: string, agentName: string) {
  const c = containers.find(x => x.id === containerId);
  if (!c?.sharedWith?.includes(agentName)) throw new Error("This container is not shared with that agent.");
  if (c.agentArrival?.agent === agentName) throw new Error("This agent has confirmed arrival, so the container cannot be unshared.");
  c.sharedWith = c.sharedWith.filter(n => n !== agentName);
  audit("Container unshared", c.number, agentName);
  return delay(c);
}

export function getSharedContainers(agent: string) {
  return delay(mine(agent).map(c => {
    const cargo = active(c);
    return { id: c.id, number: c.number, port: c.port, vessel: c.vessel, eta: c.eta, status: c.status, bols: cargo.length, cubicFeet: Math.round(cargo.reduce((s, o) => s + o.items.reduce((t, i) => t + i.cubicFeet * i.qty, 0), 0) * 10) / 10, hazardous: cargo.some(o => o.hazardous), arrival: c.agentArrival ?? null };
  }));
}

/** Cargo details for the agent: no charges, payments or invoices. */
export function getSharedCargo(agent: string, containerId: string) {
  const c = mine(agent).find(x => x.id === containerId);
  if (!c) throw new Error("This container is not shared with you.");
  return delay(active(c).map(o => ({ bol: o.bol, shipper: o.shipper, consignee: o.consignee, consigneePhone: o.consigneePhone, pieces: o.items.reduce((s, i) => s + i.qty, 0), weightLb: weightOf(o), hazardous: !!o.hazardous, customsHold: onCustomsHold(o), status: o.status })));
}

/** The agent's confirmation marks the container and its BOLs as arrived. */
export async function confirmArrival(agent: string, containerId: string, note: string) {
  const c = mine(agent).find(x => x.id === containerId);
  if (!c) throw new Error("This container is not shared with you.");
  if (c.status !== "Shipped") throw new Error(c.status === "Arrived" ? "Arrival has already been confirmed." : "Only a shipped container can be confirmed as arrived.");
  await arriveContainer(c.id);
  c.agentArrival = { agent, at: new Date().toISOString(), note: note.trim() };
  audit("Agent confirmed arrival", c.number, `${agent}${note.trim() ? `: ${note.trim()}` : ""}`, agent);
  return c.agentArrival;
}
