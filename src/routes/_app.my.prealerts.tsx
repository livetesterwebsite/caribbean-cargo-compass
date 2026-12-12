import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cancelPreAlert, createPreAlert, getAccounts, getNotices, getPackages, getPreAlerts, mailingAddress } from "@/api/courier";
import { getCourierInvoices, payCourierInvoice } from "@/api/courier-billing";
import { PORTAL_CUSTOMER } from "@/api/invoices";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/my/prealerts")({ head: () => pageHead("Pre-Alerts", "Tell us which packages are coming to your mailing address."), component: PreAlertsPage });
const read = (f: File) => new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => bad(new Error("Could not read the file.")); r.readAsDataURL(f); });

function PreAlertsPage() {
  const cache = useQueryClient();
  const account = PORTAL_CUSTOMER.account;
  const accounts = useQuery({ queryKey: ["courier-accounts"], queryFn: getAccounts });
  const alerts = useQuery({ queryKey: ["courier-prealerts"], queryFn: getPreAlerts });
  const packages = useQuery({ queryKey: ["courier-packages"], queryFn: getPackages });
  const notices = useQuery({ queryKey: ["courier-notices"], queryFn: getNotices });
  const me = accounts.data?.find(a => a.number === account);
  const [f, setF] = useState({ retailer: "", tracking: "", description: "", value: 0, insure: false });
  const [file, setFile] = useState<File | null>(null);
  const refresh = () => cache.invalidateQueries();
  const send = useMutation({ mutationFn: async () => createPreAlert({ account, ...f, invoice: file ? { name: file.name, type: file.type, size: file.size, data: await read(file) } : null }), onSuccess: async () => { setF({ retailer: "", tracking: "", description: "", value: 0, insure: false }); setFile(null); await refresh(); toast.success("Pre-alert sent"); } });
  const cancel = useMutation({ mutationFn: async (id: string) => cancelPreAlert(id), onSuccess: refresh, onError: e => toast.error(e.message) });
  const invoices = useQuery({ queryKey: ["courier-invoices"], queryFn: getCourierInvoices });
  const pay = useMutation({ mutationFn: async (id: string) => { const i = (await getCourierInvoices()).find(x => x.id === id)!; return payCourierInvoice(id, i.total - i.paid, "Demo Card"); }, onSuccess: async () => { await refresh(); toast.success("Payment received (demo)"); }, onError: (e: Error) => toast.error(e.message) });
  const mine = (alerts.data ?? []).filter(a => a.account === account);
  return <>
    <PageHeader title="Pre-Alerts" crumbs={[{ label: "My account" }, { label: "Pre-Alerts" }]} />
    {me && <section aria-label="Your mailing address" className="mb-6 text-sm"><h2 className="font-medium">Your mailing address</h2><p className="whitespace-pre-line">{mailingAddress(me)}</p></section>}
    <form className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); send.mutate(); }}>
      <Field label="Store or retailer"><Input value={f.retailer} onChange={e => setF({ ...f, retailer: e.target.value })} /></Field>
      <Field label="Tracking number"><Input value={f.tracking} onChange={e => setF({ ...f, tracking: e.target.value })} /></Field>
      <Field label="What is in the package"><Input value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Value ($)"><Input type="number" min={0} step="0.01" value={f.value} onChange={e => setF({ ...f, value: Number(e.target.value) })} /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.insure} onChange={e => setF({ ...f, insure: e.target.checked })} />Insure this package</label>
      <Field label="Invoice or receipt (PNG, JPG, WebP or PDF, up to 5 MB)"><Input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} /></Field>
      {send.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{send.error.message}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={send.isPending}>Send pre-alert</Button></div>
    </form>
    <DataTable id="my-prealerts" data={mine} loading={alerts.isLoading} columns={[
      { accessorKey: "id", header: "Pre-alert" }, { accessorKey: "retailer", header: "Store" }, { accessorKey: "tracking", header: "Tracking" }, { accessorKey: "description", header: "Contents" },
      { id: "value", header: "Value", accessorFn: a => `$${a.value.toFixed(2)}` }, { accessorKey: "status", header: "Status" },
      { id: "act", header: "", cell: ({ row: { original: a } }) => a.status === "Expected" ? <Button size="sm" variant="ghost" onClick={() => cancel.mutate(a.id)}>Cancel</Button> : null },
    ]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Invoices</h2>
    <DataTable id="my-courier-invoices" data={(invoices.data ?? []).filter(i => i.account === account)} loading={invoices.isLoading} columns={[
      { accessorKey: "id", header: "Invoice" }, { id: "items", header: "Charges", accessorFn: i => i.lines.map(l => `${l.label} $${l.amount.toFixed(2)}`).join(", ") },
      { id: "total", header: "Total", accessorFn: i => `$${i.total.toFixed(2)}` }, { id: "bal", header: "Balance", accessorFn: i => `$${(i.total - i.paid).toFixed(2)}` },
      { id: "act", header: "", cell: ({ row: { original: i } }) => i.total > i.paid ? <Button size="sm" disabled={pay.isPending} onClick={() => pay.mutate(i.id)}>Pay balance (demo)</Button> : "Paid" },
    ]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Packages at our warehouse</h2>
    <DataTable id="my-packages" data={(packages.data ?? []).filter(p => p.account === account)} loading={packages.isLoading} columns={[{ accessorKey: "tracking", header: "Tracking" }, { accessorKey: "status", header: "Status" }, { id: "w", header: "Weight (lb)", accessorFn: p => p.weightLb }, { id: "r", header: "Received", accessorFn: p => new Date(p.received).toLocaleDateString() }]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Notices (simulated)</h2>
    <ul className="text-sm">{(notices.data ?? []).filter(n => n.account === account).map(n => <li key={n.id}>{new Date(n.at).toLocaleString()}: {n.message}</li>)}</ul>
  </>;
}
