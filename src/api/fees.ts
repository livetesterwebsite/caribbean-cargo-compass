import { delay } from "./_client";
import { audit } from "./audit";
import { collectFeeFor, feeSettings, storageDue, type FeeSettings } from "./fee-settings";
import { orders, TODAY } from "@/mocks/data";

export const getFeeSettings = () => delay({ ...feeSettings });
export function updateFeeSettings(patch: Partial<FeeSettings>) {
  const next = { ...feeSettings, ...patch };
  if (Object.values(next).some(v => !(v >= 0)) || next.collectPct > 100) throw new Error("Fees must be zero or more, and the collect fee at most 100%.");
  Object.assign(feeSettings, next);
  audit("Fee settings changed", "Fees", Object.keys(patch).join(", "));
  return delay({ ...feeSettings });
}

export const getStorageReport = () => delay(orders.filter(o => o.status === "In Warehouse").map(o => ({ order: o, ...storageDue(o, TODAY) })));

/** Writes the storage charge onto the BOL; applying again replaces it with the current amount. */
export function applyStorage(orderId: string) {
  const o = orders.find(x => x.id === orderId);
  if (!o || o.status !== "In Warehouse") throw new Error("Storage applies only to cargo in the warehouse.");
  const due = storageDue(o, TODAY);
  if (due.amount <= 0) throw new Error("No storage is due yet.");
  o.storageFee = due.amount;
  audit("Storage fee added", o.bol, `$${due.amount.toFixed(2)}`);
  return delay(o);
}

export function setCollect(orderId: string, collect: boolean) {
  const o = orders.find(x => x.id === orderId);
  if (!o) throw new Error("BOL not found.");
  if (!["Pending", "Picked Up", "In Warehouse", "In Container"].includes(o.status)) throw new Error("The collect option cannot change once a BOL has shipped or been cancelled.");
  if (o.paid > 0 && !collect) throw new Error("A BOL with payments cannot be switched back from collect.");
  o.collect = collect;
  o.collectFee = collect ? collectFeeFor(o) : 0;
  return delay(o);
}
