import { delay } from "./_client";
import { PORTS } from "@/mocks/data";
export type Port = (typeof PORTS)[number];
export const getPorts = () => delay(PORTS);
export const createPort = (p: Omit<Port, "id">) => { const n = { ...p, id: `p${Date.now()}` }; PORTS.push(n); return delay(n); };
export const updatePort = (id: string, p: Omit<Port, "id">) => { const i = PORTS.findIndex((x) => x.id === id); if (i >= 0) PORTS[i] = { ...p, id }; return delay(PORTS[i]); };
export const deletePort = (id: string) => { const i = PORTS.findIndex((x) => x.id === id); if (i >= 0) PORTS.splice(i, 1); return delay(true); };
