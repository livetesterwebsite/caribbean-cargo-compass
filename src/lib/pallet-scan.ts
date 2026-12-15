// Free, on-device pallet reading: text found by OCR is parsed here, and sizes are measured from a known reference.
export const HANDLING_FLAGS = ["fragile", "doNotStack", "keepUpright", "keepDry", "hazardous", "temperatureControlled"] as const;
export type HandlingFlag = (typeof HANDLING_FLAGS)[number];

const KEYWORDS: Record<HandlingFlag, RegExp[]> = {
  fragile: [/\bFRAGILE\b/, /\bHANDLE WITH CARE\b/],
  doNotStack: [/\bDO NOT STACK\b/, /\bDON T STACK\b/, /\bNON STACKABLE\b/, /\bNO STACKING\b/],
  keepUpright: [/\bTHIS SIDE UP\b/, /\bTHIS WAY UP\b/, /\bKEEP UPRIGHT\b/],
  keepDry: [/\bKEEP DRY\b/, /\bKEEP AWAY FROM (WATER|RAIN)\b/],
  hazardous: [/\bHAZARD(OUS)?\b/, /\bFLAMMABLE\b/, /\bCORROSIVE\b/, /\bDANGEROUS GOODS\b/, /\bUN ?\d{4}\b/],
  temperatureControlled: [/\bKEEP (COLD|COOL|FROZEN)\b/, /\bREFRIGERATE\b/, /\bDO NOT FREEZE\b/, /\bTEMPERATURE CONTROLLED\b/],
};

const normalise = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]+/g, " ").replace(/\s+/g, " ").trim();

/** A flag is set only when its words are printed on the cargo. Symbols without words are not detected. */
export function parseFlags(text: string) {
  const t = normalise(text);
  const flags = Object.fromEntries(HANDLING_FLAGS.map(f => [f, KEYWORDS[f].some(r => r.test(t))])) as Record<HandlingFlag, boolean>;
  return flags;
}

const toNumber = (s: string) => /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? parseFloat(s.replace(/,/g, "")) : /^\d+,\d{1,2}$/.test(s) ? parseFloat(s.replace(",", ".")) : parseFloat(s);

/** Returns gross weight in pounds, or null when none is clearly printed (net-only or ambiguous weights are not guessed). */
export function parseWeight(text: string): { weightLb: number; found: string } | null {
  const found: { lb: number; raw: string; priority: number }[] = [];
  const re = /(\d[\d.,]*)\s*(lbs?|pounds?|kgs?|kilos?|kilograms?)\b/gi;
  for (const m of text.matchAll(re)) {
    const n = toNumber(m[1]!);
    if (!Number.isFinite(n)) continue;
    const lb = /^k/i.test(m[2]!) ? n * 2.20462 : n;
    if (!(lb >= 0.5 && lb <= 100_000)) continue;
    const before = text.slice(Math.max(0, m.index! - 25), m.index).toUpperCase();
    const priority = /GROSS|G\.?\s?W\b/.test(before) ? 3 : /NET|TARE/.test(before) ? 0 : /WEIGHT|WT/.test(before) ? 2 : 1;
    found.push({ lb: Math.round(lb * 10) / 10, raw: m[0], priority });
  }
  const usable = found.filter(f => f.priority > 0);
  if (!usable.length) return null;
  const top = Math.max(...usable.map(f => f.priority));
  const best = usable.filter(f => f.priority === top);
  if (top === 1 && best.length > 1) return null; // several unlabelled weights: do not guess
  const pick = best.reduce((a, b) => b.lb > a.lb ? b : a);
  return { weightLb: pick.lb, found: pick.raw };
}

// ---- Measuring from a photo, using one object of known length in the same plane ----
export interface Pt { x: number; y: number }
export const pixelDistance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export function inchesPerPixel(refPixels: number, refInches: number) {
  if (!(refPixels >= 20)) throw new Error("Mark the two ends of the reference further apart.");
  if (!(refInches > 0 && refInches <= 400)) throw new Error("Enter the real length of the reference in inches.");
  return refInches / refPixels;
}
export const measureInches = (a: Pt, b: Pt, scale: number) => Math.round(pixelDistance(a, b) * scale * 10) / 10;
export const REFERENCES = [{ label: "Standard pallet, long side (48 in)", inches: 48 }, { label: "Standard pallet, short side (40 in)", inches: 40 }, { label: "Tape measure or ruler (type the length)", inches: 0 }] as const;
