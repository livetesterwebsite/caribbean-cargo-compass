import { delay } from "./_client";

// Stand-alone sales deliveries: never linked to shipping orders, and never deleted.
export interface DeliveryItem { description: string; qty: number; price: number }
export interface DeliveryInput { consignee: string; phone: string; address: string; date: string; instructions: string; items: DeliveryItem[]; dropOffFee: number; discount: number }
export interface Delivery extends DeliveryInput { id: string; bol: string; status: "Scheduled" | "Completed" | "Canceled" }

export const totalOf = (d: DeliveryInput) => d.items.reduce((s, i) => s + i.qty * i.price, 0) + d.dropOffFee - d.discount;

const deliveries: Delivery[] = ["Marcia Joseph", "Devon Clarke", "Anita Persaud"].map((consignee, i) => ({
  id: `DLV-${301 + i}`, bol: `BOL-D${1001 + i}`, consignee, phone: "305-555-0140", address: `${20 + i} NW 54th Street, Miami, FL`, date: "2026-12-15", instructions: "",
  items: [{ description: "Empty barrel", qty: i + 1, price: 45 }], dropOffFee: 15, discount: 0, status: i === 2 ? "Completed" : "Scheduled",
}));

export const getDeliveries = () => delay(deliveries);

export function createDelivery(input: DeliveryInput) {
  if (!input.consignee.trim() || !input.address.trim() || !input.date) throw new Error("Enter the consignee, address and date.");
  if (input.phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
  if (!input.items.length || input.items.some(i => !i.description.trim() || !Number.isInteger(i.qty) || i.qty < 1 || !(i.price >= 0))) throw new Error("Each item needs a description, a whole quantity and a price.");
  if (!(input.dropOffFee >= 0) || !(input.discount >= 0) || totalOf(input) < 0) throw new Error("Check the drop-off fee and discount.");
  const n = deliveries.length;
  const record: Delivery = { ...input, items: input.items.map(i => ({ ...i })), id: `DLV-${301 + n}`, bol: `BOL-D${1001 + n}`, status: "Scheduled" };
  deliveries.push(record);
  return delay(record);
}

/** Completed and Canceled are final. */
export function setDeliveryStatus(id: string, status: "Completed" | "Canceled") {
  const record = deliveries.find(d => d.id === id);
  if (!record) throw new Error("Delivery not found.");
  if (record.status !== "Scheduled") throw new Error(`A ${record.status.toLowerCase()} delivery cannot be changed.`);
  record.status = status;
  return delay(record);
}
