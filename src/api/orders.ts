import { delay } from "./_client";
import { audit } from "./audit";
import { collectFeeFor } from "./fee-settings";
import { orders, type Order } from "@/mocks/data";
export type { Order };
export const getOrders = () => delay(orders);
export const getOrder = (id: string) => delay(orders.find((o) => o.id === id || o.bol === id) ?? null);
export const createOrder = (o: Omit<Order, "id" | "bol">) => { const n = { ...o, paid: 0, id: String(orders.length + 1), bol: `BOL-${26000 + orders.length}` } as Order; orders.unshift(n); return delay(n); };
export function logStatus(o: Order, status: Order["status"], user = "Staff", note?: string) {
  if (o.status === "Cancelled") throw new Error("A cancelled BOL cannot be changed.");
  o.status = status;
  audit("BOL status", o.bol, `${status}${note ? `: ${note}` : ""}`, user);
  o.history = [...(o.history ?? []), { status, at: new Date().toISOString(), user, ...(note ? { note } : {}) }];
}
const find = (id: string) => { const o = orders.find(x => x.id === id); if (!o) throw new Error("BOL not found."); return o; };

export const updateOrder = (id: string, patch: Partial<Order>) => {
  const o = find(id);
  if (o.status === "Cancelled") throw new Error("A cancelled BOL cannot be changed.");
  const { status, history: _history, bol: _bol, id: _id, paid: _paid, ...rest } = patch; // paid changes only through payments
  Object.assign(o, rest);
  if (o.collect) o.collectFee = collectFeeFor(o);
  if (status && status !== o.status) logStatus(o, status);
  return delay(o);
};
export function markPickedUp(id: string, user: string) {
  const o = find(id);
  if (o.status !== "Pending") throw new Error("Only a pending pickup can be marked as picked up.");
  logStatus(o, "Picked Up", user);
  return delay(o);
}
export function cancelOrder(id: string, reason: string, user: string) {
  if (!reason.trim()) throw new Error("Enter a reason for cancelling.");
  const o = find(id);
  if (["Shipped", "Arrived", "Delivered"].includes(o.status)) throw new Error("A BOL that has shipped cannot be cancelled.");
  logStatus(o, "Cancelled", user, reason.trim());
  return delay(o);
}
/** A clone is a new pending BOL: no payments, container, receipt, photos or history. */
export function cloneOrder(id: string) {
  const { id: _id, bol: _bol, history: _h, contract: _k, customs: _u, storageFee: _s, collect: _c, collectFee: _f, photos: _p, pickupDetails, warehouseReceiptId: _w, warehouseNotes: _n, ...copy } = find(id);
  return createOrder({ ...copy, items: copy.items.map(i => ({ ...i, trackingNumber: undefined })), ...(pickupDetails ? { pickupDetails: { ...pickupDetails, photos: [] } } : {}), status: "Pending", bookDate: new Date().toISOString().slice(0, 10), shipDate: null, container: null, paid: 0 });
}
