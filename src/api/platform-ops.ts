import { delay } from "./_client";
import { plans } from "./billing-admin";
import { companies } from "@/mocks/data";
import { getSystemStatus, updateSystemStatus, type StatusLevel } from "./platform";

// ---------- WhatsApp terms: versions are never edited, only replaced by a new version ----------
export interface TermsVersion { version: number; text: string; at: string; by: string }
export interface Acceptance { companyId: string; version: number; at: string; by: string }
// Placeholder wording: the client supplies the approved legal text.
export const termsVersions: TermsVersion[] = [{ version: 1, text: "Placeholder WhatsApp messaging terms. Replace with the client's approved text before go-live.", at: new Date().toISOString(), by: "System" }];
export const acceptances: Acceptance[] = [];
export const latestTerms = () => termsVersions[termsVersions.length - 1]!;
export const getTerms = () => delay(termsVersions);
export const getAcceptances = () => delay(acceptances);

export function publishTerms(text: string, by: string) {
  if (text.trim().length < 20) throw new Error("Enter the full terms text (at least 20 characters).");
  if (text.trim() === latestTerms().text) throw new Error("This is the same as the current terms.");
  const v: TermsVersion = { version: latestTerms().version + 1, text: text.trim(), at: new Date().toISOString(), by };
  termsVersions.push(v);
  return delay(v);
}

export function acceptTerms(companyId: string, version: number, by: string) {
  const c = companies.find(x => x.id === companyId);
  if (!c) throw new Error("Company not found.");
  if (version !== latestTerms().version) throw new Error("Only the current version of the terms can be accepted.");
  if (!by.trim()) throw new Error("Enter the name of the person accepting for the company.");
  if (acceptances.some(a => a.companyId === companyId && a.version === version)) throw new Error("This company has already accepted this version.");
  const a: Acceptance = { companyId, version, at: new Date().toISOString(), by: by.trim() };
  acceptances.push(a);
  return delay(a);
}

/** WhatsApp needs an active company, a plan that includes it, and acceptance of the current terms. */
export function whatsappStatus(companyId: string) {
  const c = companies.find(x => x.id === companyId);
  if (!c) throw new Error("Company not found.");
  const accepted = acceptances.some(a => a.companyId === companyId && a.version === latestTerms().version);
  const everAccepted = acceptances.some(a => a.companyId === companyId);
  const planOk = !!plans.find(p => p.name === c.plan)?.features.whatsapp;
  const allowed = c.status !== "Suspended" && planOk && accepted;
  return { allowed, accepted, everAccepted, planOk, reason: !planOk ? "Plan does not include WhatsApp" : c.status === "Suspended" ? "Company suspended" : !accepted ? (everAccepted ? "Needs the new terms accepted" : "Terms not accepted") : "Allowed" };
}

// ---------- System status: set by hand, no automatic monitoring ----------
export const SERVICES = ["Web app and API", "Database", "Email", "WhatsApp", "AI scanning", "File storage"] as const;
export type Service = (typeof SERVICES)[number];
export const serviceLevels: Record<Service, StatusLevel> = Object.fromEntries(SERVICES.map(s => [s, "operational"])) as Record<Service, StatusLevel>;
export interface Incident { id: string; service: Service; title: string; level: Exclude<StatusLevel, "operational">; started: string; resolved: string | null; updates: { at: string; user: string; note: string }[] }
export const incidents: Incident[] = [];
export const getServiceLevels = () => delay({ ...serviceLevels });
export const getIncidents = () => delay(incidents);

const RANK: Record<StatusLevel, number> = { operational: 0, degraded: 1, outage: 2 };
const levelOf = (service: Service) => incidents.filter(i => i.service === service && !i.resolved).reduce<StatusLevel>((w, i) => RANK[i.level] > RANK[w] ? i.level : w, "operational");
async function sync() {
  (Object.keys(serviceLevels) as Service[]).forEach(s => { serviceLevels[s] = levelOf(s); });
  const worst = Object.values(serviceLevels).reduce<StatusLevel>((w, l) => RANK[l] > RANK[w] ? l : w, "operational");
  const current = await getSystemStatus();
  if (current.level !== worst) await updateSystemStatus({ ...current, level: worst });
}

export async function openIncident(input: { service: Service; title: string; level: Incident["level"]; note: string }, user: string) {
  if (!SERVICES.includes(input.service)) throw new Error("Choose a service.");
  if (!input.title.trim()) throw new Error("Enter a short title for the incident.");
  if (!["degraded", "outage"].includes(input.level)) throw new Error("Choose degraded or outage.");
  const now = new Date().toISOString();
  const incident: Incident = { id: `INC-${101 + incidents.length}`, service: input.service, title: input.title.trim(), level: input.level, started: now, resolved: null, updates: [{ at: now, user, note: input.note.trim() || "Incident opened" }] };
  incidents.unshift(incident);
  await sync();
  return incident;
}

export async function updateIncident(id: string, note: string, user: string, resolve: boolean) {
  const i = incidents.find(x => x.id === id);
  if (!i) throw new Error("Incident not found.");
  if (i.resolved) throw new Error("A resolved incident cannot be changed.");
  if (!note.trim()) throw new Error("Add a note for the update.");
  const now = new Date().toISOString();
  i.updates.push({ at: now, user, note: note.trim() });
  if (resolve) i.resolved = now;
  await sync();
  return delay(i);
}
