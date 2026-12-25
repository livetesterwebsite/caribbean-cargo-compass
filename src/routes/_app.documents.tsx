import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DOC_TYPES, getMyDocuments, getSharedCargo, getSharedContainers, uploadDocument, withdrawDocument, type DocType } from "@/api/agent-portal";
import { PORTAL_AGENT } from "@/api/agents";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/documents")({ head: () => pageHead("Documents", "Upload arrival notices, delivery receipts and other documents for your containers."), component: DocumentsPage });
const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm";
const read = (f: File) => new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => bad(new Error("Could not read the file.")); r.readAsDataURL(f); });

function DocumentsPage() {
  const cache = useQueryClient();
  const containers = useQuery({ queryKey: ["agent-containers"], queryFn: () => getSharedContainers(PORTAL_AGENT) });
  const docs = useQuery({ queryKey: ["agent-docs"], queryFn: () => getMyDocuments(PORTAL_AGENT) });
  const [f, setF] = useState({ containerId: "", bol: "", type: DOC_TYPES[0] as DocType, note: "" });
  const [file, setFile] = useState<File | null>(null);
  const cargo = useQuery({ queryKey: ["agent-cargo", f.containerId], queryFn: () => getSharedCargo(PORTAL_AGENT, f.containerId), enabled: !!f.containerId });
  const refresh = () => cache.invalidateQueries();
  const upload = useMutation({ mutationFn: async () => uploadDocument(PORTAL_AGENT, { ...f, file: file ? { name: file.name, mime: file.type, size: file.size, data: await read(file) } : null }), onSuccess: async () => { setF({ ...f, bol: "", note: "" }); setFile(null); await refresh(); toast.success("Document uploaded"); } });
  const withdraw = useMutation({ mutationFn: async (id: string) => withdrawDocument(PORTAL_AGENT, id), onSuccess: refresh, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="Documents" crumbs={[{ label: "Agent" }, { label: "Documents" }]} />
    <p className="mb-4 text-sm text-muted-foreground">Signed in as {PORTAL_AGENT}. You can attach documents only to containers shared with you.</p>
    <form className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); upload.mutate(); }}>
      <Field label="Container"><select className={sel} value={f.containerId} onChange={e => setF({ ...f, containerId: e.target.value, bol: "" })}><option value="">Choose…</option>{containers.data?.map(c => <option key={c.id} value={c.id}>{c.number} to {c.port}</option>)}</select></Field>
      <Field label="BOL (optional)"><select className={sel} value={f.bol} disabled={!f.containerId} onChange={e => setF({ ...f, bol: e.target.value })}><option value="">Whole container</option>{cargo.data?.map(r => <option key={r.bol}>{r.bol}</option>)}</select></Field>
      <Field label="Document type"><select className={sel} value={f.type} onChange={e => setF({ ...f, type: e.target.value as DocType })}>{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Note"><Input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></Field>
      <Field label="File (PDF, PNG, JPG or WebP, up to 5 MB)"><Input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} /></Field>
      {upload.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{upload.error.message}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={upload.isPending}>Upload document</Button></div>
    </form>
    <DataTable id="agent-docs" data={docs.data ?? []} loading={docs.isLoading} columns={[
      { accessorKey: "id", header: "Document" }, { accessorKey: "container", header: "Container" }, { id: "bol", header: "BOL", accessorFn: d => d.bol || "Whole container" }, { accessorKey: "type", header: "Type" },
      { id: "file", header: "File", cell: ({ row: { original: d } }) => <a className="underline" href={d.data} download={d.name}>{d.name}</a> },
      { id: "at", header: "Uploaded", accessorFn: d => new Date(d.uploadedAt).toLocaleDateString() }, { accessorKey: "status", header: "Status" },
      { id: "act", header: "", cell: ({ row: { original: d } }) => d.status === "Uploaded" ? <Button size="sm" variant="ghost" disabled={withdraw.isPending} onClick={() => withdraw.mutate(d.id)}>Withdraw</Button> : null },
    ]} />
  </>;
}
