import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAccounts, getPackages } from "@/api/courier";
import { billPackages, collectPackages, getCourierInvoices, getCourierRates, markReady, payCourierInvoice, updateCourierRate, type CourierRate } from "@/api/courier-billing";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/courier/billing")({ head: () => pageHead("Courier Billing", "Rates by country, invoices, payment and pickup at destination."), component: BillingPage });
const money = (n: number) => `$${n.toFixed(2)}`;
const rateFields = [["perLb", "$ per lb"], ["minCharge", "Minimum"], ["handling", "Handling"], ["insurancePct", "Insurance %"]] as const;

function BillingPage() {
  const cache = useQueryClient();
  const accounts = useQuery({ queryKey: ["courier-accounts"], queryFn: getAccounts });
  const packages = useQuery({ queryKey: ["courier-packages"], queryFn: getPackages });
  const invoices = useQuery({ queryKey: ["courier-invoices"], queryFn: getCourierInvoices });
  const rates = useQuery({ queryKey: ["courier-rates"], queryFn: getCourierRates });
  const [account, setAccount] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState("");
  const [amount, setAmount] = useState(0);
  const [collector, setCollector] = useState("");
  const refresh = () => cache.invalidateQueries();
  const bill = useMutation({ mutationFn: async () => billPackages(account, picked), onSuccess: async i => { setPicked([]); await refresh(); toast.success(`${i.id}: ${money(i.total)}`); } });
  const act = useMutation({ mutationFn: async (fn: () => Promise<unknown>) => fn(), onSuccess: async () => { await refresh(); toast.success("Saved"); }, onError: (e: Error) => toast.error(e.message) });
  const rate = useMutation({ mutationFn: async (v: { country: string; key: keyof CourierRate; value: number }) => updateCourierRate(v.country, { [v.key]: v.value }), onSuccess: refresh, onError: (e: Error) => { toast.error(e.message); refresh(); } });
  const unbilled = (packages.data ?? []).filter(p => p.account === account && p.status === "Received");
  const inv = invoices.data?.find(i => i.id === open);
  return <>
    <PageHeader title="Courier Billing" crumbs={[{ label: "Courier" }, { label: "Billing" }]} />
    <section className="mb-8 max-w-3xl space-y-3">
      <h2 className="text-lg font-medium">Bill received packages</h2>
      <Field label="Customer"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={account} onChange={e => { setAccount(e.target.value); setPicked([]); }}><option value="">Choose…</option>{accounts.data?.map(a => <option key={a.number} value={a.number}>{a.number} {a.name} ({a.country})</option>)}</select></Field>
      {account && !unbilled.length && <p className="text-sm text-muted-foreground">No received packages waiting to be billed.</p>}
      {unbilled.map(p => <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={picked.includes(p.id)} onChange={e => setPicked(e.target.checked ? [...picked, p.id] : picked.filter(x => x !== p.id))} />{p.tracking}: {p.weightLb} lb</label>)}
      {bill.error && <p role="alert" className="text-sm text-destructive">{bill.error.message}</p>}
      <Button disabled={!picked.length || bill.isPending} onClick={() => bill.mutate()}>Create invoice</Button>
    </section>
    <h2 className="mb-3 text-lg font-medium">Invoices</h2>
    <DataTable id="courier-invoices" data={invoices.data ?? []} loading={invoices.isLoading} columns={[
      { accessorKey: "id", header: "Invoice" }, { accessorKey: "account", header: "Customer" }, { id: "total", header: "Total", accessorFn: i => money(i.total) }, { id: "paid", header: "Paid", accessorFn: i => money(i.paid) },
      { id: "state", header: "Packages", accessorFn: i => packages.data?.find(p => p.invoiceId === i.id)?.status ?? "" },
      { id: "act", header: "", cell: ({ row: { original: i } }) => <Button size="sm" variant="outline" onClick={() => { setOpen(i.id); setAmount(Math.max(0, i.total - i.paid)); }}>Manage</Button> },
    ]} />
    {inv && <section aria-label={`Manage ${inv.id}`} className="mt-4 max-w-3xl space-y-3 border p-4 text-sm">
      <ul>{inv.lines.map((l, n) => <li key={n} className="flex justify-between"><span>{l.label}</span><span>{money(l.amount)}</span></li>)}</ul>
      <p className="font-medium">Balance: {money(inv.total - inv.paid)}</p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Payment ($)"><Input type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))} /></Field>
        <Button size="sm" disabled={act.isPending} onClick={() => act.mutate(() => payCourierInvoice(inv.id, amount, "Cash"))}>Record payment</Button>
        <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate(() => markReady(inv.id))}>Mark ready for pickup</Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Collected by"><Input value={collector} onChange={e => setCollector(e.target.value)} /></Field>
        <Button size="sm" disabled={act.isPending} onClick={() => act.mutate(() => collectPackages(inv.id, collector))}>Release at pickup</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen("")}>Close</Button>
      </div>
    </section>}
    <h2 className="mb-3 mt-8 text-lg font-medium">Rates by country</h2>
    <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Country</th>{rateFields.map(([, l]) => <th key={l} className="p-2">{l}</th>)}<th className="p-2">Pickup point</th></tr></thead><tbody>
      {rates.data?.map(r => <tr key={r.country} className="border-t"><td className="p-2">{r.country}</td>
        {rateFields.map(([k, l]) => <td key={k} className="p-2"><Input aria-label={`${r.country} ${l}`} className="w-24" type="number" min={0} step="0.01" defaultValue={r[k]} onBlur={e => { const v = Number(e.target.value); if (v !== r[k]) rate.mutate({ country: r.country, key: k, value: v }); }} /></td>)}
        <td className="p-2"><Input aria-label={`${r.country} pickup point`} defaultValue={r.pickupPoint} onBlur={e => { if (e.target.value !== r.pickupPoint) rate.mutate({ country: r.country, key: "pickupPoint", value: e.target.value as never }); }} /></td></tr>)}
    </tbody></table></div>
  </>;
}
