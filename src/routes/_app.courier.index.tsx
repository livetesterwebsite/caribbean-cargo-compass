import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { assignPackage, getAccounts, getCourierSettings, getNotices, getPackages, receivePackage, setCourierEnabled, signupCourier } from "@/api/courier";
import { PORTS } from "@/mocks/data";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/courier/")({ head: () => pageHead("Courier", "Courier customers, package receiving and notices."), component: CourierPage });
const countries = [...new Set(PORTS.map(p => p.country))];

function CourierPage() {
  const cache = useQueryClient();
  const settings = useQuery({ queryKey: ["courier-settings"], queryFn: getCourierSettings });
  const accounts = useQuery({ queryKey: ["courier-accounts"], queryFn: getAccounts });
  const packages = useQuery({ queryKey: ["courier-packages"], queryFn: getPackages });
  const notices = useQuery({ queryKey: ["courier-notices"], queryFn: getNotices });
  const [signup, setSignup] = useState({ name: "", email: "", phone: "", country: countries[0]! });
  const [recv, setRecv] = useState({ tracking: "", account: "", weightLb: 0, note: "" });
  const refresh = () => cache.invalidateQueries();
  const toggle = useMutation({ mutationFn: async (v: boolean) => setCourierEnabled(v), onSuccess: refresh });
  const add = useMutation({ mutationFn: async () => signupCourier(signup), onSuccess: async a => { setSignup({ ...signup, name: "", email: "", phone: "" }); await refresh(); toast.success(`Account ${a.number} created`); } });
  const receive = useMutation({ mutationFn: async () => receivePackage(recv), onSuccess: async p => { setRecv({ tracking: "", account: "", weightLb: 0, note: "" }); await refresh(); toast.success(p.account ? `${p.id} received for ${p.account}` : `${p.id} received, needs an owner`); } });
  const assign = useMutation({ mutationFn: async (v: { id: string; account: string }) => assignPackage(v.id, v.account), onSuccess: refresh, onError: e => toast.error(e.message) });
  const off = settings.data?.enabled === false;
  return <>
    <PageHeader title="Courier" crumbs={[{ label: "Operations" }, { label: "Courier" }]} />
    <label className="mb-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={!off} onChange={e => toggle.mutate(e.target.checked)} />Courier service enabled for this company</label>
    {off ? <p role="status">The courier service is switched off. Turn it on to add customers and receive packages.</p> : <>
    <div className="grid gap-8 lg:grid-cols-2">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
        <h2 className="text-lg font-medium sm:col-span-2">New courier customer</h2>
        <Field label="Name"><Input value={signup.name} onChange={e => setSignup({ ...signup, name: e.target.value })} /></Field>
        <Field label="Email"><Input type="email" value={signup.email} onChange={e => setSignup({ ...signup, email: e.target.value })} /></Field>
        <Field label="Phone"><Input type="tel" value={signup.phone} onChange={e => setSignup({ ...signup, phone: e.target.value })} /></Field>
        <Field label="Destination country"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={signup.country} onChange={e => setSignup({ ...signup, country: e.target.value })}>{countries.map(c => <option key={c}>{c}</option>)}</select></Field>
        {add.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{add.error.message}</p>}
        <div className="sm:col-span-2"><Button type="submit" disabled={add.isPending}>Create account</Button></div>
      </form>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); receive.mutate(); }}>
        <h2 className="text-lg font-medium sm:col-span-2">Receive a package</h2>
        <Field label="Tracking number"><Input value={recv.tracking} onChange={e => setRecv({ ...recv, tracking: e.target.value })} /></Field>
        <Field label="Account (if on the label)"><Input placeholder="BX-10482" value={recv.account} onChange={e => setRecv({ ...recv, account: e.target.value })} /></Field>
        <Field label="Weight (lb)"><Input type="number" min={0} step="0.1" value={recv.weightLb} onChange={e => setRecv({ ...recv, weightLb: Number(e.target.value) })} /></Field>
        <Field label="Condition notes"><Input value={recv.note} onChange={e => setRecv({ ...recv, note: e.target.value })} /></Field>
        {receive.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{receive.error.message}</p>}
        <div className="sm:col-span-2"><Button type="submit" disabled={receive.isPending}>Receive package</Button></div>
      </form>
    </div>
    <h2 className="mb-3 mt-8 text-lg font-medium">Packages</h2>
    <DataTable id="courier-packages" data={packages.data ?? []} loading={packages.isLoading} columns={[
      { accessorKey: "id", header: "Package" }, { accessorKey: "tracking", header: "Tracking" }, { id: "weight", header: "Weight (lb)", accessorFn: p => p.weightLb },
      { id: "owner", header: "Customer", cell: ({ row: { original: p } }) => p.account ?? <select aria-label={`Assign ${p.id}`} className="h-8 rounded-md border bg-card px-2 text-sm" defaultValue="" onChange={e => e.target.value && assign.mutate({ id: p.id, account: e.target.value })}><option value="">Unassigned: choose…</option>{accounts.data?.map(a => <option key={a.number} value={a.number}>{a.number} {a.name}</option>)}</select> },
      { id: "pre", header: "Pre-alert", accessorFn: p => p.preAlertId ?? "None" }, { accessorKey: "note", header: "Notes" },
    ]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Customers</h2>
    <DataTable id="courier-accounts" data={accounts.data ?? []} loading={accounts.isLoading} columns={[{ accessorKey: "number", header: "Account" }, { accessorKey: "name", header: "Name" }, { accessorKey: "email", header: "Email" }, { accessorKey: "country", header: "Country" }]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Notices sent (simulated)</h2>
    <DataTable id="courier-notices" data={notices.data ?? []} loading={notices.isLoading} columns={[{ accessorKey: "account", header: "Account" }, { accessorKey: "message", header: "Message" }, { id: "at", header: "Sent", accessorFn: n => new Date(n.at).toLocaleString() }]} />
    </>}
  </>;
}
