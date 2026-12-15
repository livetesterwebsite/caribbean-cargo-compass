import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createAgent, getAgents, openBolsOf, setAgentActive, updateAgent, type Agent } from "@/api/agents";
import { PORTS } from "@/mocks/data";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/agents")({ head: () => pageHead("Agents", "Destination agents, the ports they cover and their contact details."), component: AgentsPage });
const blank = { name: "", ports: [] as string[], contact: "", phone: "", email: "", address: "" };

function AgentsPage() {
  const cache = useQueryClient();
  const agents = useQuery({ queryKey: ["agents"], queryFn: getAgents });
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState("");
  const refresh = () => cache.invalidateQueries();
  const save = useMutation({
    mutationFn: async () => editId ? updateAgent(editId, { ports: form.ports, contact: form.contact, phone: form.phone, email: form.email, address: form.address }) : createAgent(form),
    onSuccess: async a => { setForm(blank); setEditId(""); await refresh(); toast.success(`${a.name} saved`); },
  });
  const active = useMutation({ mutationFn: async (v: { id: string; active: boolean }) => setAgentActive(v.id, v.active), onSuccess: refresh, onError: (e: Error) => toast.error(e.message) });
  const edit = (a: Agent) => { setEditId(a.id); setForm({ name: a.name, ports: a.ports, contact: a.contact, phone: a.phone, email: a.email, address: a.address }); };
  const text = (key: "name" | "contact" | "phone" | "email" | "address", label: string, disabled = false) => <Field label={label}><Input disabled={disabled} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></Field>;
  return <>
    <PageHeader title="Agents" crumbs={[{ label: "Operations" }, { label: "Agents" }]} />
    <form className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
      <h2 className="text-lg font-medium sm:col-span-2">{editId ? `Edit ${form.name}` : "Add an agent"}</h2>
      {text("name", "Agent name", !!editId)}{text("contact", "Contact person")}{text("phone", "Phone")}{text("email", "Email")}
      <div className="sm:col-span-2">{text("address", "Address")}</div>
      <fieldset className="sm:col-span-2"><legend className="mb-1 text-sm font-medium">Ports covered</legend><div className="flex flex-wrap gap-4">{PORTS.map(p => <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.ports.includes(p.name)} onChange={e => setForm({ ...form, ports: e.target.checked ? [...form.ports, p.name] : form.ports.filter(x => x !== p.name) })} />{p.name}</label>)}</div></fieldset>
      {save.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{save.error.message}</p>}
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={save.isPending}>{editId ? "Save changes" : "Add agent"}</Button>{editId && <Button type="button" variant="ghost" onClick={() => { setEditId(""); setForm(blank); }}>Cancel</Button>}</div>
    </form>
    <DataTable id="agents" data={agents.data ?? []} loading={agents.isLoading} columns={[
      { accessorKey: "name", header: "Agent" }, { id: "ports", header: "Ports", accessorFn: a => a.ports.join(", ") }, { accessorKey: "contact", header: "Contact" }, { accessorKey: "phone", header: "Phone" }, { accessorKey: "email", header: "Email" },
      { id: "open", header: "Open BOLs", accessorFn: a => openBolsOf(a.name) }, { id: "state", header: "Status", accessorFn: a => a.active ? "Active" : "Inactive" },
      { id: "act", header: "", cell: ({ row: { original: a } }) => <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => edit(a)}>Edit</Button><Button size="sm" variant="ghost" disabled={active.isPending} onClick={() => active.mutate({ id: a.id, active: !a.active })}>{a.active ? "Deactivate" : "Reactivate"}</Button></div> },
    ]} />
  </>;
}
