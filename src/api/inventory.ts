import { delay } from "./_client";
import { getReceipts } from "./operations";
import { packages as courierPackages } from "./courier";
import { orders } from "@/mocks/data";

export interface Found { kind: "BOL" | "Warehouse receipt" | "Courier package"; ref: string; status: string; where: string; to: string }
const same = (a: string, b: string) => a.replace(/\s+/g, "").toUpperCase() === b.replace(/\s+/g, "").toUpperCase();

/** Looks a scanned or typed code up across BOLs, warehouse receipts (and their package tracking numbers) and courier packages. */
export async function findCargo(query: string): Promise<Found[]> {
  const q = query.trim();
  if (q.length < 3) throw new Error("Enter at least 3 characters of a BOL, receipt or tracking number.");
  const found: Found[] = [];
  const receipts = await getReceipts();
  orders.filter(o => same(o.bol, q) || same(o.bol.replace(/^BOL-/, ""), q)).forEach(o => {
    const r = receipts.find(x => x.orderId === o.id);
    found.push({ kind: "BOL", ref: o.bol, status: o.status, where: o.container ? `Container ${o.container}` : o.status === "In Warehouse" ? `Warehouse${r ? `, ${r.location}` : ""}` : o.status, to: `/orders/${o.id}` });
  });
  receipts.filter(r => same(r.id, q) || r.packages.some(p => same(p.trackingNumber, q))).forEach(r => found.push({ kind: "Warehouse receipt", ref: r.id, status: r.status, where: r.location, to: "/warehouse/receipts" }));
  courierPackages.filter(p => same(p.tracking, q) || same(p.id, q)).forEach(p => found.push({ kind: "Courier package", ref: p.tracking, status: `${p.status}${p.account ? ` (${p.account})` : " (no owner)"}`, where: "Courier warehouse", to: "/courier" }));
  return found;
}

export async function warehouseStock() {
  const receipts = await getReceipts();
  const rows = orders.filter(o => o.status === "In Warehouse").map(o => ({ bol: o.bol, id: o.id, customer: o.shipper, port: o.port, location: receipts.find(r => r.orderId === o.id)?.location ?? "Not recorded", pieces: o.items.reduce((s, i) => s + i.qty, 0) }));
  return delay(rows);
}
