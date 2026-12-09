import { describe, expect, it } from "vitest";
import { documentTypesForStatus, validSignatureInput } from "@/api/documents";

describe("Customer documents", () => {
  it("starts a pending shipment with a bill of lading only", () => {
    expect(documentTypesForStatus("Pending")).toEqual(["Bill of Lading"]);
  });

  it("adds the warehouse receipt once cargo reaches the warehouse", () => {
    expect(documentTypesForStatus("In Warehouse")).toEqual(["Bill of Lading", "Warehouse Receipt"]);
  });

  it("adds the arrival notice once cargo arrives", () => {
    expect(documentTypesForStatus("Arrived")).toEqual(["Bill of Lading", "Warehouse Receipt", "Arrival Notice"]);
  });

  it("makes all four documents available after delivery", () => {
    expect(documentTypesForStatus("Delivered")).toEqual(["Bill of Lading", "Warehouse Receipt", "Arrival Notice", "Delivery Receipt"]);
  });

  it("requires a full name and acceptance before signing", () => {
    expect(validSignatureInput({ signedBy: "Al", agreed: true })).toBe(false);
    expect(validSignatureInput({ signedBy: "Alicia Ramdass", agreed: false })).toBe(false);
    expect(validSignatureInput({ signedBy: "Alicia Ramdass", agreed: true })).toBe(true);
  });
});
