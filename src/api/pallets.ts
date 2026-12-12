import { delay } from "./_client";
import { HANDLING_FLAGS, type HandlingFlag } from "@/lib/pallet-scan.functions";

export interface Pallet { id: string; lengthIn: number; widthIn: number; heightIn: number; weightLb: number; flags: HandlingFlag[]; source: "Scan" | "Manual"; receiptId: string; notes: string; created: string }
const pallets: Pallet[] = [];
export const getPallets = () => delay(pallets);

/** Every value is confirmed by staff before it is saved. */
export function savePallet(input: Omit<Pallet, "id" | "created">) {
  if ([input.lengthIn, input.widthIn, input.heightIn].some(v => !(v > 0 && v <= 600))) throw new Error("Enter length, width and height in inches (up to 600).");
  if (!(input.weightLb > 0 && input.weightLb <= 100_000)) throw new Error("Enter the weight in pounds. It is never filled in from a guess.");
  if (input.flags.some(f => !HANDLING_FLAGS.includes(f))) throw new Error("Unknown handling flag.");
  const record: Pallet = { ...input, flags: [...input.flags], id: `PLT-${101 + pallets.length}`, created: new Date().toISOString().slice(0, 10) };
  pallets.unshift(record);
  return delay(record);
}
