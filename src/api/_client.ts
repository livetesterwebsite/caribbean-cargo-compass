/** Simulated network latency. Replace module bodies with fetch() calls to the Node REST API later. */
export const delay = <T,>(v: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms));
