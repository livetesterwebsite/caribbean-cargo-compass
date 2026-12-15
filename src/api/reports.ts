import { delay } from "./_client";
import { checkLoad } from "./capacity";
import { getContainers, weightOf } from "./operations";
import { ledger } from "./payments";
import { orders, payments } from "@/mocks/data";

export const REPORTS = { "shipments-status": "Shipments by status", "shipments-port": "Shipments by port", collections: "Collections by month", outstanding: "Outstanding balances", containers: "Container loads" } as const;
export type ReportKind = keyof typeof REPORTS;
export interface Report { title: string; columns: string[]; rows: (string | number)[][] }
const n2 = (n: number) => Math.round(n * 100) / 100;
const cu = (o: (typeof orders)[number]) => o.items.reduce((s, i) => s + i.cubicFeet * i.qty, 0);

/** Dates are inclusive and compared as YYYY-MM-DD text. Cancelled BOLs count only in the status report. */
export async function runReport(kind: ReportKind, from: string, to: string): Promise<Report> {
  if (!(kind in REPORTS)) throw new Error("Choose a report.");
  if (!from || !to || from > to) throw new Error("Choose a start date that is not after the end date.");
  const inRange = (d: string) => d >= from && d <= to;
  const title = `${REPORTS[kind]}, ${from} to ${to}`;
  const group = (key: (o: (typeof orders)[number]) => string) => {
    const m = new Map<string, { bols: number; cu: number; lb: number }>();
    orders.filter(o => inRange(o.bookDate) && (kind === "shipments-status" || o.status !== "Cancelled")).forEach(o => { const g = m.get(key(o)) ?? { bols: 0, cu: 0, lb: 0 }; g.bols++; g.cu += cu(o); g.lb += weightOf(o); m.set(key(o), g); });
    return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, g]) => [k, g.bols, n2(g.cu), n2(g.lb)]);
  };
  if (kind === "shipments-status") return delay({ title, columns: ["Status", "BOLs", "Cubic ft", "Weight lb"], rows: group(o => o.status) });
  if (kind === "shipments-port") return delay({ title, columns: ["Port", "BOLs", "Cubic ft", "Weight lb"], rows: group(o => o.port) });
  if (kind === "collections") {
    const m = new Map<string, { count: number; total: number }>();
    payments.filter(p => inRange(p.date)).forEach(p => { const k = p.date.slice(0, 7); const g = m.get(k) ?? { count: 0, total: 0 }; g.count++; g.total += p.amount; m.set(k, g); });
    return delay({ title, columns: ["Month", "Payment entries", "Collected $"], rows: [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, g]) => [k, g.count, n2(g.total)]) });
  }
  if (kind === "outstanding") {
    const dates = new Map(orders.map(o => [o.bol, o.bookDate]));
    const rows = ledger().rows.filter(r => r.outstanding > 0 && inRange(dates.get(r.bol) ?? "")).sort((a, b) => b.outstanding - a.outstanding).map(r => [r.bol, r.customer, r.port, r.status, r.charged, r.collected, r.outstanding]);
    return delay({ title, columns: ["BOL", "Customer", "Port", "Status", "Charged $", "Collected $", "Outstanding $"], rows });
  }
  const containers = (await getContainers()).filter(c => c.orderIds.length >= 0);
  const rows = containers.map(c => {
    const cargo = orders.filter(o => c.orderIds.includes(o.id) && o.status !== "Cancelled");
    const load = checkLoad(c.size ?? "40ft", c.loadType ?? "LCL", cargo);
    return [c.number, c.port, c.status, cargo.length, n2(load.cubicFeet), `${load.volumePct.toFixed(1)}%`, n2(load.weightLb)];
  });
  return { title: `${REPORTS[kind]} (all containers)`, columns: ["Container", "Port", "Status", "BOLs", "Cubic ft", "Volume used", "Weight lb"], rows };
}
