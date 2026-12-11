import { describe, expect, it } from "vitest";
import { getContainers, prepareContainer, receiveCargo, recordTally, shipContainer, transferReceiptToBOL, type NewReceiptInput } from "./operations";
import { getOrder, updateOrder } from "./orders";
import { PORTS } from "@/mocks/data";

const input: NewReceiptInput = { shipper: "A", shipperPhone: "3055550100", consignee: "B", consigneePhone: "5925550100", destinationPort: PORTS[0]!.name, portOfLoading: "Miami", hazardous: true, date: "2026-12-11", location: "A1", notes: "", packages: [{ trackingNumber: "T1", description: "Box", lengthIn: 12, widthIn: 12, heightIn: 12, grossWeightLb: 5 }] };
const tally = { date: "2026-12-11", notes: "" };

describe("warehouse and BOL rules", () => {
  it("blocks a short count until the tally is corrected, and keeps history", async () => {
    const r = await receiveCargo(input);
    await recordTally({ ...tally, receiptId: r.id, counted: 0, condition: "Good" });
    expect(() => transferReceiptToBOL(r.id)).toThrow(/counted 0 of 1/);
    expect(() => recordTally({ ...tally, receiptId: r.id, counted: 1, condition: "Damaged" })).toThrow(/damage/);
    const fixed = await recordTally({ ...tally, receiptId: r.id, counted: 1, condition: "Damaged", notes: "Dented" });
    expect(fixed.history).toHaveLength(1);
    const order = await transferReceiptToBOL(r.id);
    expect(order).toMatchObject({ hazardous: true, shipperPhone: "3055550100", warehouseNotes: "Damaged: Dented" });
  });
  it("never revives a cancelled BOL when its container ships", async () => {
    const ids: string[] = [];
    for (const n of [1, 2]) {
      const r = await receiveCargo(input);
      await recordTally({ ...tally, receiptId: r.id, counted: 1, condition: "Good" });
      ids.push((await transferReceiptToBOL(r.id)).id);
    }
    const c = await prepareContainer({ number: "TEST0000001", port: input.destinationPort, vessel: "V", etd: "2026-12-20", eta: "2026-12-27", seal: "S1", orderIds: ids });
    const id = ids[0]!;
    await updateOrder(id, { status: "Cancelled" });
    expect((await getContainers()).find(x => x.id === c.id)!.orderIds).not.toContain(id);
    await shipContainer(c.id);
    expect((await getOrder(id))!.status).toBe("Cancelled");
  });
});
