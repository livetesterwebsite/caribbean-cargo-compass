import { orderTotal, type Order } from "@/mocks/data";

// Defaults come from the Get-It-Ship terms; the client confirms and edits them.
export const feeSettings = { freeDays: 14, dailyFee: 8.5, monthlyCap: 250, perCuFtDay: 0.4, cuFtThreshold: 25, collectPct: 20, collectMin: 20 };
export type FeeSettings = typeof feeSettings;

const cents = (n: number) => Math.round(n * 100) / 100;
export const collectFeeFor = (o: Order) => cents(Math.max(feeSettings.collectMin, (orderTotal({ ...o, collectFee: 0 }) * feeSettings.collectPct) / 100));
export const cubicFeetOf = (o: Pick<Order, "items">) => o.items.reduce((s, i) => s + i.cubicFeet * i.qty, 0);

/** Storage starts counting when the cargo reached the warehouse. */
export const storedSince = (o: Order) => o.history?.find(h => h.status === "In Warehouse" || h.status === "Picked Up")?.at.slice(0, 10) ?? o.bookDate;

export function storageDue(o: Order, today: string) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(storedSince(o))) / 86_400_000));
  const billable = Math.max(0, days - feeSettings.freeDays);
  const cuft = cubicFeetOf(o);
  // Assumed reading of the terms: small cargo pays a flat daily fee capped per 30-day month; cargo over the size threshold pays per cubic foot per day.
  const amount = cuft > feeSettings.cuFtThreshold
    ? billable * feeSettings.perCuFtDay * cuft
    : Math.min(billable * feeSettings.dailyFee, Math.ceil(billable / 30) * feeSettings.monthlyCap);
  return { days, freeDaysLeft: Math.max(0, feeSettings.freeDays - days), billable, amount: cents(amount) };
}
