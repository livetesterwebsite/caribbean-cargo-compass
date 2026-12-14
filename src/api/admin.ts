import { delay } from "./_client";
import { audit } from "./audit";
import { companies, type Company } from "@/mocks/data";

// ---------- Companies ----------
export interface CompanyLogEntry { at: string; user: string; change: string }
const companyLog = new Map<string, CompanyLogEntry[]>();
const log = (id: string, user: string, change: string) => companyLog.set(id, [{ at: new Date().toISOString(), user, change }, ...(companyLog.get(id) ?? [])]);
export const getCompanyLog = (id: string) => delay(companyLog.get(id) ?? []);

export function createCompany(input: { name: string; plan: Company["plan"] }, user: string) {
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Enter the company name.");
  if (companies.some(c => c.name.toLowerCase() === name.toLowerCase())) throw new Error("A company with this name already exists.");
  const company: Company = { id: `co${companies.length + 1}`, name, plan: input.plan, usage: 0, status: "Trial", orders: 0, ports: [] };
  companies.push(company);
  log(company.id, user, `Created on ${input.plan} plan (trial)`);
  return delay(company);
}

/** Suspension needs a reason and is reversible; the company's data is never deleted. */
export function updateCompany(id: string, patch: { plan?: Company["plan"]; status?: Company["status"] }, user: string, reason = "") {
  const c = companies.find(x => x.id === id);
  if (!c) throw new Error("Company not found.");
  if (patch.status === "Suspended" && !reason.trim()) throw new Error("Give a reason for suspending the company.");
  if (patch.plan && patch.plan !== c.plan) { log(id, user, `Plan ${c.plan} to ${patch.plan}`); c.plan = patch.plan; }
  if (patch.status && patch.status !== c.status) { log(id, user, `Status ${c.status} to ${patch.status}${reason.trim() ? `: ${reason.trim()}` : ""}`); c.status = patch.status; }
  return delay(c);
}

// ---------- Users and access levels ----------
// Levels apply to company staff. A lower level can never open anything that needs a higher one.
export const LEVELS = { 1: "Warehouse", 2: "Operations", 3: "Finance & manager", 4: "Company admin" } as const;
export type Level = keyof typeof LEVELS;
export const accessRules: { feature: string; minLevel: Level }[] = [
  { feature: "Warehouse receipts and tally", minLevel: 1 },
  { feature: "Orders and BOLs", minLevel: 2 },
  { feature: "Containers and manifests", minLevel: 2 },
  { feature: "Payments, ledger and invoices", minLevel: 3 },
  { feature: "Rates, fees and claims", minLevel: 3 },
  { feature: "Users and company settings", minLevel: 4 },
];
export const canAccess = (level: number | null, feature: string) => { const r = accessRules.find(x => x.feature === feature); return !!r && level !== null && level >= r.minLevel; };
export const getAccessRules = () => delay(accessRules);
export function setMinLevel(feature: string, minLevel: Level) {
  const r = accessRules.find(x => x.feature === feature);
  if (!r) throw new Error("Unknown feature.");
  if (![1, 2, 3, 4].includes(minLevel)) throw new Error("Level must be 1 to 4.");
  r.minLevel = minLevel;
  return delay(accessRules);
}

export interface AdminUser { id: string; name: string; email: string; role: "superadmin" | "staff" | "agent" | "customer"; companyId: string | null; level: Level | null; active: boolean }
export const users: AdminUser[] = [
  { id: "u1", name: "Nadia Persaud", email: "nadia@shipmajor.com", role: "superadmin", companyId: null, level: null, active: true },
  ...companies.slice(0, 3).flatMap((c, i) => ([
    { id: `u${10 + i * 3}`, name: `${c.name} Admin`, email: `admin${i + 1}@example.com`, role: "staff" as const, companyId: c.id, level: 4 as Level, active: true },
    { id: `u${11 + i * 3}`, name: `${c.name} Finance`, email: `finance${i + 1}@example.com`, role: "staff" as const, companyId: c.id, level: 3 as Level, active: true },
    { id: `u${12 + i * 3}`, name: `${c.name} Warehouse`, email: `warehouse${i + 1}@example.com`, role: "staff" as const, companyId: c.id, level: 1 as Level, active: true },
  ])),
];
export const getUsers = () => delay(users);

const activeAdmins = (companyId: string | null, exceptId: string) => users.filter(u => u.companyId === companyId && u.role === "staff" && u.level === 4 && u.active && u.id !== exceptId).length;
const guardLastAdmin = (u: AdminUser) => { if (u.role === "staff" && u.level === 4 && u.active && activeAdmins(u.companyId, u.id) === 0) throw new Error("A company must keep at least one active company admin."); };
const guardLastSuper = (u: AdminUser) => { if (u.role === "superadmin" && u.active && users.filter(x => x.role === "superadmin" && x.active && x.id !== u.id).length === 0) throw new Error("There must be at least one active super admin."); };

export function createUser(input: { name: string; email: string; role: AdminUser["role"]; companyId: string | null; level: Level | null }) {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a name and a valid email.");
  if (users.some(u => u.email === email)) throw new Error("A user with this email already exists.");
  if (input.role === "superadmin" ? input.companyId : !input.companyId || !companies.some(c => c.id === input.companyId)) throw new Error(input.role === "superadmin" ? "A super admin does not belong to a company." : "Choose a company.");
  if (input.role === "staff" ? ![1, 2, 3, 4].includes(input.level as number) : input.level !== null) throw new Error(input.role === "staff" ? "Choose an access level for staff." : "Only staff have access levels.");
  const user: AdminUser = { ...input, email, name: input.name.trim(), id: `u${100 + users.length}`, active: true };
  users.push(user);
  audit("User added", user.email, `${user.role}${user.level ? `, level ${user.level}` : ""}`);
  return delay(user);
}

/** Users are deactivated, never deleted. */
export function setUserActive(id: string, active: boolean) {
  const u = users.find(x => x.id === id);
  if (!u) throw new Error("User not found.");
  if (!active) { guardLastAdmin(u); guardLastSuper(u); }
  u.active = active;
  audit(active ? "User reactivated" : "User deactivated", u.email);
  return delay(u);
}

export function setUserLevel(id: string, level: Level) {
  const u = users.find(x => x.id === id);
  if (!u || u.role !== "staff") throw new Error("Only staff have access levels.");
  if (![1, 2, 3, 4].includes(level)) throw new Error("Level must be 1 to 4.");
  if (level !== 4) guardLastAdmin(u);
  u.level = level;
  audit("User level changed", u.email, `Level ${level}`);
  return delay(u);
}
