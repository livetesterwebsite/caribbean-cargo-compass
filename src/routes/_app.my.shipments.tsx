import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Package } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { ContractAccept } from "@/components/app/ContractAccept";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { getMyOrders, toInvoice } from "@/api/invoices";
import { getPayments } from "@/api/payments";
import { money } from "@/components/app/InvoiceDetail";
import type { Order } from "@/api/orders";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/my/shipments")({ head: () => pageHead("My Shipments", "Your shipments, status and charges."), component: Page });
const STEPS = ["Pending", "Picked Up", "In Warehouse", "In Container", "Shipped", "Arrived", "Delivered"];
const CHIPS = ["All", "Active", "Delivered"] as const;

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["orders", "mine"], queryFn: getMyOrders });
  const { data: pays = [] } = useQuery({ queryKey: ["payments/"], queryFn: getPayments });
  const [chip, setChip] = useState<(typeof CHIPS)[number]>("All");
  const [open, setOpen] = useState<Order | null>(null);
  const list = (data ?? []).filter((o) => chip === "All" || (chip === "Delivered" ? o.status === "Delivered" : !["Delivered", "Cancelled"].includes(o.status)));
  return <>
    <PageHeader title="My Shipments" crumbs={[{ label: "My account" }, { label: "My Shipments" }]} />
    <div className="mb-4 flex gap-2" role="group" aria-label="Filter shipments">{CHIPS.map((c) => <button key={c} onClick={() => setChip(c)} aria-pressed={chip === c} className={`rounded-full border px-3 py-1 text-sm ${chip === c ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>{c}</button>)}</div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {isLoading ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />) : list.length === 0 ? <p className="text-muted-foreground">No shipments here yet.</p> : list.map((o) => {
        const inv = toInvoice(o);
        return <button key={o.id} onClick={() => setOpen(o)} className="card-soft p-4 text-left transition hover:ring-2 hover:ring-primary/40">
          <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 font-semibold"><Package className="h-4 w-4 text-brand-info" />{o.bol}</span><StatusBadge status={o.status} /></div>
          <p className="mt-2 text-sm text-muted-foreground">To {o.consignee} · {o.port}</p>
          <p className="mt-1 text-sm">Balance: <strong className={inv.balance ? "text-brand-danger" : "text-brand-success"}>{money(inv.balance)}</strong></p>
        </button>;
      })}
    </div>
    <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">{open && (() => {
        const at = STEPS.indexOf(open.status); const inv = toInvoice(open); const mine = pays.filter((p) => p.bol === open.bol);
        return <>
          <SheetHeader><SheetTitle className="flex items-center gap-2">{open.bol}<StatusBadge status={open.status} /></SheetTitle><SheetDescription>Florida → {open.port} · {open.deliveryType}</SheetDescription></SheetHeader>
          {open.pickupDetails && <section className="mt-5 border-b pb-4"><h3 className="font-semibold">Pickup request</h3><p className="mt-2 text-sm">{open.pickupDetails.date} · {open.pickupDetails.startTime}–{open.pickupDetails.endTime}</p><p className="mt-1 break-words text-sm text-muted-foreground">{open.pickupDetails.address} {open.pickupDetails.address2}, {open.city}, {open.state} {open.pickupDetails.zip}</p><p className="mt-1 break-words text-sm">Recipient: {open.pickupDetails.recipientAddress}, {open.pickupDetails.recipientCity}</p>{open.pickupDetails.instructions && <p className="mt-2 break-words text-sm">{open.pickupDetails.instructions}</p>}<p className="mt-2 text-xs text-muted-foreground">Scheduling and charges awaiting confirmation.</p>{open.pickupDetails.photos.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2">{open.pickupDetails.photos.map((photo, index) => <img key={index} src={photo.dataUrl} alt={`Cargo photo ${index + 1}`} className="aspect-square w-full rounded-md border object-cover" />)}</div>}</section>}
          <h3 className="mt-5 font-semibold">Timeline</h3>
          {open.status === "Cancelled" ? <p className="text-brand-danger">Cancelled</p> : <ol className="mt-2 space-y-2">{STEPS.map((s, i) => <li key={s} className="flex items-center gap-2 text-sm"><span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${i <= at ? "border-primary bg-primary text-primary-foreground" : ""}`}>{i <= at ? <Check className="h-3 w-3" /> : i + 1}</span><span className={i <= at ? "font-medium" : "text-muted-foreground"}>{s}</span></li>)}</ol>}
          <h3 className="mt-5 font-semibold">Items</h3>
          <ul className="mt-1 text-sm">{open.items.map((it, i) => <li key={i} className="flex justify-between border-b py-1"><span>{it.qty} × {it.commodity}</span><span>{it.weight} lb</span></li>)}</ul>
          <h3 className="mt-5 font-semibold">Charges</h3>
          <ul className="mt-1 text-sm">{inv.lines.map((l, i) => <li key={i} className="flex justify-between py-0.5"><span>{l.label}</span><span>{money(l.amount)}</span></li>)}<li className="flex justify-between border-t pt-1 font-semibold"><span>Total</span><span>{money(inv.total)}</span></li><li className="flex justify-between font-semibold"><span>Balance</span><span>{money(inv.balance)}</span></li></ul>
          <h3 className="mt-5 font-semibold">Payments</h3>
          {mine.length ? <ul className="mt-1 text-sm">{mine.map((p) => <li key={p.id} className="flex justify-between py-0.5"><span>{p.date} · {p.type}</span><span>{money(p.amount)}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No payments yet.</p>}
          <h3 className="mt-5 font-semibold">Contract of carriage</h3>
          <ContractAccept order={open} />
          <h3 className="mt-5 font-semibold">Documents</h3>
          <p className="text-sm text-muted-foreground">BOL, receipt and arrival notice are in Documents.</p>
        </>;
      })()}</SheetContent>
    </Sheet>
  </>;
}
