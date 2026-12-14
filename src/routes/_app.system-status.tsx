import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSystemStatus, updateSystemStatus } from "@/api/platform";
import { getIncidents, getServiceLevels, openIncident, SERVICES, updateIncident, type Incident, type Service } from "@/api/platform-ops";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/system-status")({ head: () => pageHead("System Status", "Service health, incidents and the status message shown to users."), component: StatusPage });
const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm";

function StatusPage() {
  const cache = useQueryClient();
  const levels = useQuery({ queryKey: ["service-levels"], queryFn: getServiceLevels });
  const incidents = useQuery({ queryKey: ["incidents"], queryFn: getIncidents });
  const overall = useQuery({ queryKey: ["system-status"], queryFn: getSystemStatus });
  const [f, setF] = useState({ service: SERVICES[0] as Service, title: "", level: "degraded" as Incident["level"], note: "" });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const refresh = () => cache.invalidateQueries();
  const open = useMutation({ mutationFn: () => openIncident(f, "Super Admin"), onSuccess: async () => { setF({ ...f, title: "", note: "" }); await refresh(); toast.success("Incident opened"); } });
  const update = useMutation({ mutationFn: (v: { id: string; resolve: boolean }) => updateIncident(v.id, notes[v.id] ?? "", "Super Admin", v.resolve), onSuccess: async (_d, v) => { setNotes({ ...notes, [v.id]: "" }); await refresh(); toast.success(v.resolve ? "Incident resolved" : "Update added"); }, onError: (e: Error) => toast.error(e.message) });
  const saveMessage = useMutation({ mutationFn: async () => updateSystemStatus({ ...(await getSystemStatus()), message: message ?? "" }), onSuccess: async () => { setMessage(null); await refresh(); toast.success("Message saved"); } });
  return <>
    <PageHeader title="System Status" crumbs={[{ label: "Platform" }, { label: "System Status" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">Statuses are set by hand by opening and resolving incidents. There is no automatic monitoring yet. The overall level follows the worst open incident.</p>
    <div className="mb-6 grid gap-3 sm:grid-cols-3">{levels.data && SERVICES.map(s => <div key={s} className="flex items-center justify-between border p-3 text-sm"><span>{s}</span><StatusBadge status={levels.data![s]} /></div>)}</div>
    <div className="mb-8 flex max-w-3xl flex-wrap items-end gap-3"><Field label="Message shown to all users"><Input className="w-96" value={message ?? overall.data?.message ?? ""} onChange={e => setMessage(e.target.value)} /></Field><Button disabled={message === null || saveMessage.isPending} onClick={() => saveMessage.mutate()}>Save message</Button></div>
    <form className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); open.mutate(); }}>
      <h2 className="text-lg font-medium sm:col-span-4">Open an incident</h2>
      <Field label="Service"><select className={sel} value={f.service} onChange={e => setF({ ...f, service: e.target.value as Service })}>{SERVICES.map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Severity"><select className={sel} value={f.level} onChange={e => setF({ ...f, level: e.target.value as Incident["level"] })}><option value="degraded">Degraded</option><option value="outage">Outage</option></select></Field>
      <Field label="Title"><Input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="What we know"><Input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></Field>
      {open.error && <p role="alert" className="text-sm text-destructive sm:col-span-4">{open.error.message}</p>}
      <div className="sm:col-span-4"><Button type="submit" disabled={open.isPending}>Open incident</Button></div>
    </form>
    <h2 className="mb-3 text-lg font-medium">Incidents</h2>
    <div className="space-y-3">{incidents.data?.length === 0 && <p className="text-sm text-muted-foreground">No incidents recorded.</p>}
      {incidents.data?.map(i => <section key={i.id} aria-label={i.id} className="border p-3 text-sm">
        <p className="font-medium">{i.id} · {i.service} · {i.title} <StatusBadge status={i.resolved ? "resolved" : i.level} /></p>
        <ul className="my-2">{i.updates.map((u, n) => <li key={n}>{new Date(u.at).toLocaleString()} · {u.user} · {u.note}</li>)}</ul>
        {i.resolved ? <p className="text-muted-foreground">Resolved {new Date(i.resolved).toLocaleString()}</p> : <div className="flex flex-wrap gap-2"><Input aria-label={`Note for ${i.id}`} className="max-w-sm" placeholder="Update note" value={notes[i.id] ?? ""} onChange={e => setNotes({ ...notes, [i.id]: e.target.value })} /><Button size="sm" variant="outline" disabled={update.isPending} onClick={() => update.mutate({ id: i.id, resolve: false })}>Add update</Button><Button size="sm" disabled={update.isPending} onClick={() => update.mutate({ id: i.id, resolve: true })}>Resolve</Button></div>}
      </section>)}</div>
  </>;
}
