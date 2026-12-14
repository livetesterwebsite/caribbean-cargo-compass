import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { generateAll, getPlatformInvoices, recordCompanyPayment, statusOf } from "@/api/billing-admin";
import { getCompanies } from "@/api/platform";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/company-payments")({ head: () => pageHead("Company Payments", "Monthly invoices to companies and the payments received."), component: CompanyPaymentsPage });
const money = (n: number) => `$${n.toFixed(2)}`;

function CompanyPaymentsPage() {
  const cache = useQueryClient();
  const invoices = useQuery({ queryKey: ["platform-invoices"], queryFn: getPlatformInvoices });
  const companies = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [openId, setOpenId] = useState("");
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("Bank transfer");
  const refresh = () => cache.invalidateQueries();
  const gen = useMutation({ mutationFn: async () => generateAll(month), onSuccess: async n => { await refresh(); toast.success(n ? `${n} invoice(s) created for ${month}` : `Nothing new to invoice for ${month}`); }, onError: (e: Error) => toast.error(e.message) });
  const pay = useMutation({ mutationFn: async () => recordCompanyPayment(openId, amount, method), onSuccess: async () => { await refresh(); toast.success("Payment recorded"); }, onError: (e: Error) => toast.error(e.message) });
  const name = (id: string) => companies.data?.find(c => c.id === id)?.name ?? id;
  const list = invoices.data ?? [];
  const sum = (f: (i: (typeof list)[number]) => number) => list.reduce((s, i) => s + f(i), 0);
  const open = list.find(i => i.id === openId);
  return <>
    <PageHeader title="Company Payments" crumbs={[{ label: "Platform" }, { label: "Company Payments" }]} />
    <dl className="mb-6 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">{([["Billed", sum(i => i.total)], ["Collected", sum(i => i.paid)], ["Outstanding", sum(i => i.total - i.paid)], ["Overdue", sum(i => statusOf(i) === "Overdue" ? i.total - i.paid : 0)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{money(v)}</dd></div>)}</dl>
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <Field label="Month"><Input type="month" value={month} onChange={e => setMonth(e.target.value)} /></Field>
      <Button disabled={gen.isPending} onClick={() => gen.mutate()}>Create invoices for the month</Button>
      <p className="text-sm text-muted-foreground">Active and trial companies without an invoice for the month. Suspended companies are skipped.</p>
    </div>
    <DataTable id="platform-invoices" data={list} loading={invoices.isLoading} filterColumns={["month"]} columns={[
      { accessorKey: "id", header: "Invoice" }, { id: "co", header: "Company", accessorFn: i => name(i.companyId) }, { accessorKey: "month", header: "Month" },
      { id: "lines", header: "Charges", accessorFn: i => i.lines.map(l => `${l.label} ${money(l.amount)}`).join(", ") },
      { id: "total", header: "Total", accessorFn: i => money(i.total) }, { id: "paid", header: "Paid", accessorFn: i => money(i.paid) }, { accessorKey: "due", header: "Due" },
      { id: "state", header: "Status", cell: ({ row }) => <StatusBadge status={statusOf(row.original)} /> },
      { id: "act", header: "", cell: ({ row: { original: i } }) => i.paid < i.total ? <Button size="sm" variant="outline" onClick={() => { setOpenId(i.id); setAmount(i.total - i.paid); }}>Record payment</Button> : null },
    ]} />
    {open && <form className="mt-4 flex max-w-3xl flex-wrap items-end gap-3 border p-4" onSubmit={e => { e.preventDefault(); pay.mutate(); }}>
      <p className="w-full font-medium">{open.id} · {name(open.companyId)} · balance {money(open.total - open.paid)}</p>
      <Field label="Amount ($)"><Input type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))} /></Field>
      <Field label="Method"><select className="h-9 rounded-md border bg-card px-3 text-sm" value={method} onChange={e => setMethod(e.target.value)}><option>Bank transfer</option><option>Card</option><option>Cash</option></select></Field>
      <Button type="submit" disabled={pay.isPending}>Save payment</Button><Button type="button" variant="ghost" onClick={() => setOpenId("")}>Close</Button>
    </form>}
  </>;
}
