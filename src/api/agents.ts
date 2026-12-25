import { delay } from "./_client";
import { audit } from "./audit";
import { AGENTS, orders, PORTS } from "@/mocks/data";

export interface Agent { id: string; name: string; ports: string[]; contact: string; phone: string; email: string; address: string; active: boolean }
const seed: [string, string][] = [["Kingston Port Agency", "Kingston"], ["Demerara Cargo Services", "Georgetown"], ["Trini Freight Ltd", "Piarco"]];
export const agents: Agent[] = AGENTS.map((name, i) => ({ id: `AG-${101 + i}`, name, ports: [seed.find(s => s[0] === name)?.[1] ?? PORTS[0]!.name], contact: "", phone: "", email: "", address: "", active: true }));
export const getAgents = () => delay(agents);
/** Until real sign-in exists, the agent screens act as this agent. */
export const PORTAL_AGENT = agents[0]!.name;

// The order form's agent list reads this shared list, so keep it in step with the active agents.
const syncList = () => AGENTS.splice(0, AGENTS.length, ...agents.filter(a => a.active).map(a => a.name));
export const FINAL = ["Delivered", "Cancelled"];
export const openBolsOf = (name: string) => orders.filter(o => o.agent === name && !FINAL.includes(o.status)).length;

function check(input: Omit<Agent, "id" | "active">) {
  if (input.name.trim().length < 2) throw new Error("Enter the agent name.");
  if (!input.ports.length || input.ports.some(p => !PORTS.some(x => x.name === p))) throw new Error("Choose at least one destination port.");
  if (input.phone && input.phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
  if (input.email && !/^\S+@\S+\.\S+$/.test(input.email.trim())) throw new Error("Enter a valid email address.");
}

export function createAgent(input: Omit<Agent, "id" | "active">) {
  check(input);
  if (agents.some(a => a.name.toLowerCase() === input.name.trim().toLowerCase())) throw new Error("An agent with this name already exists.");
  const agent: Agent = { ...input, name: input.name.trim(), id: `AG-${101 + agents.length}`, active: true };
  agents.push(agent);
  syncList();
  audit("Agent added", agent.name, agent.ports.join(", "));
  return delay(agent);
}

/** The name is fixed because BOLs refer to it; everything else can change. */
export function updateAgent(id: string, patch: Partial<Omit<Agent, "id" | "name" | "active">>) {
  const a = agents.find(x => x.id === id);
  if (!a) throw new Error("Agent not found.");
  const next = { ...a, ...patch };
  check(next);
  Object.assign(a, next);
  audit("Agent updated", a.name, Object.keys(patch).join(", "));
  return delay(a);
}

export function setAgentActive(id: string, active: boolean) {
  const a = agents.find(x => x.id === id);
  if (!a) throw new Error("Agent not found.");
  const open = openBolsOf(a.name);
  if (!active && open) throw new Error(`${a.name} still has ${open} open BOL(s). Reassign them first.`);
  a.active = active;
  syncList();
  audit(active ? "Agent reactivated" : "Agent deactivated", a.name);
  return delay(a);
}
