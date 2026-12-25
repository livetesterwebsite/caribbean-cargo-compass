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

// ---------- Agent documents ----------
export const DOC_TYPES = ["Arrival notice", "Delivery receipt", "Customs clearance", "Damage report", "Other"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export interface AgentDocument { id: string; agent: string; containerId: string; container: string; bol: string; type: DocType; name: string; size: number; mime: string; data: string; uploadedAt: string; status: "Uploaded" | "Reviewed" | "Withdrawn"; note: string }
export const agentDocuments: AgentDocument[] = [];
const ALLOWED = /^(application\/pdf|image\/(png|jpeg|webp))$/;

export function uploadDocument(agent: string, input: { containerId: string; bol: string; type: DocType; note: string; file: { name: string; mime: string; size: number; data: string } | null }) {
  const c = mine(agent).find(x => x.id === input.containerId);
  if (!c) throw new Error("Choose a container that is shared with you.");
  if (!DOC_TYPES.includes(input.type)) throw new Error("Choose a document type.");
  if (!input.file) throw new Error("Attach the document.");
  if (!ALLOWED.test(input.file.mime) || input.file.size > 5_000_000 || input.file.size <= 0) throw new Error("The file must be a PDF, PNG, JPG or WebP under 5 MB.");
  if (input.bol && !active(c).some(o => o.bol === input.bol)) throw new Error("That BOL is not in this container.");
  if (input.type === "Other" && !input.note.trim()) throw new Error("Add a note describing this document.");
  const doc: AgentDocument = { id: `ADOC-${101 + agentDocuments.length}`, agent, containerId: c.id, container: c.number, bol: input.bol, type: input.type, name: input.file.name, size: input.file.size, mime: input.file.mime, data: input.file.data, uploadedAt: new Date().toISOString(), status: "Uploaded", note: input.note.trim() };
  agentDocuments.unshift(doc);
  audit("Agent document uploaded", c.number, `${doc.type}: ${doc.name}`, agent);
  return delay(doc);
}

export const getMyDocuments = (agent: string) => delay(agentDocuments.filter(d => d.agent === agent));
export const getAllAgentDocuments = () => delay(agentDocuments);

/** Documents are never deleted. An agent can withdraw one until staff have reviewed it. */
export function withdrawDocument(agent: string, id: string) {
  const d = agentDocuments.find(x => x.id === id && x.agent === agent);
  if (!d) throw new Error("Document not found.");
  if (d.status !== "Uploaded") throw new Error(d.status === "Reviewed" ? "Staff have already reviewed this document." : "Already withdrawn.");
  d.status = "Withdrawn";
  audit("Agent document withdrawn", d.container, d.name, agent);
  return delay(d);
}

export function reviewDocument(id: string, by: string) {
  const d = agentDocuments.find(x => x.id === id);
  if (!d) throw new Error("Document not found.");
  if (d.status !== "Uploaded") throw new Error(`A ${d.status.toLowerCase()} document cannot be reviewed.`);
  d.status = "Reviewed";
  audit("Agent document reviewed", d.container, d.name, by);
  return delay(d);
}
