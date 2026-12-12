import { createServerFn } from "@tanstack/react-start";
import { customers } from "@/mocks/data";
import { enforceAiLimit, validImage } from "./ai-guard";

export interface LabelScanResult {
  extracted: { name: string | null; accountNumber: string | null; phone: string | null; email: string | null; address: string | null; trackingNumber: string | null };
  match: { code: string; name: string; phone: string; email: string; city: string; confidence: "High" | "Medium" | "Low" } | null;
  flags: { level: "missing" | "conflict"; message: string }[];
}

const schema = {
  type: "object", additionalProperties: false,
  required: ["name", "accountNumber", "phone", "email", "address", "trackingNumber"],
  properties: Object.fromEntries(["name", "accountNumber", "phone", "email", "address", "trackingNumber"].map(k => [k, { type: ["string", "null"] }])),
};
const digits = (s: string | null) => (s ?? "").replace(/\D/g, "");

export const scanPackageLabel = createServerFn({ method: "POST" })
  .inputValidator((input: { image: string }) => {
    if (!validImage(input.image)) throw new Error("Upload a PNG, JPG or WebP photo under 6 MB.");
    return input;
  })
  .handler(async ({ data }): Promise<LabelScanResult> => {
    await enforceAiLimit();
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    let raw = "";
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        input: [{ role: "user", content: [
          { type: "input_text", text: "Read this shipping package label. Extract the RECIPIENT (ship-to) details only. accountNumber is a customer account code such as BX12345 or CUS-1001 if printed. Use null for anything not visible. Do not guess." },
          { type: "input_image", image_url: data.image, detail: "high" },
        ] }],
        text: { format: { type: "json_schema", name: "label", strict: true, schema } },
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type: string; text?: string }[] }[] };
      raw = r.output_text ?? (r.output ?? []).flatMap(o => o.content ?? []).filter(c => c.type === "output_text").map(c => c.text ?? "").join("");
    } catch (e) {
      console.error("label scan failed", e);
      if (e instanceof GatewayError && e.httpStatus === 429) throw new Error("Too many scans right now. Wait a moment and try again.");
      if (e instanceof GatewayError && e.httpStatus === 402) throw new Error("AI credits are used up. Add credits to keep scanning.");
      throw new Error("The label could not be read. Try a clearer photo.");
    }
    let ex: LabelScanResult["extracted"];
    try { ex = JSON.parse(raw); } catch { throw new Error("The label could not be read. Try a clearer photo."); }

    const flags: LabelScanResult["flags"] = [];
    (["name", "accountNumber", "phone", "address"] as const).forEach(k => { if (!ex[k]) flags.push({ level: "missing", message: `No ${{ name: "recipient name", accountNumber: "account number", phone: "phone number", address: "address" }[k]} on the label.` }); });

    const byAccount = ex.accountNumber ? customers.find(c => c.code.toLowerCase() === ex.accountNumber!.trim().toLowerCase()) : undefined;
    const lname = (ex.name ?? "").toLowerCase().trim();
    const byName = lname ? customers.find(c => c.name.toLowerCase() === lname) ?? customers.find(c => lname.split(/\s+/).filter(Boolean).every(p => c.name.toLowerCase().includes(p))) : undefined;
    const byPhone = digits(ex.phone).length >= 7 ? customers.find(c => digits(c.phone).endsWith(digits(ex.phone).slice(-7))) : undefined;

    if (ex.accountNumber && !byAccount) flags.push({ level: "conflict", message: `Account ${ex.accountNumber} does not exist.` });
    if (byAccount && byName && byAccount.id !== byName.id) flags.push({ level: "conflict", message: `Account ${byAccount.code} belongs to ${byAccount.name}, but the label says ${ex.name}.` });
    if (byAccount && lname && !byName) flags.push({ level: "conflict", message: `Name on label (${ex.name}) does not match account holder ${byAccount.name}.` });
    const best = byAccount ?? byName ?? byPhone;
    if (best && ex.phone && digits(ex.phone).length >= 7 && !digits(best.phone).endsWith(digits(ex.phone).slice(-7))) flags.push({ level: "conflict", message: `Phone on label differs from ${best.name}'s phone on file (${best.phone}).` });
    if (best && ex.email && ex.email.toLowerCase() !== best.email.toLowerCase()) flags.push({ level: "conflict", message: `Email on label differs from the one on file (${best.email}).` });
    if (best?.status === "Inactive") flags.push({ level: "conflict", message: `${best.name}'s account is inactive.` });
    if (!best) flags.push({ level: "missing", message: "No matching customer found. Assign manually." });

    const agree = [byAccount, byName, byPhone].filter(c => c && c.id === best?.id).length;
    const confidence = agree >= 2 && !flags.some(f => f.level === "conflict") ? "High" : agree >= 2 || byAccount ? "Medium" : "Low";
    return { extracted: ex, match: best ? { code: best.code, name: best.name, phone: best.phone, email: best.email, city: best.city, confidence } : null, flags };
  });
