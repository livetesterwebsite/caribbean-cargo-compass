import { delay } from "./_client";
import { getStorageReport } from "./fees";
import { emptyItems, isLow } from "./empties";
import { packages as courierPackages } from "./courier";
import { getClaims } from "./compliance";
import { sailings, isOpen } from "./sailings";
import { onCustomsHold } from "./compliance";
import { orders, orderTotal } from "@/mocks/data";

export interface Alert { id: string; kind: "Storage" | "Customs" | "Sailing" | "Payment" | "Stock" | "Courier" | "Claims"; message: string; to: string }

/** Alerts are worked out from current data, so they clear by themselves once the cause is fixed. */
export async function getAlerts() {
  const alerts: Alert[] = [];
  for (const r of await getStorageReport()) {
    if (r.amount > 0 && r.amount !== (r.order.storageFee ?? 0)) alerts.push({ id: `sto-${r.order.id}`, kind: "Storage", message: `${r.order.bol} owes $${r.amount.toFixed(2)} storage and it is not on the BOL`, to: "/warehouse/storage" });
    else if (r.amount === 0 && r.freeDaysLeft <= 3) alerts.push({ id: `sto-${r.order.id}`, kind: "Storage", message: `${r.order.bol} has ${r.freeDaysLeft} free storage day(s) left`, to: "/warehouse/storage" });
  }
  orders.filter(o => o.status !== "Cancelled" && onCustomsHold(o)).forEach(o => alerts.push({ id: `cus-${o.id}`, kind: "Customs", message: `${o.bol} is on customs hold`, to: `/orders/${o.id}` }));
  const soon = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  sailings.filter(s => isOpen(s) && s.cutOff <= soon).forEach(s => alerts.push({ id: `sai-${s.id}`, kind: "Sailing", message: `Cut-off for ${s.vessel} ${s.voyage} to ${s.port} is ${s.cutOff}`, to: "/manifest/sailings" }));
  orders.filter(o => ["Arrived", "Delivered"].includes(o.status) && o.paid < orderTotal(o)).forEach(o => alerts.push({ id: `pay-${o.id}`, kind: "Payment", message: `${o.bol} has arrived with $${(orderTotal(o) - o.paid).toFixed(2)} unpaid`, to: `/orders/${o.id}` }));
  emptyItems.filter(isLow).forEach(i => alerts.push({ id: `stk-${i.id}`, kind: "Stock", message: `${i.name} is low on stock`, to: "/deliveries/empties" }));
  const loose = courierPackages.filter(p => !p.account).length;
  if (loose) alerts.push({ id: "cou-loose", kind: "Courier", message: `${loose} courier package(s) have no owner`, to: "/courier" });
  const open = (await getClaims()).filter(c => c.status === "Open").length;
  if (open) alerts.push({ id: "clm-open", kind: "Claims", message: `${open} insurance claim(s) waiting for a decision`, to: "/claims" });
  return alerts;
}
export const getAlertsDelayed = () => delay(null).then(getAlerts);
