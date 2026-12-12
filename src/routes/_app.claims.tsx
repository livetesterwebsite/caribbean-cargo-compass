import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClaim, decideClaim, getClaims, type Claim } from "@/api/compliance";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/claims")({ head: () => pageHead("Insurance Claims", "File and review damage and loss claims on insured BOLs."), component: ClaimsPage });

function ClaimsPage() {
  const cache = useQueryClient();
  const claims = useQuery({ queryKey: ["claims"], queryFn: getClaims });
  const [form, setForm] = useState({ bol: "", type: "Damage" as Claim["type"], description: "", claimed: 0 });
  const [review, setReview] = useState<Claim | null>(null);
  const [approved, setApproved] = useState(0);
  const [note, setNote] = useState("");
  const done = async (msg: string) => { await cache.invalidateQueries(); toast.success(msg); };
  const file = useMutation({ mutationFn: async () => createClaim(form), onSuccess: async c => { setForm({ ...form, bol: "", description: "", claimed: 0 }); await done(`${c.id} filed`); } });
  const decide = useMutation({ mutationFn: async (d: "Approved" | "Rejected" | "Paid") => decideClaim(review!.id, d, { approved, note }), onSuccess: async c => { setReview(null); await done(`${c.id} ${c.status.toLowerCase()}`); }, onError: e => toast.error(e.message) });
  const open = (c: Claim) => { setReview(c); setApproved(c.approved || c.claimed); setNote(""); };
  return <>
    <PageHeader title="Insurance Claims" crumbs={[{ label: "Finance" }, { label: "Claims" }]} />
    <form className="mb-6 grid max-w-3xl gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); file.mutate(); }}>
      <Field label="BOL number"><Input value={form.bol} onChange={e => setForm({ ...form, bol: e.target.value })} /></Field>
      <Field label="Type"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as Claim["type"] })}><option>Damage</option><option>Loss</option></select></Field>
      <Field label="What happened"><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></Field>
      <Field label="Amount claimed ($)"><Input type="number" min={0} step="0.01" value={form.claimed} onChange={e => setForm({ ...form, claimed: Number(e.target.value) })} /></Field>
      {file.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{file.error.message}</p>}
      <div className="sm:col-span-2"><Button type="submit" disabled={file.isPending}>File claim</Button></div>
    </form>
    <DataTable id="claims" data={claims.data ?? []} loading={claims.isLoading} columns={[
      { accessorKey: "id", header: "Claim" }, { accessorKey: "bol", header: "BOL" }, { accessorKey: "type", header: "Type" }, { accessorKey: "description", header: "Details" },
      { id: "claimed", header: "Claimed", accessorFn: c => `$${c.claimed.toFixed(2)}` }, { id: "approved", header: "Approved", accessorFn: c => `$${c.approved.toFixed(2)}` },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { id: "act", header: "Action", cell: ({ row: { original: c } }) => c.status === "Open" || c.status === "Approved" ? <Button size="sm" variant="outline" onClick={() => open(c)}>Review</Button> : null },
    ]} />
    {review && <section aria-label={`Review ${review.id}`} className="mt-4 grid max-w-3xl gap-3 border p-4 sm:grid-cols-2">
      <p className="font-medium sm:col-span-2">{review.id}: {review.description}</p>
      {review.status === "Open" && <><Field label="Approved amount ($)"><Input type="number" min={0} step="0.01" value={approved} onChange={e => setApproved(Number(e.target.value))} /></Field>
        <Field label="Reason (required to reject)"><Input value={note} onChange={e => setNote(e.target.value)} /></Field></>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        {review.status === "Open" ? <><Button disabled={decide.isPending} onClick={() => decide.mutate("Approved")}>Approve</Button><Button variant="destructive" disabled={decide.isPending} onClick={() => decide.mutate("Rejected")}>Reject</Button></> : <Button disabled={decide.isPending} onClick={() => decide.mutate("Paid")}>Mark paid</Button>}
        <Button variant="ghost" onClick={() => setReview(null)}>Close</Button>
      </div>
    </section>}
  </>;
}
