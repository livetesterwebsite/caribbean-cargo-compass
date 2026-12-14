import { delay } from "./_client";
import { audit } from "./audit";
import { orders, orderTotal, payments, type Order, type Payment } from "@/mocks/data";
export type { Payment };
export const getPayments = () => delay(payments);

const cents = (n: number) => Math.round(n * 100) / 100;
const add = (o: Order, amount: number, type: string, date: string) => {
  const record: Payment = { id: `PAY-${9000 + payments.length}`, date, hour: new Date().getHours(), amount, bol: o.bol, type, user: "Staff", deliveryId: null, port: o.port };
  payments.unshift(record);
  o.paid = cents(o.paid + amount);
  audit(amount < 0 ? "Payment reversed" : "Payment", o.bol, `$${Math.abs(amount).toFixed(2)} ${type}`);
  return delay(record);
};

export function recordPayment(orderId: string, amount: number, type: string, date: string) {
  const o = orders.find(x => x.id === orderId);
  if (!o) throw new Error("BOL not found.");
  if (o.status === "Cancelled") throw new Error("A cancelled BOL cannot take payments.");
  if (!(amount > 0) || cents(amount) > cents(orderTotal(o) - o.paid)) throw new Error("Enter an amount up to the balance due.");
  return add(o, cents(amount), type, date);
}

/** Payments are never deleted: a reversal is a new negative entry. Allowed on cancelled BOLs for refunds. */
export function reversePayment(paymentId: string) {
  const p = payments.find(x => x.id === paymentId);
  const o = orders.find(x => x.bol === p?.bol);
  if (!p || !o || p.amount <= 0) throw new Error("This payment cannot be reversed.");
  if (payments.some(x => x.type === `Reversal of ${p.id}`)) throw new Error("This payment is already reversed.");
  return add(o, -p.amount, `Reversal of ${p.id}`, new Date().toISOString().slice(0, 10));
}

export function ledger() {
  const rows = orders.map(o => {
    const collected = cents(payments.filter(p => p.bol === o.bol).reduce((s, p) => s + p.amount, 0));
    const charged = o.status === "Cancelled" ? 0 : cents(orderTotal(o));
    return { bol: o.bol, customer: o.shipper, port: o.port, status: o.status, charged, collected, outstanding: cents(Math.max(0, charged - collected)), credit: cents(Math.max(0, collected - charged)) };
  });
  const total = (k: "charged" | "collected" | "outstanding" | "credit") => cents(rows.reduce((s, r) => s + r[k], 0));
  return { rows, charged: total("charged"), collected: total("collected"), outstanding: total("outstanding"), credit: total("credit") };
}
