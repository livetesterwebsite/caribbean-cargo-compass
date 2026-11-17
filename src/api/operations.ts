import { delay } from "./_client";
import { orders, type Order } from "@/mocks/data";

// Session-only demo records, matching the other prototype API modules.
export interface Delivery { id: string; orderId: string; bol: string; consignee: string; port: string; address: string; date: string; driver: string; status: "Scheduled" | "Delivered" }
export interface Receipt { id: string; orderId: string; bol: string; shipper: string; date: string; location: string; pieces: number; weight: number; notes: string }
export interface Tally { id: string; receiptId: string; bol: string; date: string; expected: number; counted: number; condition: "Good" | "Damaged"; notes: string }
export interface Container { id: string; number: string; port: string; vessel: string; etd: string; eta: string; seal: string; status: "Draft" | "Shipped"; orderIds: string[] }
export const piecesOf = (order: Order) => order.items.reduce((sum, item) => sum + item.qty, 0);
export const weightOf = (order: Order) => order.items.reduce((sum, item) => sum + item.weight * item.qty, 0);
export const volumeOf = (order: Order) => order.items.reduce((sum, item) => sum + item.cubicFeet * item.qty, 0);

const deliveries: Delivery[] = orders.filter(o => o.status === "Arrived" || o.status === "Delivered").slice(0, 16).map((o, i) => ({ id: `DLV-${301 + i}`, orderId: o.id, bol: o.bol, consignee: o.consignee, port: o.port, address: `${20 + i} Main Street, ${o.port}`, date: "2026-11-18", driver: ["Andre Williams", "Kezia Singh"][i % 2] ?? "Andre Williams", status: o.status === "Delivered" ? "Delivered" : "Scheduled" }));
const receipts: Receipt[] = orders.filter(o => o.status === "In Warehouse").slice(0, 12).map((o, i) => ({ id: `WRC-${501 + i}`, orderId: o.id, bol: o.bol, shipper: o.shipper, date: "2026-11-17", location: `Miami / A-${i + 1}`, pieces: piecesOf(o), weight: weightOf(o), notes: "" }));
const tallies: Tally[] = receipts.slice(0, 6).map((r, i) => ({ id: `TLY-${701 + i}`, receiptId: r.id, bol: r.bol, date: r.date, expected: r.pieces, counted: r.pieces, condition: "Good", notes: "" }));
const containers: Container[] = Array.from(new Set(orders.filter(o => o.container).map(o => o.container))).slice(0, 8).flatMap((number, i) => {
  const cargo = orders.filter(o => o.container === number);
  const first = cargo[0];
  if (!number || !first) return [];
  return [{ id: `CNT-${801 + i}`, number, port: first.port, vessel: "Caribbean Voyager", etd: "2026-11-20", eta: "2026-11-27", seal: `SL-${4001 + i}`, status: first.status === "In Container" ? "Draft" as const : "Shipped" as const, orderIds: cargo.map(o => o.id) }];
});

export const getDeliveries = () => delay(deliveries);
export const getReceipts = () => delay(receipts);
export const getTallies = () => delay(tallies);
export const getContainers = () => delay(containers);
export function scheduleDelivery(input: Omit<Delivery, "id" | "bol" | "consignee" | "port" | "status">) {
  const order = orders.find(o => o.id === input.orderId);
  if (!order) throw new Error("Select an existing order.");
  if (deliveries.some(d => d.orderId === order.id)) throw new Error("This order already has a delivery.");
  const record: Delivery = { ...input, id: `DLV-${301 + deliveries.length}`, bol: order.bol, consignee: order.consignee, port: order.port, status: "Scheduled" };
  deliveries.unshift(record);
  return delay(record);
}
export function completeDelivery(id: string) {
  const record = deliveries.find(d => d.id === id);
  if (!record) throw new Error("Delivery not found.");
  record.status = "Delivered";
  const order = orders.find(o => o.id === record.orderId);
  if (order) order.status = "Delivered";
  return delay(record);
}
export function receiveCargo(input: Pick<Receipt, "orderId" | "date" | "location" | "notes">) {
  const order = orders.find(o => o.id === input.orderId);
  if (!order) throw new Error("Select an existing order.");
  if (receipts.some(r => r.orderId === order.id)) throw new Error("This order already has a warehouse receipt.");
  const record: Receipt = { ...input, id: `WRC-${501 + receipts.length}`, bol: order.bol, shipper: order.shipper, pieces: piecesOf(order), weight: weightOf(order) };
  receipts.unshift(record);
  order.status = "In Warehouse";
  return delay(record);
}
export function recordTally(input: Pick<Tally, "receiptId" | "date" | "counted" | "condition" | "notes">) {
  const receipt = receipts.find(r => r.id === input.receiptId);
  if (!receipt) throw new Error("Select an existing warehouse receipt.");
  if (!Number.isInteger(input.counted) || input.counted < 0) throw new Error("Enter a whole-number piece count.");
  if (tallies.some(t => t.receiptId === receipt.id)) throw new Error("This receipt already has a tally.");
  const record: Tally = { ...input, id: `TLY-${701 + tallies.length}`, bol: receipt.bol, expected: receipt.pieces };
  tallies.unshift(record);
  return delay(record);
}
export function prepareContainer(input: Omit<Container, "id" | "status">) {
  const cargo = input.orderIds.map(id => orders.find(o => o.id === id));
  if (!cargo.length || cargo.some(o => !o || o.status !== "In Warehouse" || o.port !== input.port || o.container)) throw new Error("Select unassigned warehouse cargo for the destination port.");
  if (containers.some(c => c.number.toUpperCase() === input.number.toUpperCase())) throw new Error("This container number is already in use.");
  if (input.eta < input.etd) throw new Error("Arrival must be on or after departure.");
  const record: Container = { ...input, number: input.number.toUpperCase(), id: `CNT-${801 + containers.length}`, status: "Draft" };
  containers.unshift(record);
  cargo.forEach(o => { if (o) { o.container = record.number; o.status = "In Container"; o.shipDate = record.etd; } });
  return delay(record);
}
export function shipContainer(id: string) {
  const container = containers.find(c => c.id === id);
  if (!container) throw new Error("Container not found.");
  container.status = "Shipped";
  orders.filter(o => container.orderIds.includes(o.id)).forEach(o => { o.status = "Shipped"; });
  return delay(container);
}