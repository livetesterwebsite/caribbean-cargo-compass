import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getPallets, savePallet } from "@/api/pallets";
import { getReceipts } from "@/api/operations";
import { HANDLING_FLAGS, parseFlags, parseWeight, type HandlingFlag } from "@/lib/pallet-scan";
import { readText } from "@/lib/ocr";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { PhotoMeasure } from "@/components/app/PhotoMeasure";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/pallet-scan")({ head: () => pageHead("Pallet Scan", "Read the weight and handling words from a photo, measure sizes from a reference, then confirm."), component: PalletScanPage });
const FLAG_LABEL: Record<HandlingFlag, string> = { fragile: "Fragile", doNotStack: "Do not stack", keepUpright: "Keep upright", keepDry: "Keep dry", hazardous: "Hazardous", temperatureControlled: "Temperature controlled" };
const blank = { lengthIn: "", widthIn: "", heightIn: "", weightLb: "", receiptId: "", notes: "" };

function PalletScanPage() {
  const cache = useQueryClient();
  const [image, setImage] = useState("");
  const [f, setF] = useState(blank);
  const [flags, setFlags] = useState<HandlingFlag[]>([]);
  const [source, setSource] = useState<"Scan" | "Manual">("Manual");
  const [text, setText] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const pallets = useQuery({ queryKey: ["pallets"], queryFn: getPallets });
  const receipts = useQuery({ queryKey: ["receipts"], queryFn: getReceipts });
  const read = useMutation({
    mutationFn: () => readText(image, setProgress),
    onSuccess: t => {
      const w = parseWeight(t);
      const found = parseFlags(t);
      setText(t); setSource("Scan"); setConfirmed(false);
      setFlags(HANDLING_FLAGS.filter(k => found[k]));
      if (w) setF(prev => ({ ...prev, weightLb: String(w.weightLb) }));
      setMessage(w ? `Weight found: "${w.found}". Check it against the label.` : "No clear gross weight found. Type it in.");
    },
  });
  const save = useMutation({
    mutationFn: async () => savePallet({ lengthIn: Number(f.lengthIn), widthIn: Number(f.widthIn), heightIn: Number(f.heightIn), weightLb: Number(f.weightLb), flags, source, receiptId: f.receiptId, notes: f.notes }),
    onSuccess: async p => { setF(blank); setFlags([]); setImage(""); setText(null); setMessage(""); setConfirmed(false); setSource("Manual"); await cache.invalidateQueries({ queryKey: ["pallets"] }); toast.success(`${p.id} saved`); },
  });
  const onFile = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10_000_000) return void toast.error("Use a PNG, JPG or WebP photo under 10 MB.");
    const r = new FileReader(); r.onload = () => { setImage(String(r.result)); read.reset(); setText(null); }; r.readAsDataURL(file);
  };
  const field = (key: "lengthIn" | "widthIn" | "heightIn" | "weightLb", label: string) => <Field label={label}><Input type="number" min={0} step="0.1" value={f[key]} onChange={e => { setF({ ...f, [key]: e.target.value }); setConfirmed(false); }} /></Field>;

  return <>
    <PageHeader title="Pallet Scan" crumbs={[{ label: "Warehouse" }, { label: "Pallet Scan" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">Free and on-device: photos never leave this computer or phone. Text on labels is read for the weight and handling words. Sizes are measured against an object of known length. Symbols without words are not detected, so tick those by hand.</p>
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center text-sm text-muted-foreground">
          {image ? "Photo ready. Choose again to replace it." : "Take or upload a photo that shows the label and the whole pallet."}
          <input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" className="sr-only" onChange={e => onFile(e.target.files?.[0])} />
        </label>
        {image && <PhotoMeasure src={image} onMeasured={(key, inches) => { setF(prev => ({ ...prev, [key]: String(inches) })); setSource("Scan"); setConfirmed(false); }} />}
        <Button type="button" className="w-full" disabled={!image || read.isPending} onClick={() => read.mutate()}>{read.isPending ? `Reading label text… ${Math.round(progress * 100)}%` : "Read label text for weight and handling"}</Button>
        <p className="text-xs text-muted-foreground">The first read downloads the language data (a few MB). It needs internet that one time.</p>
        {read.error && <p role="alert" className="text-sm text-destructive">{(read.error as Error).message}</p>}
        {message && <p role="status" className="text-sm">{message}</p>}
        {text !== null && <details className="text-sm"><summary className="cursor-pointer">Text the reader found</summary><pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded border bg-muted/40 p-2">{text.trim() || "(nothing readable)"}</pre></details>}
      </section>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
        {field("lengthIn", "Length (in)")}{field("widthIn", "Width (in)")}{field("heightIn", "Height (in)")}{field("weightLb", "Weight (lb)")}
        <fieldset className="grid gap-1 sm:col-span-2"><legend className="mb-1 text-sm font-medium">Handling</legend>
          {HANDLING_FLAGS.map(k => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={flags.includes(k)} onChange={e => { setFlags(e.target.checked ? [...flags, k] : flags.filter(x => x !== k)); setConfirmed(false); }} />{FLAG_LABEL[k]}</label>)}
        </fieldset>
        <Field label="Warehouse receipt (optional)"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={f.receiptId} onChange={e => setF({ ...f, receiptId: e.target.value })}><option value="">None</option>{receipts.data?.filter(r => r.status !== "Transferred").map(r => <option key={r.id} value={r.id}>{r.id}</option>)}</select></Field>
        <Field label="Notes"><Input value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />I have checked these values</label>
        {save.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{save.error.message}</p>}
        <div className="sm:col-span-2"><Button type="submit" disabled={!confirmed || save.isPending}>Save pallet</Button></div>
      </form>
    </div>
    <h2 className="mb-3 mt-8 text-lg font-medium">Saved pallets</h2>
    <DataTable id="pallets" data={pallets.data ?? []} loading={pallets.isLoading} columns={[
      { accessorKey: "id", header: "Pallet" }, { id: "size", header: "L × W × H (in)", accessorFn: p => `${p.lengthIn} × ${p.widthIn} × ${p.heightIn}` },
      { id: "wt", header: "Weight (lb)", accessorFn: p => p.weightLb }, { id: "flags", header: "Handling", accessorFn: p => p.flags.map(k => FLAG_LABEL[k]).join(", ") || "None" },
      { accessorKey: "receiptId", header: "Receipt" }, { id: "src", header: "Source", accessorFn: p => p.source === "Scan" ? "Photo-assisted" : "Typed" }, { accessorKey: "created", header: "Saved" },
    ]} />
  </>;
}
