import { delay } from "./_client";
import { users } from "./admin";
import { companies, type Company } from "@/mocks/data";

// ---------- Packages (plans) ---------- sample figures: the client sets the real ones.
export interface Plan { name: Company["plan"]; monthlyPrice: number; includedUsers: number; includedOrders: number; features: { courier: boolean; deliveries: boolean; palletScan: boolean; whatsapp: boolean } }
export const plans: Plan[] = [
  { name: "Starter", monthlyPrice: 49, includedUsers: 3, includedOrders: 100, features: { courier: false, deliveries: true, palletScan: false, whatsapp: false } },
  { name: "Growth", monthlyPrice: 149, includedUsers: 10, includedOrders: 500, features: { courier: true, deliveries: true, palletScan: false, whatsapp: true } },
  { name: "Enterprise", monthlyPrice: 399, includedUsers: 40, includedOrders: 2500, features: { courier: true, deliveries: true, palletScan: true, whatsapp: true } },
];
export const getPlans = () => delay(plans);
export function updatePlan(name: Plan["name"], patch: Partial<Omit<Plan, "name" | "features">> & { features?: Partial<Plan["features"]> }) {
  const p = plans.find(x => x.name === name);
  if (!p) throw new Error("Plan not found.");
  const next = { ...p, ...patch, features: { ...p.features, ...patch.features } };
  if ([next.monthlyPrice, next.includedUsers, next.includedOrders].some(v => !(v >= 0)) || !Number.isInteger(next.includedUsers) || !Number.isInteger(next.includedOrders)) throw new Error("Price must be zero or more, and limits whole numbers.");
  Object.assign(p, next);
  return delay(p);
}

// ---------- Pricing: usage fees, with a history of changes ----------
export const prices = { extraOrder: 0.5, extraUser: 8, whatsappMessage: 0.02, aiScan: 0.05 };
export type PriceKey = keyof typeof prices;
export const priceLog: { key: PriceKey; from: number; to: number; at: string; user: string }[] = [];
export const getPrices = () => delay({ ...prices });
export const getPriceLog = () => delay(priceLog);
export function setPrice(key: PriceKey, value: number, user: string) {
  if (!(key in prices)) throw new Error("Unknown price.");
  if (!(value >= 0)) throw new Error("A price must be zero or more.");
  if (value === prices[key]) throw new Error("The price is unchanged.");
  priceLog.unshift({ key, from: prices[key], to: value, at: new Date().toISOString(), user });
  prices[key] = value;
  return delay({ ...prices });
}

// ---------- Company payments: monthly invoices to each company ----------
export interface PlatformInvoice { id: string; companyId: string; month: string; lines: { label: string; amount: number }[]; total: number; paid: number; payments: { amount: number; method: string; at: string }[]; due: string }
export const platformInvoices: PlatformInvoice[] = [];
const cents = (n: number) => Math.round(n * 100) / 100;
const today = () => new Date().toISOString().slice(0, 10);
export const statusOf = (i: PlatformInvoice) => i.paid >= i.total ? "Paid" : i.due < today() ? "Overdue" : i.paid > 0 ? "Partial" : "Unpaid";
export const getPlatformInvoices = () => delay(platformInvoices);

/** One invoice per company per month. Prices are copied onto the invoice, so later price changes never alter it. */
function build(companyId: string, month: string) {
  const c = companies.find(x => x.id === companyId);
  if (!c) throw new Error("Company not found.");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Month must look like 2026-12.");
  if (c.status === "Suspended") throw new Error(`${c.name} is suspended.`);
  if (platformInvoices.some(i => i.companyId === companyId && i.month === month)) throw new Error(`${c.name} already has an invoice for ${month}.`);
  const plan = plans.find(p => p.name === c.plan)!;
  const activeUsers = users.filter(u => u.companyId === companyId && u.active).length;
  const extraOrders = Math.max(0, c.orders - plan.includedOrders);
  const extraUsers = Math.max(0, activeUsers - plan.includedUsers);
  const lines = [
    { label: c.status === "Trial" ? `${plan.name} plan (trial, no charge)` : `${plan.name} plan`, amount: c.status === "Trial" ? 0 : plan.monthlyPrice },
    ...(extraOrders ? [{ label: `${extraOrders} orders over ${plan.includedOrders}`, amount: cents(extraOrders * prices.extraOrder) }] : []),
    ...(extraUsers ? [{ label: `${extraUsers} users over ${plan.includedUsers}`, amount: cents(extraUsers * prices.extraUser) }] : []),
  ];
  const due = new Date(Date.parse(`${month}-01`) + 45 * 86_400_000).toISOString().slice(0, 10);
  const invoice: PlatformInvoice = { id: `PINV-${1001 + platformInvoices.length}`, companyId, month, lines, total: cents(lines.reduce((s, l) => s + l.amount, 0)), paid: 0, payments: [], due };
  platformInvoices.unshift(invoice);
  return invoice;
}
export const generateInvoice = (companyId: string, month: string) => delay(build(companyId, month));

/** Invoices every company that can be billed and has no invoice yet for the month; returns how many were created. */
export function generateAll(month: string) {
  let created = 0;
  for (const c of companies) { try { build(c.id, month); created++; } catch (e) { if (/Month must/.test((e as Error).message)) throw e; } }
  return delay(created);
}

export function recordCompanyPayment(invoiceId: string, amount: number, method: string) {
  const i = platformInvoices.find(x => x.id === invoiceId);
  if (!i) throw new Error("Invoice not found.");
  if (!(amount > 0) || cents(amount) > cents(i.total - i.paid)) throw new Error("Enter an amount up to the balance due.");
  i.paid = cents(i.paid + amount);
  i.payments.push({ amount: cents(amount), method, at: new Date().toISOString() });
  return delay(i);
}
