// Shared protection for every server function that spends AI credits.
// The prototype has no real sign-in yet, so this limits each client address. Real sign-in comes with the backend.
export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const recent = (hits.get(key) ?? []).filter(t => now() - t < windowMs);
    if (recent.length >= max) { hits.set(key, recent); return false; }
    hits.set(key, [...recent, now()]);
    return true;
  };
}

const perMinute = createLimiter(8, 60_000);
const perDay = createLimiter(150, 86_400_000);

export async function enforceAiLimit() {
  const { getRequestIP } = await import("@tanstack/react-start/server");
  const key = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  if (!perMinute(key)) throw new Error("Too many scans. Wait a minute and try again.");
  if (!perDay(key)) throw new Error("Daily scan limit reached. Try again tomorrow.");
}

export const validImage = (v: string) => /^data:image\/(png|jpe?g|webp);base64,/.test(v) && v.length <= 8_000_000;
