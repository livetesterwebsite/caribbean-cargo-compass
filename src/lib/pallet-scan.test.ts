import { describe, expect, it } from "vitest";
import { inchesPerPixel, measureInches, parseFlags, parseWeight } from "./pallet-scan";

describe("weight from label text", () => {
  it("prefers gross weight, converts kilograms, and handles thousands separators", () => {
    expect(parseWeight("NET WT 400 LB\nGROSS WT 1,250 LBS")).toEqual({ weightLb: 1250, found: "1,250 LBS" });
    expect(parseWeight("Gross weight: 100 kg")!.weightLb).toBeCloseTo(220.5, 1);
    expect(parseWeight("Weight 45,5 kg")!.weightLb).toBeCloseTo(100.3, 1);
  });
  it("does not guess when only net or several unlabelled weights appear", () => {
    expect(parseWeight("NET WT 400 LB")).toBeNull();
    expect(parseWeight("12 lb and 300 lb")).toBeNull();
    expect(parseWeight("no weight here")).toBeNull();
    expect(parseWeight("GROSS 0.1 lb")).toBeNull();
    expect(parseWeight("WT 450 lbs")!.weightLb).toBe(450);
  });
});

describe("handling words", () => {
  it("sets flags only for printed words, ignoring punctuation and case", () => {
    const f = parseFlags("Fragile!  THIS SIDE UP\nDo-not stack\nUN 1993 FLAMMABLE");
    expect(f).toMatchObject({ fragile: true, keepUpright: true, hazardous: true, keepDry: false, temperatureControlled: false });
    expect(parseFlags("KEEP DRY. Don't stack")).toMatchObject({ keepDry: true, doNotStack: true, fragile: false });
    expect(Object.values(parseFlags("ordinary shipping label")).some(Boolean)).toBe(false);
  });
});

describe("measuring from a reference", () => {
  it("scales pixels to inches and rejects bad references", () => {
    const scale = inchesPerPixel(480, 48);
    expect(scale).toBeCloseTo(0.1, 5);
    expect(measureInches({ x: 0, y: 0 }, { x: 300, y: 400 }, scale)).toBe(50);
    expect(() => inchesPerPixel(5, 48)).toThrow(/further apart/);
    expect(() => inchesPerPixel(480, 0)).toThrow(/real length/);
  });
});
