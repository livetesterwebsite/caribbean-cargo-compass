import { delay } from "./_client";
import { PORTS } from "@/mocks/data";
import { PORTAL_CUSTOMER } from "./invoices";

// Courier (online-shopping) service. Enabled per company; this prototype has one company.
export const courierSettings = { enabled: true, warehouseAddress: "[Set the client's US warehouse address]" };
export const getCourierSettings = () => delay({ ...courierSettings });
export function setCourierEnabled(enabled: boolean) { courierSettings.enabled = enabled; return delay({ ...courierSettings }); }
const requireEnabled = () => { if (!courierSettings.enabled) throw new Error("The courier service is switched off."); };

export interface CourierAccount { number: string; name: string; email: string; phone: string; country: string; created: string }
export interface PreAlert { id: string; account: string; retailer: string; tracking: string; description: string; value: number; insure: boolean; invoiceName: string; invoiceData: string; status: "Expected" | "Received" | "Cancelled"; created: string }
export interface CourierPackage { status: "Received" | "Billed" | "Ready" | "Collected"; invoiceId?: string; id: string; tracking: string; account: string | null; weightLb: number; note: string; received: string; preAlertId: string | null }
export interface Notice { id: string; account: string; message: string; at: string }

const today = () => new Date().toISOString().slice(0, 10);
export const accounts: CourierAccount[] = [{ number: PORTAL_CUSTOMER.account, name: PORTAL_CUSTOMER.name, email: PORTAL_CUSTOMER.email, phone: PORTAL_CUSTOMER.phone, country: "Guyana", created: today() }];
export const preAlerts: PreAlert[] = [];
export const packages: CourierPackage[] = [];
export const notices: Notice[] = [];
const norm = (s: string) => s.replace(/\s+/g, "").toUpperCase();

export const getAccounts = () => delay(accounts);
export const getPreAlerts = () => delay(preAlerts);
export const getPackages = () => delay(packages);
export const getNotices = () => delay(notices);
export const mailingAddress = (a: CourierAccount) => `${a.name} (${a.number})\n${courierSettings.warehouseAddress}`;

export function signupCourier(input: { name: string; email: string; phone: string; country: string }) {
  requireEnabled();
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a name and a valid email.");
  if (input.phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
  if (!PORTS.some(p => p.country === input.country)) throw new Error("Choose a destination country.");
  if (accounts.some(a => a.email === email)) throw new Error("An account with this email already exists.");
  const account: CourierAccount = { number: `BX-${10483 + accounts.length}`, name: input.name.trim(), email, phone: input.phone.trim(), country: input.country, created: today() };
  accounts.push(account);
  return delay(account);
}

export function createPreAlert(input: { account: string; retailer: string; tracking: string; description: string; value: number; insure?: boolean; invoice: { name: string; type: string; size: number; data: string } | null }) {
  requireEnabled();
  if (!accounts.some(a => a.number === input.account)) throw new Error("Account not found.");
  const tracking = norm(input.tracking);
  if (!input.retailer.trim() || !input.description.trim()) throw new Error("Enter the retailer and what is in the package.");
  if (tracking.length < 6) throw new Error("Enter the full tracking number.");
  if (!(input.value > 0)) throw new Error("Enter the package value.");
  if (!input.invoice) throw new Error("Attach the invoice or receipt.");
  if (!/^(image\/(png|jpeg|webp)|application\/pdf)$/.test(input.invoice.type) || input.invoice.size > 5_000_000) throw new Error("The invoice must be a PNG, JPG, WebP or PDF under 5 MB.");
  if (preAlerts.some(p => norm(p.tracking) === tracking && p.status !== "Cancelled")) throw new Error("This tracking number already has a pre-alert.");
  const record: PreAlert = { id: `PRE-${101 + preAlerts.length}`, account: input.account, retailer: input.retailer.trim(), tracking, description: input.description.trim(), value: input.value, insure: !!input.insure, invoiceName: input.invoice.name, invoiceData: input.invoice.data, status: "Expected", created: today() };
  preAlerts.unshift(record);
  return delay(record);
}

export function cancelPreAlert(id: string) {
  const p = preAlerts.find(x => x.id === id);
  if (!p) throw new Error("Pre-alert not found.");
  if (p.status !== "Expected") throw new Error(`A ${p.status.toLowerCase()} pre-alert cannot be cancelled.`);
  p.status = "Cancelled";
  return delay(p);
}

export const notify = (account: string, message: string) => notices.unshift({ id: `MSG-${notices.length + 1}`, account, message: `${message} (simulated email)`, at: new Date().toISOString() });

/** Receiving at the warehouse. A tracking number with a pre-alert goes to that customer; any other needs an account or stays unassigned. */
export function receivePackage(input: { tracking: string; account: string; weightLb: number; note: string }) {
  requireEnabled();
  const tracking = norm(input.tracking);
  if (tracking.length < 6) throw new Error("Enter the full tracking number.");
  if (!(input.weightLb > 0)) throw new Error("Enter the weight in pounds.");
  if (packages.some(p => norm(p.tracking) === tracking)) throw new Error("This package was already received.");
  const alert = preAlerts.find(p => norm(p.tracking) === tracking && p.status === "Expected");
  const typed = input.account.trim().toUpperCase();
  if (typed && !accounts.some(a => a.number === typed)) throw new Error(`No account ${typed}.`);
  if (alert && typed && alert.account !== typed) throw new Error(`Pre-alert says this belongs to ${alert.account}, not ${typed}. Check the label.`);
  const account = alert?.account ?? (typed || null);
  const pkg: CourierPackage = { status: "Received", id: `PKG-${101 + packages.length}`, tracking, account, weightLb: input.weightLb, note: input.note.trim(), received: new Date().toISOString(), preAlertId: alert?.id ?? null };
  packages.unshift(pkg);
  if (alert) alert.status = "Received";
  if (account) notify(account, `Your package ${tracking} arrived at our warehouse`);
  return delay(pkg);
}

export function assignPackage(packageId: string, account: string) {
  const p = packages.find(x => x.id === packageId);
  if (!p) throw new Error("Package not found.");
  if (p.account) throw new Error("This package already has an owner.");
  if (!accounts.some(a => a.number === account)) throw new Error("Choose a valid account.");
  p.account = account;
  notify(account, `Your package ${p.tracking} arrived at our warehouse`);
  return delay(p);
}
