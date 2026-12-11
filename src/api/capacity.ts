// Typical working limits; real limits vary by carrier and container.
export const CONTAINER_SIZES = {
  "20ft": { cubicFeet: 1170, weightLb: 47000 },
  "40ft": { cubicFeet: 2390, weightLb: 58000 },
  "40ft HC": { cubicFeet: 2690, weightLb: 58000 },
} as const;
export type ContainerSize = keyof typeof CONTAINER_SIZES;
export type LoadType = "LCL" | "FCL";

export function checkLoad(size: ContainerSize, loadType: LoadType, cargo: { shipper: string; items: { qty: number; weight: number; cubicFeet: number }[] }[]) {
  const sum = (key: "weight" | "cubicFeet") => cargo.reduce((t, o) => t + o.items.reduce((s, i) => s + i[key] * i.qty, 0), 0);
  const limit = CONTAINER_SIZES[size];
  const cubicFeet = sum("cubicFeet");
  const weightLb = sum("weight");
  const problem = cubicFeet > limit.cubicFeet ? `Over volume capacity for a ${size} container.`
    : weightLb > limit.weightLb ? `Over weight capacity for a ${size} container.`
    : loadType === "FCL" && new Set(cargo.map(o => o.shipper.trim().toLowerCase())).size > 1 ? "A full container load (FCL) must have one shipper."
    : "";
  return { cubicFeet, weightLb, volumePct: (cubicFeet / limit.cubicFeet) * 100, weightPct: (weightLb / limit.weightLb) * 100, problem };
}
