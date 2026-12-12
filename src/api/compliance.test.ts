import { describe, expect, it } from "vitest";
import { acceptContract, createClaim, decideClaim, setCustoms } from "./compliance";
import { prepareContainer } from "./operations";
import { cloneOrder, getOrder, getOrders, updateOrder } from "./orders";

describe("contract, customs and claims", () => {
  it("holds a BOL out of containers until customs clears it", async () => {
    const o = await cloneOrder((await getOrders())[0]!.id);
    await updateOrder(o.id, { status: "In Warehouse" });
    const request = { number: "CUST0000001", port: o.port, vessel: "V", etd: "2026-12-30", eta: "2027-01-10", seal: "S", orderIds: [o.id] };
    await setCustoms(o.id, "Hold", "Missing invoice", "tester");
    expect(() => prepareContainer(request)).toThrow(/customs hold/);
    expect(() => setCustoms(o.id, "Hold", "again", "tester")).toThrow(/already/);
    await setCustoms(o.id, "Cleared", "Invoice received", "tester");
    expect(() => prepareContainer(request)).not.toThrow(/customs/);
  });
  it("needs the shipper's exact name and ticked box, once only", async () => {
    const o = await cloneOrder((await getOrders())[0]!.id);
    expect(() => acceptContract(o.id, "Someone Else", true)).toThrow(/full name/);
    expect(() => acceptContract(o.id, o.shipper, false)).toThrow(/Tick/);
    await acceptContract(o.id, o.shipper, true);
    expect((await getOrder(o.id))!.contract?.version).toBe("v1");
    expect(() => acceptContract(o.id, o.shipper, true)).toThrow(/already/);
  });
  it("only allows claims on insured BOLs and keeps decisions final", async () => {
    const insured = (await getOrders()).find(x => x.insurance > 0 && x.status !== "Cancelled")!;
    const bad = { bol: insured.bol, type: "Damage" as const, description: "Dented", claimed: 100 };
    expect(() => createClaim({ ...bad, bol: "BOL-0" })).toThrow(/No BOL/);
    const c = await createClaim(bad);
    expect(() => createClaim(bad)).toThrow(/open claim/);
    expect(() => decideClaim(c.id, "Approved", { approved: 500 })).toThrow(/no more than/);
    expect(() => decideClaim(c.id, "Rejected", {})).toThrow(/reason/);
    await decideClaim(c.id, "Approved", { approved: 80 });
    expect(() => decideClaim(c.id, "Rejected", { note: "x" })).toThrow(/cannot be/);
    expect((await decideClaim(c.id, "Paid")).status).toBe("Paid");
  });
});
