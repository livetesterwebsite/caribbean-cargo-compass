import { describe, expect, it } from "vitest";
import { createMyPickup, localDate, validatePickup, type PickupInput } from "@/api/customer-pickups";
import { getMyOrders, PORTAL_CUSTOMER } from "@/api/invoices";
import { getOrders } from "@/api/orders";

const input = (): PickupInput => ({ date: localDate(), startTime: "09:00", endTime: "12:00", address: "1840 NW 7th Ave", address2: "Unit 2", city: "Miami", state: "FL", zip: "33136", phone: "+1 305 555 0142", instructions: "Call on arrival", recipient: "Marlon Reid", recipientPhone: "+1876 555 0123", recipientAddress: "24 Main Street", recipientCity: "Kingston", port: "Kingston", deliveryType: "Door to Door", serviceType: "Ocean", items: [{ qty: 2, commodity: "Barrel – household goods", weight: 40 }], photos: [{ name: "barrel.png", dataUrl: "data:image/png;base64,YQ==" }] });
describe("customer pickup requests", () => {
  it("requires a pickup date today or later", () => expect(() => validatePickup({ ...input(), date: "2026-12-09" }, "2026-12-10")).toThrow("future pickup date"));
  it("requires an end time after the start time", () => expect(() => validatePickup({ ...input(), endTime: "08:00" })).toThrow("after start time"));
  it("requires a recipient address", () => expect(() => validatePickup({ ...input(), recipientAddress: "" })).toThrow("Recipient address is required"));
  it("requires at least one cargo item", () => expect(() => validatePickup({ ...input(), items: [] })).toThrow("at least one cargo item"));
  it("rejects zero quantities", () => expect(() => validatePickup({ ...input(), items: [{ qty: 0, commodity: "Barrel", weight: 0 }] })).toThrow("at least 1"));
  it("limits photo uploads to four", () => expect(() => validatePickup({ ...input(), photos: Array.from({ length: 5 }, () => ({ name: "p.png", dataUrl: "data:image/png;base64,YQ==" })) })).toThrow("up to 4 photos"));
  it("creates a Pending customer shipment with pickup details and photos visible in both shared lists", async () => {
    const order = await createMyPickup(input(), "pickup-test-one");
    expect(order.shipper).toBe(PORTAL_CUSTOMER.name);
    expect(order.status).toBe("Pending");
    expect(order.paid).toBe(0);
    expect(order.freight).toBe(0);
    expect(order.pickupDetails).toMatchObject({ address: "1840 NW 7th Ave", address2: "Unit 2", recipientAddress: "24 Main Street", instructions: "Call on arrival", photos: input().photos });
    expect((await getMyOrders()).find(item => item.id === order.id)?.consignee).toBe("Marlon Reid");
    expect((await getOrders()).find(item => item.id === order.id)?.items[0]?.qty).toBe(2);
  });
  it("does not duplicate simultaneous submissions", async () => {
    const [first, second] = await Promise.all([createMyPickup(input(), "pickup-test-duplicate"), createMyPickup(input(), "pickup-test-duplicate")]);
    expect(first.id).toBe(second.id);
    expect((await getOrders()).filter(order => order.id === first.id)).toHaveLength(1);
  });
});