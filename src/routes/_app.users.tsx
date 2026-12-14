import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createUser, getAccessRules, getUsers, LEVELS, setMinLevel, setUserActive, setUserLevel, type AdminUser, type Level } from "@/api/admin";
import { getCompanies } from "@/api/platform";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/users")({ head: () => pageHead("Users", "Users, access levels and what each level can open."), component: UsersPage });
const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm";
const ROLE = { superadmin: "Super Admin", staff: "Staff", agent: "Agent", customer: "Customer" } as const;
const levels = [1, 2, 3, 4] as Level[];

function UsersPage() {
  const cache = useQueryClient();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: getUsers });
  const companies = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const rules = useQuery({ queryKey: ["access-rules"], queryFn: getAccessRules });
  const [f, setF] = useState({ name: "", email: "", role: "staff" as AdminUser["role"], companyId: "", level: 1 as Level });
  const refresh = () => cache.invalidateQueries();
  const fail = (e: Error) => { toast.error(e.message); refresh(); };
  const add = useMutation({ mutationFn: async () => createUser({ name: f.name, email: f.email, role: f.role, companyId: f.role === "superadmin" ? null : f.companyId || null, level: f.role === "staff" ? f.level : null }), onSuccess: async () => { setF({ ...f, name: "", email: "" }); await refresh(); toast.success("User added"); } });
  const active = useMutation({ mutationFn: async (v: { id: string; active: boolean }) => setUserActive(v.id, v.active), onSuccess: refresh, onError: fail });
  const level = useMutation({ mutationFn: async (v: { id: string; level: Level }) => setUserLevel(v.id, v.level), onSuccess: refresh, onError: fail });
  const rule = useMutation({ mutationFn: async (v: { feature: string; minLevel: Level }) => setMinLevel(v.feature, v.minLevel), onSuccess: refresh, onError: fail });
  const companyName = (id: string | null) => companies.data?.find(c => c.id === id)?.name ?? "Platform";
  return <>
    <PageHeader title="Users" crumbs={[{ label: "Administration" }, { label: "Users" }]} />
    <form className="mb-6 grid max-w-4xl gap-3 sm:grid-cols-5" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
      <Field label="Name"><Input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Email"><Input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Role"><select className={sel} value={f.role} onChange={e => setF({ ...f, role: e.target.value as AdminUser["role"] })}>{(Object.keys(ROLE) as (keyof typeof ROLE)[]).map(r => <option key={r} value={r}>{ROLE[r]}</option>)}</select></Field>
      <Field label="Company"><select className={sel} disabled={f.role === "superadmin"} value={f.companyId} onChange={e => setF({ ...f, companyId: e.target.value })}><option value="">Choose…</option>{companies.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Access level"><select className={sel} disabled={f.role !== "staff"} value={f.level} onChange={e => setF({ ...f, level: Number(e.target.value) as Level })}>{levels.map(l => <option key={l} value={l}>{l}: {LEVELS[l]}</option>)}</select></Field>
      {add.error && <p role="alert" className="text-sm text-destructive sm:col-span-5">{add.error.message}</p>}
      <div className="sm:col-span-5"><Button type="submit" disabled={add.isPending}>Add user</Button></div>
    </form>
    <DataTable id="admin-users" data={users.data ?? []} loading={users.isLoading} filterColumns={["role"]} columns={[
      { accessorKey: "name", header: "Name" }, { accessorKey: "email", header: "Email" }, { id: "role", header: "Role", accessorFn: u => ROLE[u.role] }, { id: "co", header: "Company", accessorFn: u => companyName(u.companyId) },
      { id: "lvl", header: "Access level", cell: ({ row: { original: u } }) => u.role !== "staff" ? "n/a" : <select aria-label={`${u.name} access level`} className="h-8 rounded-md border bg-card px-2 text-sm" value={u.level ?? 1} onChange={e => level.mutate({ id: u.id, level: Number(e.target.value) as Level })}>{levels.map(l => <option key={l} value={l}>{l}: {LEVELS[l]}</option>)}</select> },
      { id: "state", header: "Status", accessorFn: u => u.active ? "Active" : "Inactive" },
      { id: "act", header: "", cell: ({ row: { original: u } }) => <Button size="sm" variant="ghost" disabled={active.isPending} onClick={() => active.mutate({ id: u.id, active: !u.active })}>{u.active ? "Deactivate" : "Reactivate"}</Button> },
    ]} />
    <h2 className="mb-1 mt-8 text-lg font-medium">What each access level can open</h2>
    <p className="mb-3 max-w-3xl text-sm text-muted-foreground">A user can open a feature only if their level is at or above its minimum. Lower levels cannot open anything at a higher level.</p>
    <table className="w-full max-w-3xl text-sm"><thead><tr className="text-left"><th className="p-2">Feature</th><th className="p-2">Minimum level</th></tr></thead><tbody>
      {rules.data?.map(r => <tr key={r.feature} className="border-t"><td className="p-2">{r.feature}</td><td className="p-2"><select aria-label={`${r.feature} minimum level`} className="h-8 rounded-md border bg-card px-2 text-sm" value={r.minLevel} onChange={e => rule.mutate({ feature: r.feature, minLevel: Number(e.target.value) as Level })}>{levels.map(l => <option key={l} value={l}>{l}: {LEVELS[l]}</option>)}</select></td></tr>)}
    </tbody></table>
  </>;
}
