import { describe, expect, it } from "vitest";
import { cancelOrder, cloneOrder, markPickedUp, updateOrder, getOrders } from "./orders";

describe("BOL lifecycle", () => {
  it("records pickup and permanent cancellation, and clones as a new BOL", async () => {
    const source = (await getOrders())[0]!;
    const copy = await cloneOrder(source.id);
    expect(copy).toMatchObject({ status: "Pending", paid: 0, container: null });
    expect(copy.bol).not.toBe(source.bol);
    await markPickedUp(copy.id, "tester");
    expect(() => cancelOrder(copy.id, " ", "tester")).toThrow(/reason/);
    const done = await cancelOrder(copy.id, "Customer request", "tester");
    expect(done.history?.map(h => h.status)).toEqual(["Picked Up", "Cancelled"]);
    expect(() => updateOrder(copy.id, { status: "Pending" })).toThrow(/cancelled/);
  });
});
