import { z } from "zod";
import { createOrder } from "./orders";
import { PORTAL_CUSTOMER } from "./invoices";
import { PORTS, orders, type Order } from "@/mocks/data";

export const pickupAddresses = [
  { address: "1840 NW 7th Ave", city: "Miami", state: "FL", zip: "33136" },
  { address: "1450 NW 79th St", city: "Miami", state: "FL", zip: "33147" },
];
const required = (label: string) => z.string().trim().min(2, `${label} is required.`);
const phone = z.string().trim().refine(value => value.replace(/\D/g, "").length >= 7, "Enter a valid phone number.");
export const pickupSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a pickup date.").refine(value => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, "Choose a valid date."),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start time."),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose an end time."),
  address: required("Pickup address"), address2: z.string().trim(), city: required("City"), state: z.string().trim().regex(/^[A-Za-z]{2}$/, "Use a two-letter state code."), zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code."),
  phone, instructions: z.string().trim().max(1000, "Keep instructions under 1,000 characters."),
  recipient: required("Recipient name"), recipientPhone: phone, recipientAddress: required("Recipient address"), recipientCity: required("Recipient city"),
  port: z.string().refine(value => PORTS.some(port => port.name === value), "Choose a destination port."),
  deliveryType: z.enum(["Door to Port", "Door to Door"]), serviceType: z.enum(["Ocean", "Air"]),
  items: z.array(z.object({ qty: z.number().int("Enter a whole number.").min(1, "Quantity must be at least 1."), commodity: required("Cargo description"), weight: z.number().finite().min(0, "Weight cannot be negative.") })).min(1, "Add at least one cargo item."),
  photos: z.array(z.object({ name: z.string(), dataUrl: z.string().max(7_000_000, "Photo is too large.").regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/, "Choose a JPG, PNG or WebP photo.") })).max(4, "Add up to 4 photos."),
}).refine(value => value.endTime > value.startTime, { path: ["endTime"], message: "End time must be after start time." });
export type PickupInput = z.infer<typeof pickupSchema>;
export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function validatePickup(input: PickupInput, today = localDate()) {
  return pickupSchema.refine(value => value.date >= today, { path: ["date"], message: "Choose today or a future pickup date." }).parse(input);
}
const submitted = new Map<string, Order>();
export async function createMyPickup(input: PickupInput, requestId: string): Promise<Order> {
  if (!requestId.trim()) throw new Error("Please reopen the request and try again.");
  const prior = submitted.get(requestId);
  if (prior) return structuredClone(prior);
  const data = validatePickup(input);
  const pending = createOrder({
    bookDate: localDate(), shipDate: null, status: "Pending", shipper: PORTAL_CUSTOMER.name, shipperPhone: data.phone,
    city: data.city, state: data.state.toUpperCase(), consignee: data.recipient, consigneePhone: data.recipientPhone, port: data.port,
    agent: null, container: null, deliveryType: data.deliveryType, serviceType: data.serviceType,
    items: data.items.map(item => ({ ...item, cubicFeet: 0, amount: 0 })), freight: 0, pickup: 0, handling: 0, insurance: 0, discount: 0, paid: 0,
    pickupDetails: { date: data.date, startTime: data.startTime, endTime: data.endTime, address: data.address, address2: data.address2, zip: data.zip, instructions: data.instructions, recipientAddress: data.recipientAddress, recipientCity: data.recipientCity, photos: data.photos },
  });
  // createOrder inserts synchronously; reserve this submission before simulated latency.
  const order = orders[0];
  if (order) submitted.set(requestId, structuredClone(order));
  return pending;
}