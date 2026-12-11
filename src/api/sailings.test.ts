import { describe, expect, it } from "vitest";
import { addSailing } from "./sailings";
import { arriveContainer, getContainers, prepareContainer, shipContainer } from "./operations";
import { cloneOrder, getOrder, getOrders, updateOrder } from "./orders";

describe("sailings and arrival", () => {
  it("blocks booking after cut-off and marks shipped cargo arrived", async () => {
    const order = await cloneOrder((await getOrders())[0]!.id);
    await updateOrder(order.id, { status: "In Warehouse" });
    const base = { number: "SAIL0000001", port: order.port, vessel: "", etd: "", eta: "", seal: "S", orderIds: [order.id] };
    const past = await addSailing({ vessel: "V", voyage: "1", port: order.port, cutOff: "2020-01-01", etd: "2020-01-02", eta: "2020-01-09" });
    expect(() => prepareContainer({ ...base, sailingId: past.id })).toThrow(/cut-off/);
    const next = await addSailing({ vessel: "V", voyage: "2", port: order.port, cutOff: "2099-01-01", etd: "2099-01-02", eta: "2099-01-09" });
    const c = await prepareContainer({ ...base, sailingId: next.id });
    expect(c.etd).toBe("2099-01-02");
    expect(() => arriveContainer(c.id)).toThrow(/shipped/);
    await shipContainer(c.id);
    await arriveContainer(c.id);
    expect((await getOrder(order.id))!.status).toBe("Arrived");
    expect(() => shipContainer(c.id)).toThrow(/draft/);
    expect((await getContainers()).find(x => x.id === c.id)!.status).toBe("Arrived");
  });
});
