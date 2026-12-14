import { delay } from "./_client";
import { audit } from "./audit";
import { logStatus } from "./orders";
import { orders, type Order } from "@/mocks/data";

// ---- Contract of carriage: the client supplies the real legal text. ----
export const CONTRACT_VERSION = "v1";
export const CONTRACT_TEXT = "Placeholder contract of carriage. Replace with the client's approved terms before go-live.";

export function acceptContract(orderId: string, name: string, agreed: boolean) {
  const o = orders.find(x => x.id === orderId);
  if (!o) throw new Error("BOL not found.");
  if (o.status === "Cancelled") throw new Error("A cancelled BOL cannot be signed.");
  if (o.contract) throw new Error("The contract has already been accepted.");
  if (!agreed) throw new Error("Tick the box to accept the contract.");
  if (name.trim().toLowerCase() !== o.shipper.trim().toLowerCase()) throw new Error("Type the shipper's full name exactly as it appears on the BOL.");
  audit("Contract accepted", o.bol, name.trim());
  o.contract = { name: name.trim(), at: new Date().toISOString(), version: CONTRACT_VERSION };
  return delay(o);
}

// ---- Customs: a hold stops the BOL going into a container. ----
export const onCustomsHold = (o: Pick<Order, "customs">) => o.customs?.at(-1)?.status === "Hold";

export function setCustoms(orderId: string, status: "Hold" | "Cleared", note: string, user: string) {
  const o = orders.find(x => x.id === orderId);
  if (!o) throw new Error("BOL not found.");
  if (o.status === "Cancelled") throw new Error("A cancelled BOL cannot be changed.");
  if (!note.trim()) throw new Error("Add a note for the customs entry.");
  if (o.customs?.at(-1)?.status === status) throw new Error(`Customs is already marked ${status.toLowerCase()}.`);
  o.customs = [...(o.customs ?? []), { status, note: note.trim(), at: new Date().toISOString(), user }];
  audit("Customs", o.bol, `${status}: ${note.trim()}`, user);
  return delay(o);
}

// ---- Insurance claims ----
export interface Claim { id: string; bol: string; type: "Damage" | "Loss"; description: string; claimed: number; approved: number; status: "Open" | "Approved" | "Rejected" | "Paid"; note: string; created: string }
const claims: Claim[] = [];
export const getClaims = () => delay(claims);

export function createClaim(input: { bol: string; type: Claim["type"]; description: string; claimed: number }) {
  const o = orders.find(x => x.bol === input.bol.trim());
  if (!o) throw new Error("No BOL with that number.");
  if (o.status === "Cancelled" || !(o.insurance > 0)) throw new Error("Claims can only be filed on insured BOLs that are not cancelled.");
  if (!input.description.trim() || !(input.claimed > 0)) throw new Error("Describe the claim and enter the amount claimed.");
  if (claims.some(c => c.bol === o.bol && c.status === "Open")) throw new Error("This BOL already has an open claim.");
  const claim: Claim = { ...input, bol: o.bol, id: `CLM-${101 + claims.length}`, approved: 0, status: "Open", note: "", created: new Date().toISOString().slice(0, 10) };
  claims.unshift(claim);
  return delay(claim);
}

/** Approved, Rejected and Paid are final, except Approved which can still be marked Paid. */
export function decideClaim(id: string, decision: "Approved" | "Rejected" | "Paid", opts: { approved?: number; note?: string } = {}) {
  const c = claims.find(x => x.id === id);
  if (!c) throw new Error("Claim not found.");
  const allowed = c.status === "Open" ? ["Approved", "Rejected"] : c.status === "Approved" ? ["Paid"] : [];
  if (!allowed.includes(decision)) throw new Error(`A ${c.status.toLowerCase()} claim cannot be ${decision.toLowerCase()}.`);
  if (decision === "Approved") {
    if (!(opts.approved! > 0) || opts.approved! > c.claimed) throw new Error("Approved amount must be above zero and no more than the amount claimed.");
    c.approved = opts.approved!;
  }
  if (decision === "Rejected" && !opts.note?.trim()) throw new Error("Give a reason for rejecting the claim.");
  c.status = decision;
  audit("Claim", c.bol, `${c.id} ${decision.toLowerCase()}${opts.note ? `: ${opts.note}` : ""}`);
  if (opts.note) c.note = opts.note.trim();
  return delay(c);
}
