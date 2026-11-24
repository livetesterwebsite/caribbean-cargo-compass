import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import { getOrder } from "@/api/orders";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/track")({ head: () => pageHead("Track Shipment", "Track a shipment by BOL or tracking number."), component: Page });

const STEPS = ["Pending", "Picked Up", "In Warehouse", "In Container", "Shipped", "Arrived", "Pending Delivery", "Delivered"];
const LABELS = ["Pickup requested", "Picked up", "Received in warehouse", "Loaded in container", "Departed", "Arrived", "Out for delivery", "Delivered"];

function Page() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data: o, isFetching } = useQuery({ queryKey: ["track", term], queryFn: () => getOrder(term), enabled: !!term });
  const at = o ? STEPS.indexOf(o.status) : -1;
  return <>
    <PageHeader title="Track Shipment" crumbs={[{ label: "Track" }]} />
    <form className="flex max-w-xl gap-2" onSubmit={e => { e.preventDefault(); setTerm(q.trim()); }}>
      <Input aria-label="BOL or tracking number" value={q} onChange={e => setQ(e.target.value)} placeholder="BOL number, e.g. BOL-26001" />
      <Button type="submit" disabled={!q.trim()}><Search />Track</Button>
    </form>
    <div className="mt-6 max-w-xl">
      {isFetching ? <Skeleton className="h-64 w-full" /> : !term ? null : !o ? <p role="alert" className="text-muted-foreground">No shipment found for “{term}”.</p> : <section className="card-soft p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">{o.bol}</h2><StatusBadge status={o.status} /></div>
        <p className="mt-1 text-sm text-muted-foreground">Florida → {o.port} · {o.deliveryType}</p>
        <div className="my-4 flex items-center gap-2 text-xs"><span>Florida</span><div className="relative h-1.5 flex-1 rounded bg-muted"><div className="absolute inset-y-0 left-0 rounded bg-primary" style={{ width: `${Math.max(0, at) / (STEPS.length - 1) * 100}%` }} /></div><span>{o.port}</span></div>
        <p className="text-sm">Ship date: <strong>{o.shipDate ?? "Not assigned yet"}</strong></p>
        {o.status === "Cancelled" ? <p className="mt-4 text-brand-danger">This shipment was cancelled.</p> : <ol className="mt-5 space-y-3">{LABELS.map((l, i) => <li key={l} className="flex items-center gap-3"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${i <= at ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{i <= at ? <Check className="h-3 w-3" /> : i + 1}</span><span className={i <= at ? "font-medium" : "text-muted-foreground"}>{l}</span></li>)}</ol>}
        <Button variant="outline" className="mt-5" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/track?bol=${o.bol}`); toast.success("Tracking link copied"); }}><Share2 />Share link</Button>
      </section>}
    </div>
  </>;
}
