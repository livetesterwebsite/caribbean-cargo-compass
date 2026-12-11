import { delay } from "./_client";
import { orders, type Order } from "@/mocks/data";
export type { Order };
export const getOrders = () => delay(orders);
export const getOrder = (id: string) => delay(orders.find((o) => o.id === id || o.bol === id) ?? null);
export const createOrder = (o: Omit<Order, "id" | "bol">) => { const n = { ...o, id: String(orders.length + 1), bol: `BOL-${26000 + orders.length}` } as Order; orders.unshift(n); return delay(n); };
export const updateOrder = (id: string, patch: Partial<Order>) => {
  const o = orders.find((x) => x.id === id);
  if (o?.status === "Cancelled" && patch.status && patch.status !== "Cancelled") throw new Error("A cancelled BOL cannot be reactivated.");
  if (o) Object.assign(o, patch);
  return delay(o ?? null);
};
