import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { acceptTerms, getAcceptances, getTerms, publishTerms, whatsappStatus } from "@/api/platform-ops";
import { getCompanies } from "@/api/platform";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/whatsapp-terms")({ head: () => pageHead("WhatsApp Terms", "Messaging terms, versions and which companies have accepted them."), component: TermsPage });

function TermsPage() {
  const cache = useQueryClient();
  const terms = useQuery({ queryKey: ["wa-terms"], queryFn: getTerms });
  const accepts = useQuery({ queryKey: ["wa-accepts"], queryFn: getAcceptances });
  const companies = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const [draft, setDraft] = useState("");
  const [by, setBy] = useState<Record<string, string>>({});
  const refresh = () => cache.invalidateQueries();
  const latest = terms.data?.at(-1);
  const publish = useMutation({ mutationFn: async () => publishTerms(draft, "Super Admin"), onSuccess: async v => { setDraft(""); await refresh(); toast.success(`Version ${v.version} published. Companies must accept it again.`); } });
  const accept = useMutation({ mutationFn: async (v: { id: string; version: number }) => acceptTerms(v.id, v.version, by[v.id] ?? ""), onSuccess: async () => { await refresh(); toast.success("Acceptance recorded"); }, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="WhatsApp Terms" crumbs={[{ label: "Platform" }, { label: "WhatsApp Terms" }]} />
    {latest && <section aria-label="Current terms" className="mb-6 max-w-3xl border p-4 text-sm"><h2 className="mb-2 font-medium">Current terms: version {latest.version}</h2><p className="whitespace-pre-line">{latest.text}</p><p className="mt-2 text-xs text-muted-foreground">Published {new Date(latest.at).toLocaleDateString()} by {latest.by}</p></section>}
    <form className="mb-8 max-w-3xl space-y-3" onSubmit={e => { e.preventDefault(); publish.mutate(); }}>
      <Field label="New version of the terms"><textarea className="min-h-32 w-full rounded-md border bg-card p-3 text-sm" value={draft} onChange={e => setDraft(e.target.value)} /></Field>
      <p className="text-sm text-muted-foreground">Old versions are kept and never edited. Publishing a new version means every company must accept it before WhatsApp alerts are allowed again.</p>
      {publish.error && <p role="alert" className="text-sm text-destructive">{publish.error.message}</p>}
      <Button type="submit" disabled={publish.isPending}>Publish new version</Button>
    </form>
    <h2 className="mb-3 text-lg font-medium">Companies</h2>
    <DataTable id="wa-companies" data={companies.data ?? []} loading={companies.isLoading} columns={[
      { accessorKey: "name", header: "Company" }, { accessorKey: "plan", header: "Plan" },
      { id: "acc", header: "Accepted version", accessorFn: c => Math.max(0, ...(accepts.data ?? []).filter(a => a.companyId === c.id).map(a => a.version)) || "None" },
      { id: "state", header: "WhatsApp", accessorFn: c => whatsappStatus(c.id).reason },
      { id: "act", header: "Record acceptance", cell: ({ row: { original: c } }) => latest && !whatsappStatus(c.id).accepted ? <div className="flex gap-2"><Input aria-label={`Accepted by, ${c.name}`} className="w-40" placeholder="Accepted by (name)" value={by[c.id] ?? ""} onChange={e => setBy({ ...by, [c.id]: e.target.value })} /><Button size="sm" variant="outline" disabled={accept.isPending} onClick={() => accept.mutate({ id: c.id, version: latest.version })}>Accept v{latest.version}</Button></div> : null },
    ]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Acceptance record</h2>
    <DataTable id="wa-accepts" data={accepts.data ?? []} loading={accepts.isLoading} columns={[{ id: "co", header: "Company", accessorFn: a => companies.data?.find(c => c.id === a.companyId)?.name ?? a.companyId }, { id: "v", header: "Version", accessorFn: a => a.version }, { accessorKey: "by", header: "Accepted by" }, { id: "at", header: "When", accessorFn: a => new Date(a.at).toLocaleString() }]} />
  </>;
}
