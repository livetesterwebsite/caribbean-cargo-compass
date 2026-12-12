import { createServerFn } from "@tanstack/react-start";
import { enforceAiLimit, validImage } from "./ai-guard";

export const HANDLING_FLAGS = ["fragile", "doNotStack", "keepUpright", "keepDry", "hazardous", "temperatureControlled"] as const;
export type HandlingFlag = (typeof HANDLING_FLAGS)[number];
export interface PalletScanResult { lengthIn: number | null; widthIn: number | null; heightIn: number | null; weightLb: number | null; flags: Record<HandlingFlag, boolean>; sizeReference: string | null; notes: string | null }

const num = { type: ["number", "null"] };
const schema = {
  type: "object", additionalProperties: false,
  required: ["lengthIn", "widthIn", "heightIn", "weightLb", "flags", "sizeReference", "notes"],
  properties: {
    lengthIn: num, widthIn: num, heightIn: num, weightLb: num,
    flags: { type: "object", additionalProperties: false, required: [...HANDLING_FLAGS], properties: Object.fromEntries(HANDLING_FLAGS.map(f => [f, { type: "boolean" }])) },
    sizeReference: { type: ["string", "null"] }, notes: { type: ["string", "null"] },
  },
};

export const scanPallet = createServerFn({ method: "POST" })
  .inputValidator((input: { image: string }) => {
    if (!validImage(input.image)) throw new Error("Upload a PNG, JPG or WebP photo under 6 MB.");
    return input;
  })
  .handler(async ({ data }): Promise<PalletScanResult> => {
    await enforceAiLimit();
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    let raw = "";
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        input: [{ role: "user", content: [
          { type: "input_text", text: "This is a photo of a freight pallet or package. Estimate length, width and height in inches ONLY if a size reference is visible (a standard 48x40 inch pallet, a tape measure, a printed dimension). Otherwise use null. Give weightLb ONLY if a weight is printed on a label or scale display, otherwise null. Never guess a weight. Set a handling flag true only if a label, sticker or printed text on the cargo says so. Put what you used to size it in sizeReference. Use notes for anything unclear." },
          { type: "input_image", image_url: data.image, detail: "high" },
        ] }],
        text: { format: { type: "json_schema", name: "pallet", strict: true, schema } },
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type: string; text?: string }[] }[] };
      raw = r.output_text ?? (r.output ?? []).flatMap(o => o.content ?? []).filter(c => c.type === "output_text").map(c => c.text ?? "").join("");
    } catch (e) {
      console.error("pallet scan failed", e);
      if (e instanceof GatewayError && e.httpStatus === 429) throw new Error("Too many scans right now. Wait a moment and try again.");
      if (e instanceof GatewayError && e.httpStatus === 402) throw new Error("AI credits are used up. Add credits to keep scanning.");
      throw new Error("The photo could not be read. Try a clearer photo.");
    }
    try { return JSON.parse(raw) as PalletScanResult; } catch { throw new Error("The photo could not be read. Try a clearer photo."); }
  });
