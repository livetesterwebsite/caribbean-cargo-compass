import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getPallets, savePallet } from "@/api/pallets";
import { getReceipts } from "@/api/operations";
import { HANDLING_FLAGS, scanPallet, type HandlingFlag } from "@/lib/pallet-scan.functions";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/pallet-scan")({ head: () => pageHead("Pallet Scan", "Read pallet size, weight and handling flags from a photo, then confirm."), component: PalletScanPage });
const FLAG_LABEL: Record<HandlingFlag, string> = { fragile: "Fragile", doNotStack: "Do not stack", keepUpright: "Keep upright", keepDry: "Keep dry", hazardous: "Hazardous", temperatureControlled: "Temperature controlled" };
const blank = { lengthIn: "", widthIn: "", heightIn: "", weightLb: "", receiptId: "", notes: "" };

function PalletScanPage() {
  const cache = useQueryClient();
  const scan = useServerFn(scanPallet);
  const [image, setImage] = useState("");
  const [f, setF] = useState(blank);
  const [flags, setFlags] = useState<HandlingFlag[]>([]);
  const [source, setSource] = useState<"Scan" | "Manual">("Manual");
  const [reference, setReference] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const pallets = useQuery({ queryKey: ["pallets"], queryFn: getPallets });
  const receipts = useQuery({ queryKey: ["receipts"], queryFn: getReceipts });
  const read = useMutation({
    mutationFn: (img: string) => scan({ data: { image: img } }),
    onSuccess: r => { setF({ ...f, lengthIn: r.lengthIn?.toString() ?? "", widthIn: r.widthIn?.toString() ?? "", heightIn: r.heightIn?.toString() ?? "", weightLb: r.weightLb?.toString() ?? "", notes: r.notes ?? "" }); setFlags(HANDLING_FLAGS.filter(k => r.flags[k])); setReference(r.sizeReference); setSource("Scan"); setConfirmed(false); },
  });
  const save = useMutation({
    mutationFn: async () => savePallet({ lengthIn: Number(f.lengthIn), widthIn: Number(f.widthIn), heightIn: Number(f.heightIn), weightLb: Number(f.weightLb), flags, source, receiptId: f.receiptId, notes: f.notes }),
    onSuccess: async p => { setF(blank); setFlags([]); setImage(""); setReference(null); setConfirmed(false); setSource("Manual"); await cache.invalidateQueries({ queryKey: ["pallets"] }); toast.success(`${p.id} saved`); },
  });
  const onFile = (file?: File) => { if (!file) return; const r = new FileReader(); r.onload = () => { setImage(String(r.result)); read.reset(); }; r.readAsDataURL(file); };
  const field = (key: "lengthIn" | "widthIn" | "heightIn" | "weightLb", label: string) => <Field label={label}><Input type="number" min={0} step="0.1" value={f[key]} onChange={e => { setF({ ...f, [key]: e.target.value }); setConfirmed(false); }} /></Field>;

  return <>
    <PageHeader title="Pallet Scan" crumbs={[{ label: "Warehouse" }, { label: "Pallet Scan" }]} />
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center text-sm text-muted-foreground">
          {image ? <img src={image} alt="Pallet" className="max-h-64 rounded object-contain" /> : "Take or upload a photo. Include a tape measure or a standard pallet for size."}
          <input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" className="sr-only" onChange={e => onFile(e.target.files?.[0])} />
        </label>
        <Button className="w-full" disabled={!image || read.isPending} onClick={() => read.mutate(image)}>{read.isPending ? "Reading photo…" : "Read details from photo"}</Button>
        {read.error && <p role="alert" className="text-sm text-destructive">{read.error.message}</p>}
        <p className="text-sm text-muted-foreground">Sizes from a photo are estimates. Weight is filled in only if it is printed on a label or scale. You can also type the values yourself.</p>
      </section>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
        {field("lengthIn", "Length (in)")}{field("widthIn", "Width (in)")}{field("heightIn", "Height (in)")}{field("weightLb", "Weight (lb)")}
        {reference && <p className="text-sm sm:col-span-2">Size estimated from: {reference}</p>}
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
      { accessorKey: "receiptId", header: "Receipt" }, { accessorKey: "source", header: "Source" }, { accessorKey: "created", header: "Saved" },
    ]} />
  </>;
}
