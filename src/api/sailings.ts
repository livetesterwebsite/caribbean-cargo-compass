import { delay } from "./_client";
import { PORTS } from "@/mocks/data";

export interface Sailing { id: string; vessel: string; voyage: string; port: string; cutOff: string; etd: string; eta: string }

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
export const sailings: Sailing[] = PORTS.map((p, i) => ({ id: `SLG-${101 + i}`, vessel: "Caribbean Voyager", voyage: `V${101 + i}`, port: p.name, cutOff: day(5 + i), etd: day(7 + i), eta: day(14 + i) }));

export const isOpen = (s: Sailing) => day(0) <= s.cutOff;
export const getSailings = () => delay(sailings);

export function addSailing(input: Omit<Sailing, "id">) {
  if (!input.vessel.trim() || !input.voyage.trim() || !PORTS.some(p => p.name === input.port)) throw new Error("Enter the vessel, voyage and port.");
  if (!input.cutOff || input.cutOff > input.etd || input.etd > input.eta) throw new Error("Dates must run cut-off, departure, then arrival.");
  const record = { ...input, id: `SLG-${101 + sailings.length}` };
  sailings.push(record);
  return delay(record);
}
