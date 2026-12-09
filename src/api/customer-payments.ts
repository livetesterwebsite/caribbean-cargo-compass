import { delay } from "./_client";
import { isMine, toInvoice } from "./invoices";
import { orders, payments, type Payment } from "@/mocks/data";

export const getMyInvoices = () => delay(orders.filter((order) => isMine(order) && order.status !== "Cancelled").map((order) => toInvoice(order)));
export const getMyPayments = () => {
  const bols = new Set(orders.filter(isMine).map((order) => order.bol));
  return delay(payments.filter((payment) => bols.has(payment.bol)).sort((a, b) => b.date.localeCompare(a.date)));
};

const completed = new Map<string, Payment>();
export async function createMyPayment(input: { orderId: string; amount: number; requestId: string }): Promise<Payment> {
  if (!input.requestId.trim()) throw new Error("Please reopen Pay Now and try again.");
  const prior = completed.get(input.requestId);
  if (prior) return delay(prior);
  const order = orders.find((item) => item.id === input.orderId && isMine(item));
  if (!order) throw new Error("This invoice is not available in your account.");
  if (order.status === "Cancelled" || order.status === "Pending") throw new Error("This invoice is not available for payment yet.");
  const invoice = toInvoice(order);
  const cents = Math.round(input.amount * 100);
  if (!Number.isFinite(input.amount) || cents <= 0 || Math.abs(input.amount * 100 - cents) > 0.000001) throw new Error("Enter a positive amount with no more than two decimal places.");
  if (cents > Math.round(invoice.balance * 100)) throw new Error("Payment is more than the current balance. Please check the invoice.");
  const now = new Date();
  let sequence = 9000 + payments.length;
  while (payments.some((payment) => payment.id === `PAY-${sequence}`)) sequence++;
  const payment: Payment = { id: `PAY-${sequence}`, date: now.toISOString().slice(0, 10), hour: now.getHours(), amount: cents / 100, bol: order.bol, type: "Demo Card", user: "Customer portal (demo)", deliveryId: null, port: order.port };
  // Update both shared records before simulated latency so simultaneous submissions cannot overpay.
  order.paid = (Math.round(order.paid * 100) + cents) / 100;
  payments.unshift(payment);
  completed.set(input.requestId, payment);
  return delay(payment);
}