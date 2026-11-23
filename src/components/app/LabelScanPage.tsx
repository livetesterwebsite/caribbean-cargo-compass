import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, CircleHelp, ScanLine, UserCheck, Upload } from "lucide-react";
import { scanPackageLabel, type LabelScanResult } from "@/lib/label-scan.functions";
import { PageHeader } from "./PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const LABELS: Record<keyof LabelScanResult["extracted"], string> = { name: "Recipient", accountNumber: "Account number", phone: "Phone", email: "Email", address: "Address", trackingNumber: "Tracking number" };

export function LabelScanPage() {
  const scan = useServerFn(scanPackageLabel);
  const [image, setImage] = useState("");
  const run = useMutation({ mutationFn: (img: string) => scan({ data: { image: img } }) });
  const onFile = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { const v = String(r.result); setImage(v); run.reset(); };
    r.readAsDataURL(f);
  };
  const res = run.data;
  return <>
    <PageHeader title="Label Scan" crumbs={[{ label: "Warehouse" }, { label: "Label Scan" }]} />
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card-soft space-y-4 p-5">
        <label className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center text-sm text-muted-foreground">
          {image ? <img src={image} alt="Package label" className="max-h-72 rounded object-contain" /> : <><Upload className="h-8 w-8" />Take or upload a photo of the package label</>}
          <input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" className="sr-only" onChange={e => onFile(e.target.files?.[0])} />
        </label>
        <Button className="w-full" disabled={!image || run.isPending} onClick={() => run.mutate(image)}><ScanLine />{run.isPending ? "Reading label…" : "Identify recipient"}</Button>
        {run.error && <p role="alert" className="text-sm text-destructive">{run.error.message}</p>}
      </section>
      <section className="card-soft space-y-5 p-5" aria-live="polite">
        {run.isPending ? <><Skeleton className="h-20 w-full" /><Skeleton className="h-32 w-full" /></> : !res ? <p className="py-10 text-center text-sm text-muted-foreground">Results appear here. Always check the suggestion before receiving the package.</p> : <>
          <div className="rounded-lg border-l-4 border-primary bg-muted/40 p-4">
            {res.match ? <><div className="flex items-center justify-between gap-2"><p className="flex items-center gap-2 font-semibold"><UserCheck className="h-5 w-5 text-primary" />{res.match.name}</p><Badge variant={res.match.confidence === "High" ? "default" : "secondary"}>{res.match.confidence} confidence</Badge></div><p className="mt-1 text-sm text-muted-foreground">{res.match.code} · {res.match.phone} · {res.match.city}</p></> : <p className="flex items-center gap-2 font-semibold"><CircleHelp className="h-5 w-5" />No likely recipient</p>}
          </div>
          {res.flags.length > 0 && <ul className="space-y-2">{res.flags.map((f, i) => <li key={i} className={`flex gap-2 rounded-md border p-2 text-sm ${f.level === "conflict" ? "border-destructive/40 text-destructive" : "border-brand-warning/50"}`}><AlertTriangle className="h-4 w-4 shrink-0" /><span><strong className="capitalize">{f.level}:</strong> {f.message}</span></li>)}</ul>}
          <dl className="grid grid-cols-2 gap-3 border-t pt-4 text-sm">{(Object.keys(LABELS) as (keyof typeof LABELS)[]).map(k => <div key={k}><dt className="text-xs text-muted-foreground">{LABELS[k]}</dt><dd className="break-words">{res.extracted[k] ?? <span className="text-muted-foreground">Not on label</span>}</dd></div>)}</dl>
        </>}
      </section>
    </div>
  </>;
}
