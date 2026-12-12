// Deterministic fictional mock data for the prototype.
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!;
const int = (a: number, b: number) => Math.floor(rnd() * (b - a + 1)) + a;

export const ORDER_STATUSES = ["Pending", "Picked Up", "In Warehouse", "In Container", "Shipped", "Arrived", "Delivered", "Cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const first = ["Alicia", "Marcus", "Ravi", "Shanice", "Devon", "Kezia", "Andre", "Tamika", "Rohan", "Natalie", "Jermaine", "Priya", "Omar", "Latoya", "Kevin", "Sasha"];
const last = ["Ramdass", "Thompson", "Persaud", "Campbell", "Clarke", "Singh", "Williams", "Brown", "Baptiste", "Mohammed", "Grant", "Ali", "Charles", "Henry"];
const cities = [["Miami", "FL"], ["Fort Lauderdale", "FL"], ["Brooklyn", "NY"], ["Queens", "NY"], ["Orlando", "FL"], ["Hartford", "CT"], ["Atlanta", "GA"]] as const;
const commodities = ["Barrel – household goods", "Box – clothing", "Refrigerator", "Washing machine", "Car parts", "Barrel – food items", "TV 55in", "Furniture set", "Tools"];
export const PORTS = [
  { id: "p1", name: "Georgetown", code: "GEO", country: "Guyana" },
  { id: "p2", name: "Kingston", code: "KIN", country: "Jamaica" },
  { id: "p3", name: "Piarco", code: "POS", country: "Trinidad and Tobago" },
];
export const AGENTS = ["Kingston Port Agency", "Demerara Cargo Services", "Trini Freight Ltd"];
const name = () => `${pick(first)} ${pick(last)}`;
const phone = () => `+1 (${int(305, 954)}) ${int(200, 999)}-${int(1000, 9999)}`;

export interface Customer { id: string; code: string; name: string; phone: string; email: string; status: "Active" | "Inactive"; country: string; addresses: number; city: string }
export const customers: Customer[] = Array.from({ length: 64 }, (_, i) => {
  const n = name(); const c = pick(cities);
  return { id: `c${i + 1}`, code: `CUS-${String(1001 + i)}`, name: n, phone: phone(), email: `${n.toLowerCase().replace(" ", ".")}@mail.com`,
    status: rnd() > 0.15 ? "Active" : "Inactive", country: rnd() > 0.3 ? "USA" : pick(PORTS).country, addresses: int(1, 4), city: c[0] };
});

export interface OrderItem { qty: number; commodity: string; weight: number; cubicFeet: number; amount: number; trackingNumber?: string; measurements?: string }
export interface Order {
  id: string; bol: string; bookDate: string; shipDate: string | null; status: OrderStatus;
  shipper: string; shipperPhone: string; city: string; state: string; consignee: string; consigneePhone: string;
  port: string; agent: string | null; container: string | null; deliveryType: string; serviceType: "Ocean" | "Air";
  items: OrderItem[]; freight: number; pickup: number; handling: number; insurance: number; discount: number; paid: number;
  contract?: { name: string; at: string; version: string }; customs?: { status: "Hold" | "Cleared"; note: string; at: string; user: string }[];
  storageFee?: number; collect?: boolean; collectFee?: number;
  history?: { status: OrderStatus; at: string; user: string; note?: string }[]; photos?: { name: string; dataUrl: string }[];
  warehouseReceiptId?: string; portOfLoading?: string; hazardous?: boolean; warehouseNotes?: string;
  pickupDetails?: { date: string; startTime: string; endTime: string; address: string; address2: string; zip: string; instructions: string; recipientAddress: string; recipientCity: string; photos: { name: string; dataUrl: string }[] };
}
const today = new Date("2026-11-11");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };
export const TODAY = iso(today);

export const orders: Order[] = Array.from({ length: 120 }, (_, i) => {
  const status = pick(ORDER_STATUSES); const c = pick(cities); const port = pick(PORTS);
  const items = Array.from({ length: int(1, 3) }, () => ({ qty: int(1, 4), commodity: pick(commodities), weight: int(40, 400), cubicFeet: int(5, 60), amount: int(60, 350) }));
  const freight = items.reduce((s, it) => s + it.amount * it.qty, 0);
  const pickup = pick([0, 25, 35]); const handling = pick([10, 15, 20]); const insurance = pick([0, 15, 30]); const discount = pick([0, 0, 10, 25]);
  const total = freight + pickup + handling + insurance - discount;
  const paid = status === "Cancelled" ? 0 : pick([0, total, Math.round(total / 2), total]);
  const assigned = ["In Container", "Shipped", "Arrived", "Delivered"].includes(status);
  return {
    id: String(i + 1), bol: `BOL-${26000 + i}`, bookDate: addDays(-int(0, 40)), shipDate: assigned ? addDays(int(-20, 15)) : null,
    status, shipper: name(), shipperPhone: phone(), city: c[0], state: c[1], consignee: name(), consigneePhone: `+${pick(["592", "1876", "1868"])} ${int(200, 999)}-${int(1000, 9999)}`,
    port: port.name, agent: rnd() > 0.25 ? pick(AGENTS) : null, container: assigned ? `MSKU${int(1000000, 9999999)}` : null,
    deliveryType: pick(["Port to Port", "Door to Port", "Port to Door", "Door to Door"]), serviceType: rnd() > 0.15 ? "Ocean" : "Air",
    items, freight, pickup, handling, insurance, discount, paid,
  };
});
export const orderTotal = (o: Pick<Order, "freight" | "pickup" | "handling" | "insurance" | "discount" | "storageFee" | "collectFee">) => o.freight + o.pickup + o.handling + o.insurance - o.discount + (o.storageFee ?? 0) + (o.collectFee ?? 0);

export interface Payment { id: string; date: string; hour: number; amount: number; bol: string; type: string; user: string; deliveryId: string | null; port: string }
// One payment per paid BOL, so history and balances agree from the start.
export const payments: Payment[] = orders.filter(o => o.paid > 0).map((o, i) => ({ id: `PAY-${9000 + i}`, date: o.bookDate, hour: 8 + (i % 10), amount: o.paid, bol: o.bol, type: ["Cash", "Card", "Zelle"][i % 3]!, user: "Staff", deliveryId: null, port: o.port }));

export interface Company { id: string; name: string; plan: "Starter" | "Growth" | "Enterprise"; usage: number; status: "Active" | "Trial" | "Suspended"; orders: number; ports: string[] }
export const companies: Company[] = [
  "Caribbean Express Freight", "Demerara Shipping Co.", "Island Link Cargo", "Trinity Consolidators", "Yard Man Freight", "Essequibo Logistics", "Soca Shipping", "Blue Mountain Cargo", "Berbice Barrel Express", "Port of Spain Movers",
].map((n, i) => ({ id: `co${i + 1}`, name: n, plan: pick(["Starter", "Growth", "Enterprise"] as const), usage: int(12, 98), status: pick(["Active", "Active", "Active", "Trial", "Suspended"] as const), orders: int(40, 900), ports: PORTS.filter(() => rnd() > 0.4).map((p) => p.code) }));

export const activity = [
  { who: "Caribbean Express Freight", what: "upgraded to Growth plan", when: "12 min ago" },
  { who: "Island Link Cargo", what: "opened support ticket #482", when: "38 min ago" },
  { who: "Trinity Consolidators", what: "added port Piarco (POS)", when: "1 h ago" },
  { who: "Soca Shipping", what: "payment of $299 received", when: "3 h ago" },
  { who: "Yard Man Freight", what: "started 14-day trial", when: "Yesterday" },
];

export const calendarEvents = Array.from({ length: 40 }, () => ({ date: `2026-11-${String(int(1, 30)).padStart(2, "0")}`, type: pick(["pickup", "delivery", "etd", "eta"] as const), label: pick(orders).bol }));
