import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { shareContainer, unshareContainer } from "@/api/agent-portal";
import { getAgents } from "@/api/agents";
import { getContainers } from "@/api/operations";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/sharing")({ head: () => pageHead("Share with Agents", "Choose which destination agent can see each container."), component: SharingPage });

function SharingPage() {
  const cache = useQueryClient();
  const containers = useQuery({ queryKey: ["containers"], queryFn: getContainers });
  const agents = useQuery({ queryKey: ["agents"], queryFn: getAgents });
  const [pick, setPick] = useState<Record<string, string>>({});
  const refresh = () => cache.invalidateQueries();
  const share = useMutation({ mutationFn: async (v: { id: string; agent: string }) => shareContainer(v.id, v.agent), onSuccess: async () => { await refresh(); toast.success("Shared"); }, onError: (e: Error) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: async (v: { id: string; agent: string }) => unshareContainer(v.id, v.agent), onSuccess: async () => { await refresh(); toast.success("Unshared"); }, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="Share with Agents" crumbs={[{ label: "Manifest" }, { label: "Share with Agents" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">An agent sees only the containers shared with them, and only cargo details (no charges). Only agents who cover the container's port can be chosen.</p>
    <DataTable id="sharing" data={containers.data ?? []} loading={containers.isLoading} filterColumns={["status", "port"]} columns={[
      { accessorKey: "number", header: "Container" }, { accessorKey: "port", header: "Port" }, { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { id: "shared", header: "Shared with", cell: ({ row: { original: c } }) => <div className="flex flex-wrap gap-1">{c.sharedWith?.length ? c.sharedWith.map(n => <span key={n} className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs">{n}<button type="button" aria-label={`Unshare ${c.number} from ${n}`} className="underline" onClick={() => remove.mutate({ id: c.id, agent: n })}>remove</button></span>) : "No one"}</div> },
      { id: "add", header: "Share with", cell: ({ row: { original: c } }) => { const options = agents.data?.filter(a => a.active && a.ports.includes(c.port) && !c.sharedWith?.includes(a.name)) ?? []; return options.length ? <div className="flex gap-1"><select aria-label={`Agent for ${c.number}`} className="h-8 rounded-md border bg-card px-2 text-sm" value={pick[c.id] ?? ""} onChange={e => setPick({ ...pick, [c.id]: e.target.value })}><option value="">Choose…</option>{options.map(a => <option key={a.id}>{a.name}</option>)}</select><Button size="sm" variant="outline" disabled={!pick[c.id] || share.isPending} onClick={() => share.mutate({ id: c.id, agent: pick[c.id]! })}>Share</Button></div> : <span className="text-xs text-muted-foreground">No agent available for {c.port}</span>; } },
    ]} />
  </>;
}
