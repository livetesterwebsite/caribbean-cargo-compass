import { delay } from "./_client";

// Sample catalog and prices: the client enters their real list.
export interface EmptyItem { id: string; name: string; price: number; stock: number; reserved: number; lowAt: number; active: boolean; log: { at: string; change: number; reason: string }[] }
export const emptyItems: EmptyItem[] = [
  { id: "EMP-1", name: "Barrel (55 gal)", price: 45, stock: 40, reserved: 3, lowAt: 10, active: true, log: [] },
  { id: "EMP-2", name: "Storage bin", price: 35, stock: 25, reserved: 0, lowAt: 10, active: true, log: [] },
  { id: "EMP-3", name: "Large box", price: 15, stock: 8, reserved: 0, lowAt: 20, active: true, log: [] },
];
export const availableOf = (i: Pick<EmptyItem, "stock" | "reserved">) => i.stock - i.reserved;
export const isLow = (i: EmptyItem) => i.active && availableOf(i) <= i.lowAt;
export const getEmptyItems = () => delay(emptyItems);

export function addEmptyItem(input: { name: string; price: number; stock: number; lowAt: number }) {
  if (!input.name.trim()) throw new Error("Enter an item name.");
  if (emptyItems.some(i => i.name.toLowerCase() === input.name.trim().toLowerCase())) throw new Error("That item already exists.");
  if (!(input.price >= 0) || !Number.isInteger(input.stock) || input.stock < 0 || !Number.isInteger(input.lowAt) || input.lowAt < 0) throw new Error("Price must be zero or more, and stock and alert level whole numbers.");
  const item: EmptyItem = { ...input, name: input.name.trim(), id: `EMP-${emptyItems.length + 1}`, reserved: 0, active: true, log: [] };
  emptyItems.push(item);
  return delay(item);
}

export function updateEmptyItem(id: string, patch: Partial<Pick<EmptyItem, "price" | "lowAt" | "active">>) {
  const item = emptyItems.find(i => i.id === id);
  if (!item) throw new Error("Item not found.");
  const next = { ...item, ...patch };
  if (!(next.price >= 0) || !Number.isInteger(next.lowAt) || next.lowAt < 0) throw new Error("Price must be zero or more and the alert level a whole number.");
  Object.assign(item, next);
  return delay(item);
}

/** Stock changes are logged with a reason; reserved stock cannot be removed. */
export function adjustStock(id: string, change: number, reason: string) {
  const item = emptyItems.find(i => i.id === id);
  if (!item) throw new Error("Item not found.");
  if (!Number.isInteger(change) || change === 0) throw new Error("Enter a whole number other than zero.");
  if (!reason.trim()) throw new Error("Give a reason for the stock change.");
  if (item.stock + change < item.reserved) throw new Error(`${item.reserved} are reserved for scheduled deliveries, so stock cannot go below that.`);
  item.stock += change;
  item.log.unshift({ at: new Date().toISOString(), change, reason: reason.trim() });
  return delay(item);
}

type Line = { itemId?: string; qty: number };
const tracked = (lines: Line[]) => lines.filter((l): l is Required<Line> => !!l.itemId);

/** Checks every line first, so a failed delivery reserves nothing. */
export function reserveStock(lines: Line[]) {
  const need = new Map<string, number>();
  for (const l of tracked(lines)) need.set(l.itemId, (need.get(l.itemId) ?? 0) + l.qty);
  for (const [id, qty] of need) {
    const item = emptyItems.find(i => i.id === id);
    if (!item || !item.active) throw new Error("An item on this delivery is not available.");
    if (qty > availableOf(item)) throw new Error(`Only ${availableOf(item)} ${item.name} available.`);
  }
  for (const [id, qty] of need) emptyItems.find(i => i.id === id)!.reserved += qty;
}
export function releaseStock(lines: Line[]) { tracked(lines).forEach(l => { const i = emptyItems.find(x => x.id === l.itemId); if (i) i.reserved = Math.max(0, i.reserved - l.qty); }); }
export function consumeStock(lines: Line[]) {
  tracked(lines).forEach(l => { const i = emptyItems.find(x => x.id === l.itemId); if (i) { i.reserved = Math.max(0, i.reserved - l.qty); i.stock = Math.max(0, i.stock - l.qty); i.log.unshift({ at: new Date().toISOString(), change: -l.qty, reason: "Delivered" }); } });
}
