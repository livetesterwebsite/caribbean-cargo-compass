import { delay } from "./_client";
import { customers, type Customer } from "@/mocks/data";
export type { Customer };
export const getCustomers = () => delay(customers);
export const createCustomer = (c: Omit<Customer, "id" | "code">) => { const n = { ...c, id: `c${customers.length + 1}`, code: `CUS-${1001 + customers.length}` }; customers.unshift(n); return delay(n); };
