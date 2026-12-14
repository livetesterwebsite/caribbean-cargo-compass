import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSettings, updateSettings, type CompanySettings } from "@/api/settings";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/settings")({ head: () => pageHead("Settings", "Company details, invoice footer and warehouse address."), component: SettingsPage });

function SettingsPage() {
  const settings = useQuery({ queryKey: ["settings"], queryFn: getSettings });
  return <>
    <PageHeader title="Settings" crumbs={[{ label: "Administration" }, { label: "Settings" }]} />
    {settings.data ? <SettingsForm initial={settings.data} /> : <p role="status">Loading…</p>}
  </>;
}

function SettingsForm({ initial }: { initial: CompanySettings }) {
  const cache = useQueryClient();
  const [f, setF] = useState(initial);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const save = useMutation({ mutationFn: async () => updateSettings(f), onSuccess: async s => { setF(s); await cache.invalidateQueries(); toast.success("Settings saved"); } });
  const text = (key: keyof CompanySettings, label: string, type = "text") => <Field label={label}><Input type={type} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })} /></Field>;
  return <form className="grid max-w-3xl gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
    {text("name", "Company name")}{text("email", "Company email", "email")}{text("phone", "Phone", "tel")}{text("address", "Company address")}
    <div className="sm:col-span-2">{text("warehouseAddress", "US warehouse address (shown to courier customers as their mailing address)")}</div>
    <Field label="Invoice footer (up to 300 characters)"><textarea className="min-h-20 w-full rounded-md border bg-card p-3 text-sm sm:col-span-2" value={f.invoiceFooter} onChange={e => setF({ ...f, invoiceFooter: e.target.value })} /></Field>
    <p className="text-sm text-muted-foreground sm:col-span-2">Storage and collect fees are on the Warehouse → Storage Fees page. Rates are on Rates &amp; Quotes.</p>
    {save.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{save.error.message}</p>}
    <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={!dirty || save.isPending}>Save settings</Button><Button type="button" variant="outline" disabled={!dirty} onClick={() => setF(initial)}>Discard</Button></div>
  </form>;
}
