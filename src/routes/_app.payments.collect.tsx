import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Wallet } from "lucide-react";
import { getOrders, updateOrder } from "@/api/orders";
import { createPayment } from "@/api/payments";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/payments/collect")({ head: () => pageHead("Collect Payment", "Collect a payment against a bill of lading."), component: Page });

const TYPES = ["Cash", "Card", "Bank Transfer", "Cheque", "Mobile Money"];
const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Page() {
  const cache = useQueryClient();
  const { data: orders = [] } = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const [bol, setBol] = useState("");
  const [type, setType] = useState("Cash");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [receipt, setReceipt] = useState<string | null>(null);
  const o = orders.find(x => x.bol.toLowerCase() === bol.trim().toLowerCase());
  const total = o ? o.freight + o.pickup + o.handling + o.insurance - o.discount : 0;
  const balance = o ? Math.max(0, total - o.paid) : 0;
  const amt = Number(amount) || 0;
  const invalid = !o || amt <= 0 || amt > balance || o.status === "Cancelled";
  const save = useMutation({
    mutationFn: async () => { const p = await createPayment({ date, hour: new Date().getHours(), amount: amt, bol: o!.bol, type, user: "You", deliveryId: null, port: o!.port }); await updateOrder(o!.id, { paid: o!.paid + amt }); return p; },
    onSuccess: async p => { await Promise.all([cache.invalidateQueries({ queryKey: ["orders"] }), cache.invalidateQueries({ queryKey: ["payments/"] })]); setReceipt(p.id); setAmount(""); toast.success(`Payment ${p.id} saved`); },
  });
  const row = (k: string, v: React.ReactNode) => <div><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-1 font-medium break-words">{v}</dd></div>;
  return <>
    <PageHeader title="Collect Payment" crumbs={[{ label: "Payments" }, { label: "Collect Payment" }]} actions={<Button asChild variant="outline"><Link to="/payments">Payment history</Link></Button>} />
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card-soft p-5">
        <h2 className="mb-4 text-lg font-semibold">BOL Information</h2>
        <Label htmlFor="bol">BOL number</Label>
        <Input id="bol" list="bols" value={bol} onChange={e => { setBol(e.target.value); setReceipt(null); }} placeholder="e.g. BOL-26001" className="mt-2" />
        <datalist id="bols">{orders.filter(x => x.status !== "Cancelled").slice(0, 50).map(x => <option key={x.id} value={x.bol} />)}</datalist>
        {o ? <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">{row("Balance", <span className={balance ? "text-brand-danger" : "text-brand-success"}>{money(balance)}</span>)}{row("Total freight", money(total))}{row("Paid", money(o.paid))}{row("Status", <StatusBadge status={o.status} />)}{row("Shipper", o.shipper)}{row("Consignee", o.consignee)}{row("Port", o.port)}{row("Delivery type", o.deliveryType)}</dl> : <p className="mt-5 text-sm text-muted-foreground">{bol ? "No matching BOL found." : "Enter a BOL number to load its balance."}</p>}
      </section>
      <form className="card-soft space-y-4 p-5" onSubmit={e => { e.preventDefault(); if (!invalid) save.mutate(); }}>
        <h2 className="text-lg font-semibold">Payment</h2>
        <div className="space-y-2"><Label htmlFor="pd">Pay date</Label><Input id="pd" type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
        <div className="space-y-2"><Label>Payment type</Label><Select value={type} onValueChange={setType}><SelectTrigger aria-label="Payment type"><SelectValue /></SelectTrigger><SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="amt">Current payment</Label><Input id="amt" type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />{o && amt > balance && <p role="alert" className="text-sm text-destructive">Payment is more than the balance.</p>}{o?.status === "Cancelled" && <p role="alert" className="text-sm text-destructive">This BOL is cancelled.</p>}</div>
        <p className="text-sm">Remaining balance: <strong>{money(Math.max(0, balance - amt))}</strong></p>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={invalid || save.isPending}><Wallet />{save.isPending ? "Saving…" : "Update"}</Button>{o && <Button asChild variant="outline"><Link to="/orders/$id" params={{ id: o.id }}>Return to BOL</Link></Button>}<Button type="button" variant="ghost" onClick={() => { setBol(""); setAmount(""); setReceipt(null); }}>New Payment</Button></div>
        {receipt && <p className="border-l-2 border-brand-success pl-3 text-sm">Receipt <strong>{receipt}</strong> recorded for {o?.bol}.</p>}
      </form>
    </div>
  </>;
}
