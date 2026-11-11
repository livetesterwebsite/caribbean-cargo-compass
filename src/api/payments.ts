import { delay } from "./_client";
import { payments, type Payment } from "@/mocks/data";
export type { Payment };
export const getPayments = () => delay(payments);
export const createPayment = (p: Omit<Payment, "id">) => { const n = { ...p, id: `PAY-${9000 + payments.length}` }; payments.unshift(n); return delay(n); };
