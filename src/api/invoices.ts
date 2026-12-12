import { delay } from "./_client";
import { orders, orderTotal, TODAY, type Order } from "@/mocks/data";

export type InvoiceStatus = "Draft" | "Sent" | "Partial" | "Paid" | "Overdue";
export interface InvoiceLine { label: string; amount: number }
export interface Invoice { id: string; orderId: string; bol: string; customer: string; phone: string; issued: string; due: string; status: InvoiceStatus; lines: InvoiceLine[]; total: number; paid: number; balance: number; daysPastDue: number }

export const PAYMENT_TERMS_DAYS = 30;
const addDays = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const diffDays = (a: string, b: string) => Math.round((new Date(a).getTime() - new Date(b).getTime()) / 86400000);

export function invoiceStatus(o: Pick<Order, "status" | "paid">, total: number, daysPastDue: number): InvoiceStatus {
  if (o.status === "Pending") return "Draft";
  if (o.paid >= total) return "Paid";
  if (daysPastDue > 0) return "Overdue";
  return o.paid > 0 ? "Partial" : "Sent";
}

export function toInvoice(o: Order, today = TODAY): Invoice {
  const total = orderTotal(o);
  const due = addDays(o.bookDate, PAYMENT_TERMS_DAYS);
  const daysPastDue = Math.max(0, diffDays(today, due));
  const lines: InvoiceLine[] = [
    ...o.items.map((it) => ({ label: `${it.qty} × ${it.commodity}`, amount: it.qty * it.amount })),
    ...(o.pickup ? [{ label: "Pickup", amount: o.pickup }] : []),
    { label: "Handling", amount: o.handling },
    ...(o.insurance ? [{ label: "Insurance", amount: o.insurance }] : []),
    ...(o.storageFee ? [{ label: "Storage", amount: o.storageFee }] : []),
    ...(o.collectFee ? [{ label: "Collect fee", amount: o.collectFee }] : []),
    ...(o.discount ? [{ label: "Discount (credit)", amount: -o.discount }] : []),
  ];
  return { id: `INV-${o.bol.slice(4)}`, orderId: o.id, bol: o.bol, customer: o.shipper, phone: o.shipperPhone, issued: o.bookDate, due, status: invoiceStatus(o, total, daysPastDue), lines, total, paid: o.paid, balance: Math.max(0, total - o.paid), daysPastDue };
}

/** Receivables aging: unpaid balances bucketed by days past due date. */
export function aging(list: Invoice[]) {
  const b = { current: 0, d30: 0, d60: 0, d90: 0 };
  for (const i of list) {
    if (i.status === "Draft" || i.balance <= 0) continue;
    if (i.daysPastDue <= 0) b.current += i.balance;
    else if (i.daysPastDue <= 30) b.d30 += i.balance;
    else if (i.daysPastDue <= 60) b.d60 += i.balance;
    else b.d90 += i.balance;
  }
  return b;
}

export const getInvoices = () => delay(orders.filter((o) => o.status !== "Cancelled").map((o) => toInvoice(o)));

/** Prototype customer-portal identity. */
export const PORTAL_CUSTOMER = { name: "Alicia Ramdass", account: "BX-10482", email: "alicia.ramdass@mail.com", phone: "+1 (305) 555-0142", address: "1840 NW 7th Ave, Miami, FL 33136" };
export const isMine = (o: Order) => o.shipper === PORTAL_CUSTOMER.name || Number(o.id) % 10 === 1;
export const getMyOrders = () => delay(orders.filter(isMine));
