import { delay } from "./_client";
import { audit } from "./audit";
import { accounts, notify, packages, preAlerts, type CourierPackage } from "./courier";
import { PORTS } from "@/mocks/data";

// Sample rates only: the client enters the real per-country rates and pickup points.
export interface CourierRate { country: string; perLb: number; minCharge: number; handling: number; insurancePct: number; pickupPoint: string }
export const courierRates: CourierRate[] = [...new Set(PORTS.map(p => p.country))].map((country, i) => ({ country, perLb: 3 + i * 0.25, minCharge: 15, handling: 5, insurancePct: 2, pickupPoint: `[Set the ${country} pickup address]` }));
export interface CourierInvoice { id: string; account: string; packageIds: string[]; lines: { label: string; amount: number }[]; total: number; paid: number; payments: { amount: number; method: string; at: string }[]; created: string }
export const courierInvoices: CourierInvoice[] = [];
export const getCourierRates = () => delay(courierRates);
export const getCourierInvoices = () => delay(courierInvoices);
const cents = (n: number) => Math.round(n * 100) / 100;

export function updateCourierRate(country: string, patch: Partial<Omit<CourierRate, "country">>) {
  const r = courierRates.find(x => x.country === country);
  if (!r) throw new Error("Country not found.");
  const next = { ...r, ...patch };
  if ([next.perLb, next.minCharge, next.handling, next.insurancePct].some(v => !(v >= 0)) || next.insurancePct > 100) throw new Error("Rates must be zero or more.");
  Object.assign(r, next);
  return delay(r);
}

/** Bills received packages for one customer. Insurance applies to packages whose pre-alert asked for it. */
export function billPackages(account: string, packageIds: string[]) {
  const acct = accounts.find(a => a.number === account);
  const rate = courierRates.find(r => r.country === acct?.country);
  if (!acct || !rate) throw new Error("No account or no rate for this customer's country.");
  const chosen = packageIds.map(id => packages.find(p => p.id === id));
  if (!chosen.length || chosen.some(p => !p || p.account !== account || p.status !== "Received")) throw new Error("Choose received packages that belong to this customer and are not already billed.");
  const pkgs = chosen as CourierPackage[];
  const lines = pkgs.map(p => ({ label: `${p.tracking} (${Math.ceil(p.weightLb)} lb)`, amount: cents(Math.ceil(p.weightLb) * rate.perLb) }));
  const shortfall = Math.max(0, rate.minCharge - lines.reduce((s, l) => s + l.amount, 0));
  if (shortfall > 0) lines.push({ label: "Minimum charge adjustment", amount: cents(shortfall) });
  lines.push({ label: "Handling", amount: rate.handling });
  const insured = pkgs.map(p => preAlerts.find(a => a.id === p.preAlertId)).filter(a => a?.insure);
  const insurance = cents(insured.reduce((s, a) => s + a!.value, 0) * rate.insurancePct / 100);
  if (insurance > 0) lines.push({ label: "Insurance", amount: insurance });
  const invoice: CourierInvoice = { id: `CINV-${101 + courierInvoices.length}`, account, packageIds, lines, total: cents(lines.reduce((s, l) => s + l.amount, 0)), paid: 0, payments: [], created: new Date().toISOString().slice(0, 10) };
  courierInvoices.unshift(invoice);
  pkgs.forEach(p => { p.status = "Billed"; p.invoiceId = invoice.id; });
  notify(account, `Invoice ${invoice.id} for $${invoice.total.toFixed(2)} is ready`);
  return delay(invoice);
}

export function payCourierInvoice(id: string, amount: number, method: string) {
  const inv = courierInvoices.find(i => i.id === id);
  if (!inv) throw new Error("Invoice not found.");
  const due = cents(inv.total - inv.paid);
  if (!(amount > 0) || cents(amount) > due) throw new Error("Enter an amount up to the balance due.");
  inv.paid = cents(inv.paid + amount);
  audit("Courier payment", inv.id, `$${cents(amount).toFixed(2)} ${method}`);
  inv.payments.push({ amount: cents(amount), method, at: new Date().toISOString() });
  return delay(inv);
}

export function markReady(invoiceId: string) {
  const inv = courierInvoices.find(i => i.id === invoiceId);
  if (!inv) throw new Error("Invoice not found.");
  const pkgs = packages.filter(p => p.invoiceId === invoiceId);
  if (pkgs.some(p => p.status !== "Billed")) throw new Error("Only billed packages can be marked ready.");
  pkgs.forEach(p => { p.status = "Ready"; });
  notify(inv.account, `Your packages on ${inv.id} are ready for pickup`);
  return delay(inv);
}

/** Pickup at destination needs the invoice paid in full and the collector's name. */
export function collectPackages(invoiceId: string, collector: string) {
  const inv = courierInvoices.find(i => i.id === invoiceId);
  if (!inv) throw new Error("Invoice not found.");
  const pkgs = packages.filter(p => p.invoiceId === invoiceId);
  if (pkgs.some(p => p.status !== "Ready")) throw new Error("Packages must be marked ready before pickup.");
  if (inv.paid < inv.total) throw new Error(`Balance of $${(inv.total - inv.paid).toFixed(2)} must be paid before pickup.`);
  if (!collector.trim()) throw new Error("Enter the name of the person collecting.");
  audit("Courier pickup", inv.id, `Collected by ${collector.trim()}`);
  pkgs.forEach(p => { p.status = "Collected"; p.note = `${p.note} Collected by ${collector.trim()} on ${new Date().toISOString().slice(0, 10)}.`.trim(); });
  return delay(inv);
}
