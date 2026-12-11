import { delay } from "./_client";
import { orders, PORTS, type Order } from "@/mocks/data";

// Session-only demo records, matching the other prototype API modules.
export interface Delivery { id: string; orderId: string; bol: string; consignee: string; port: string; address: string; date: string; driver: string; status: "Scheduled" | "Delivered" }
export interface ReceiptPackage { trackingNumber: string; description: string; lengthIn: number; widthIn: number; heightIn: number; grossWeightLb: number }
export interface Receipt { id: string; orderId?: string; bol?: string; shipper: string; shipperPhone: string; consignee: string; consigneePhone: string; destinationPort: string; portOfLoading: string; hazardous: boolean; date: string; location: string; packages: ReceiptPackage[]; pieces: number; weight: number; notes: string; status: "Received" | "Tallied" | "Transferred" }
export type NewReceiptInput = Omit<Receipt, "id" | "orderId" | "bol" | "pieces" | "weight" | "status">;
export interface Tally { id: string; receiptId: string; bol: string | null; date: string; expected: number; counted: number; condition: "Good" | "Damaged"; notes: string; history?: { date: string; counted: number; condition: "Good" | "Damaged"; notes: string }[] }
export interface Container { id: string; number: string; port: string; vessel: string; etd: string; eta: string; seal: string; status: "Draft" | "Shipped"; orderIds: string[] }
export const piecesOf = (order: Order) => order.items.reduce((sum, item) => sum + item.qty, 0);
export const weightOf = (order: Order) => order.items.reduce((sum, item) => sum + item.weight * item.qty, 0);
export const volumeOf = (order: Order) => order.items.reduce((sum, item) => sum + item.cubicFeet * item.qty, 0);

const deliveries: Delivery[] = orders.filter(o => o.status === "Arrived" || o.status === "Delivered").slice(0, 16).map((o, i) => ({ id: `DLV-${301 + i}`, orderId: o.id, bol: o.bol, consignee: o.consignee, port: o.port, address: `${20 + i} Main Street, ${o.port}`, date: "2026-11-18", driver: ["Andre Williams", "Kezia Singh"][i % 2] ?? "Andre Williams", status: o.status === "Delivered" ? "Delivered" : "Scheduled" }));
const receipts: Receipt[] = orders.filter(o => o.status === "In Warehouse").slice(0, 12).map((o, i) => ({ id: `WRC-${501 + i}`, orderId: o.id, bol: o.bol, shipper: o.shipper, shipperPhone: o.shipperPhone, consigneePhone: o.consigneePhone, consignee: o.consignee, destinationPort: o.port, portOfLoading: "Miami", hazardous: false, date: "2026-11-17", location: `Miami / A-${i + 1}`, packages: [], pieces: piecesOf(o), weight: weightOf(o), notes: "", status: "Transferred" }));
const tallies: Tally[] = receipts.slice(0, 6).map((r, i) => ({ id: `TLY-${701 + i}`, receiptId: r.id, bol: r.bol ?? null, date: r.date, expected: r.pieces, counted: r.pieces, condition: "Good", notes: "" }));
const containers: Container[] = Array.from(new Set(orders.filter(o => o.container).map(o => o.container))).slice(0, 8).flatMap((number, i) => {
  const cargo = orders.filter(o => o.container === number);
  const first = cargo[0];
  if (!number || !first) return [];
  return [{ id: `CNT-${801 + i}`, number, port: first.port, vessel: "Caribbean Voyager", etd: "2026-11-20", eta: "2026-11-27", seal: `SL-${4001 + i}`, status: first.status === "In Container" ? "Draft" as const : "Shipped" as const, orderIds: cargo.map(o => o.id) }];
});

export const getDeliveries = () => delay(deliveries);
export const getReceipts = () => delay(receipts);
export const getTallies = () => delay(tallies);
const isActive = (id: string) => orders.some(o => o.id === id && o.status !== "Cancelled");
export const getContainers = () => delay(containers.map(c => ({ ...c, orderIds: c.orderIds.filter(isActive) })));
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
  return delay(record);
}
export function receiveCargo(input: NewReceiptInput) {
  if (!input.shipper.trim()) throw new Error("Enter a shipper name.");
  if (!input.consignee.trim()) throw new Error("Enter a consignee name.");
  if (!PORTS.some(port => port.name === input.destinationPort)) throw new Error("Select a valid destination port.");
  if ([input.shipperPhone, input.consigneePhone].some(p => p.replace(/\D/g, "").length < 7)) throw new Error("Enter a valid shipper and consignee phone.");
  if (!input.portOfLoading.trim()) throw new Error("Enter a port of loading.");
  if (!input.location.trim()) throw new Error("Enter a warehouse location.");
  if (!input.packages.length) throw new Error("Add at least one package.");
  const trackingNumbers = input.packages.map(pkg => pkg.trackingNumber.trim().toLowerCase());
  if (trackingNumbers.some(value => !value)) throw new Error("Enter a tracking number for every package.");
  if (new Set(trackingNumbers).size !== trackingNumbers.length) throw new Error("Tracking numbers must be unique within the receipt.");
  if (input.packages.some(pkg => !pkg.description.trim())) throw new Error("Enter a description for every package.");
  if (input.packages.some(pkg => ![pkg.lengthIn, pkg.widthIn, pkg.heightIn].every(value => Number.isFinite(value) && value > 0))) throw new Error("Enter positive package measurements in inches.");
  if (input.packages.some(pkg => !Number.isFinite(pkg.grossWeightLb) || pkg.grossWeightLb <= 0)) throw new Error("Enter a positive gross weight in pounds for every package.");
  const record: Receipt = {
    ...input,
    shipper: input.shipper.trim(),
    consignee: input.consignee.trim(),
    portOfLoading: input.portOfLoading.trim(),
    location: input.location.trim(),
    id: `WRC-${501 + receipts.length}`,
    pieces: input.packages.length,
    weight: input.packages.reduce((sum, pkg) => sum + pkg.grossWeightLb, 0),
    status: "Received",
  };
  receipts.unshift(record);
  return delay(record);
}
export function recordTally(input: Pick<Tally, "receiptId" | "date" | "counted" | "condition" | "notes">) {
  const receipt = receipts.find(r => r.id === input.receiptId);
  if (!receipt) throw new Error("Select an existing warehouse receipt.");
  if (receipt.status === "Transferred") throw new Error("A transferred receipt cannot be tallied again.");
  if (!Number.isInteger(input.counted) || input.counted < 0) throw new Error("Enter a whole-number piece count.");
  if (input.condition === "Damaged" && !input.notes.trim()) throw new Error("Describe the damage in the notes.");
  const existing = tallies.find(t => t.receiptId === receipt.id);
  if (existing) {
    const { date, counted, condition, notes } = existing;
    existing.history = [...(existing.history ?? []), { date, counted, condition, notes }];
    Object.assign(existing, input);
    return delay(existing);
  }
  const record: Tally = { ...input, id: `TLY-${701 + tallies.length}`, bol: receipt.bol ?? null, expected: receipt.pieces };
  tallies.unshift(record);
  receipt.status = "Tallied";
  return delay(record);
}
export function transferReceiptToBOL(receiptId: string) {
  const receipt = receipts.find(r => r.id === receiptId);
  if (!receipt) throw new Error("Warehouse receipt not found.");
  if (receipt.orderId) {
    const existing = orders.find(order => order.id === receipt.orderId);
    if (!existing) throw new Error("The BOL linked to this receipt could not be found.");
    receipt.bol = existing.bol;
    receipt.status = "Transferred";
    return delay(existing);
  }
  const tally = tallies.find(t => t.receiptId === receipt.id);
  if (!tally) throw new Error("Record a tally before transferring this receipt to a BOL.");
  if (tally.counted !== receipt.pieces) throw new Error(`Tally counted ${tally.counted} of ${receipt.pieces} packages. Correct the tally before transferring.`);
  const nextId = String(Math.max(0, ...orders.map(order => Number(order.id) || 0)) + 1);
  const nextBolNumber = Math.max(25999, ...orders.map(order => Number(order.bol.replace(/^BOL-/, "")) || 0)) + 1;
  const order: Order = {
    id: nextId,
    bol: `BOL-${nextBolNumber}`,
    bookDate: receipt.date,
    shipDate: null,
    status: "In Warehouse",
    shipper: receipt.shipper,
    shipperPhone: receipt.shipperPhone,
    city: "",
    state: "",
    consignee: receipt.consignee,
    consigneePhone: receipt.consigneePhone,
    port: receipt.destinationPort,
    agent: null,
    container: null,
    deliveryType: "Port to Port",
    serviceType: "Ocean",
    items: receipt.packages.map(pkg => ({
      qty: 1,
      commodity: pkg.description,
      weight: pkg.grossWeightLb,
      cubicFeet: (pkg.lengthIn * pkg.widthIn * pkg.heightIn) / 1728,
      amount: 0,
      trackingNumber: pkg.trackingNumber,
      measurements: `${pkg.lengthIn} × ${pkg.widthIn} × ${pkg.heightIn} in`,
    })),
    freight: 0,
    pickup: 0,
    handling: 0,
    insurance: 0,
    discount: 0,
    paid: 0,
    warehouseReceiptId: receipt.id,
    portOfLoading: receipt.portOfLoading,
    hazardous: receipt.hazardous,
    warehouseNotes: [receipt.notes, tally.condition === "Damaged" ? `Damaged: ${tally.notes}` : ""].filter(Boolean).join(" | "),
  };
  orders.unshift(order);
  receipt.orderId = order.id;
  receipt.bol = order.bol;
  receipt.status = "Transferred";
  return delay(order);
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
  if (!container.orderIds.some(isActive)) throw new Error("This container has no active BOLs.");
  container.status = "Shipped";
  orders.filter(o => container.orderIds.includes(o.id) && o.status !== "Cancelled").forEach(o => { o.status = "Shipped"; });
  return delay(container);
}