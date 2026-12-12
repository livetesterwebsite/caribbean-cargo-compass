import { delay } from "./_client";
import { createOrder } from "./orders";
import { PORTS, type Order } from "@/mocks/data";

export interface RateCard { port: string; perCubicFoot: number; minPerItem: number; handling: number; pickupFee: number; insurancePct: number }
export interface QuoteItem { qty: number; commodity: string; weight: number; cubicFeet: number }
export interface QuoteInput { port: string; pickup: boolean; declaredValue: number; items: QuoteItem[] }
export interface Quote extends QuoteInput { id: string; created: string; validUntil: string; units: number[]; lines: { label: string; amount: number }[]; total: number; bookedAs?: string }

// Sample rates only: the client enters the real rate card.
export const rateCards: RateCard[] = PORTS.map((p, i) => ({ port: p.name, perCubicFoot: 9 + (i % 4), minPerItem: 45, handling: 25, pickupFee: 35, insurancePct: 2 }));
export const getRateCards = () => delay(rateCards);

export function updateRateCard(port: string, patch: Partial<Omit<RateCard, "port">>) {
  const card = rateCards.find(r => r.port === port);
  if (!card) throw new Error("Rate card not found.");
  const next = { ...card, ...patch };
  if (Object.values(next).some(v => typeof v === "number" && !(v >= 0))) throw new Error("Rates must be zero or more.");
  Object.assign(card, next);
  return delay(card);
}

const cents = (n: number) => Math.round(n * 100) / 100;
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const quotes: Quote[] = [];
export const getQuotes = () => delay(quotes);

export function priceItems(card: RateCard, items: QuoteItem[]) {
  return items.map(i => ({ ...i, unit: cents(Math.max(card.minPerItem, i.cubicFeet * card.perCubicFoot)) }));
}

export function createQuote(input: QuoteInput) {
  const card = rateCards.find(r => r.port === input.port);
  if (!card) throw new Error("Choose a destination port.");
  if (!input.items.length || input.items.some(i => !i.commodity.trim() || !Number.isInteger(i.qty) || i.qty < 1 || !(i.cubicFeet > 0) || !(i.weight >= 0))) throw new Error("Each item needs a description, a whole quantity, cubic feet and weight.");
  if (!(input.declaredValue >= 0)) throw new Error("Declared value cannot be negative.");
  const priced = priceItems(card, input.items);
  const lines = [
    ...priced.map(i => ({ label: `${i.qty} × ${i.commodity}`, amount: cents(i.qty * i.unit) })),
    ...(input.pickup ? [{ label: "Pickup", amount: card.pickupFee }] : []),
    { label: "Handling", amount: card.handling },
    ...(input.declaredValue > 0 ? [{ label: "Insurance", amount: cents(input.declaredValue * card.insurancePct / 100) }] : []),
  ];
  const quote: Quote = { ...input, items: input.items.map(i => ({ ...i })), id: `Q-${1001 + quotes.length}`, created: day(0), validUntil: day(14), units: priced.map(i => i.unit), lines, total: cents(lines.reduce((s, l) => s + l.amount, 0)) };
  quotes.unshift(quote);
  return delay(quote);
}

/** Turns a quote into one pending BOL. Prices come from the quote, not from new input. */
export async function bookQuote(id: string, who: { shipper: string; shipperPhone: string; consignee: string; consigneePhone: string }) {
  const quote = quotes.find(q => q.id === id);
  if (!quote) throw new Error("Quote not found.");
  if (quote.bookedAs) throw new Error(`This quote is already booked as ${quote.bookedAs}.`);
  if (quote.validUntil < day(0)) throw new Error("This quote has expired. Create a new quote.");
  if (Object.values(who).some(v => !v.trim())) throw new Error("Enter the shipper, consignee and both phone numbers.");
  const price = (label: string) => quote.lines.find(l => l.label === label)?.amount ?? 0;
  const items = quote.items.map((i, n) => ({ qty: i.qty, commodity: i.commodity, weight: i.weight, cubicFeet: i.cubicFeet, amount: quote.units[n]! }));
  const order = await createOrder({
    ...who, city: "", state: "", port: quote.port, agent: null, container: null, deliveryType: "Door to Port", serviceType: "Ocean", status: "Pending",
    bookDate: day(0), shipDate: null, items, freight: items.reduce((s, i) => s + i.qty * i.amount, 0), pickup: price("Pickup"), handling: price("Handling"), insurance: price("Insurance"), discount: 0, paid: 0,
  } as Omit<Order, "id" | "bol">);
  quote.bookedAs = order.bol;
  return order;
}
