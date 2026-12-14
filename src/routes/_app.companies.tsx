import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createCompany, getCompanyLog, updateCompany } from "@/api/admin";
import { getCompanies, type Company } from "@/api/platform";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/companies")({ head: () => pageHead("Companies", "Tenant shipping companies, plans and status."), component: CompaniesPage });
const PLANS = ["Starter", "Growth", "Enterprise"] as const;
const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm";

function CompaniesPage() {
  const cache = useQueryClient();
  const companies = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const [form, setForm] = useState({ name: "", plan: "Starter" as Company["plan"] });
  const [openId, setOpenId] = useState("");
  const [reason, setReason] = useState("");
  const open = companies.data?.find(c => c.id === openId);
  const history = useQuery({ queryKey: ["company-log", openId], queryFn: () => getCompanyLog(openId), enabled: !!openId });
  const refresh = () => cache.invalidateQueries();
  const add = useMutation({ mutationFn: async () => createCompany(form, "Super Admin"), onSuccess: async c => { setForm({ name: "", plan: "Starter" }); await refresh(); toast.success(`${c.name} created on trial`); } });
  const change = useMutation({ mutationFn: async (v: { plan?: Company["plan"]; status?: Company["status"] }) => updateCompany(openId, v, "Super Admin", reason), onSuccess: async () => { setReason(""); await refresh(); toast.success("Company updated"); }, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="Companies" crumbs={[{ label: "Platform" }, { label: "Companies" }]} />
    <form className="mb-6 grid max-w-3xl gap-3 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
      <Field label="New company name"><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Plan"><select className={sel} value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value as Company["plan"] })}>{PLANS.map(p => <option key={p}>{p}</option>)}</select></Field>
      <div className="self-end"><Button type="submit" disabled={add.isPending}>Add company</Button></div>
      {add.error && <p role="alert" className="text-sm text-destructive sm:col-span-3">{add.error.message}</p>}
    </form>
    <DataTable id="companies" data={companies.data ?? []} loading={companies.isLoading} filterColumns={["plan", "status"]} columns={[
      { accessorKey: "name", header: "Company" }, { accessorKey: "plan", header: "Plan" }, { id: "usage", header: "Usage", accessorFn: c => `${c.usage}%` }, { accessorKey: "orders", header: "Orders" },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { id: "act", header: "", cell: ({ row: { original: c } }) => <Button size="sm" variant="outline" onClick={() => { setOpenId(c.id); setReason(""); }}>Manage</Button> },
    ]} />
    {open && <section aria-label={`Manage ${open.name}`} className="mt-4 max-w-3xl space-y-3 border p-4 text-sm">
      <h2 className="text-lg font-medium">{open.name}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Plan"><select className={sel} value={open.plan} disabled={change.isPending} onChange={e => change.mutate({ plan: e.target.value as Company["plan"] })}>{PLANS.map(p => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Reason (required to suspend)"><Input value={reason} onChange={e => setReason(e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {open.status !== "Active" && <Button size="sm" disabled={change.isPending} onClick={() => change.mutate({ status: "Active" })}>Activate</Button>}
        {open.status !== "Suspended" && <Button size="sm" variant="destructive" disabled={change.isPending} onClick={() => change.mutate({ status: "Suspended" })}>Suspend</Button>}
        <Button size="sm" variant="ghost" onClick={() => setOpenId("")}>Close</Button>
      </div>
      <ul>{history.data?.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString()} · {h.user} · {h.change}</li>)}</ul>
    </section>}
  </>;
}
