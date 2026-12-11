import { describe, expect, it } from "vitest";
import { checkLoad } from "./capacity";

const cargo = (shipper: string, cubicFeet: number) => ({ shipper, items: [{ qty: 2, weight: 10, cubicFeet }] });

describe("container load", () => {
  it("checks capacity and the one-shipper FCL rule", () => {
    expect(checkLoad("20ft", "LCL", [cargo("A", 100), cargo("B", 100)]).problem).toBe("");
    expect(checkLoad("20ft", "LCL", [cargo("A", 600)]).problem).toMatch(/volume/);
    expect(checkLoad("40ft", "FCL", [cargo("A", 1), cargo("B", 1)]).problem).toMatch(/one shipper/);
  });
});
