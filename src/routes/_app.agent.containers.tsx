import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { confirmArrival, getSharedCargo, getSharedContainers } from "@/api/agent-portal";
import { PORTAL_AGENT } from "@/api/agents";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/lib/csv";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/agent/containers")({ head: () => pageHead("Containers shared with me", "Containers your shipping company has shared with you."), component: AgentContainersPage });

function AgentContainersPage() {
  const cache = useQueryClient();
  const list = useQuery({ queryKey: ["agent-containers"], queryFn: () => getSharedContainers(PORTAL_AGENT) });
  const [openId, setOpenId] = useState("");
  const [note, setNote] = useState("");
  const open = list.data?.find(c => c.id === openId);
  const cargo = useQuery({ queryKey: ["agent-cargo", openId], queryFn: () => getSharedCargo(PORTAL_AGENT, openId), enabled: !!openId });
  const confirm = useMutation({ mutationFn: () => confirmArrival(PORTAL_AGENT, openId, note), onSuccess: async () => { setNote(""); await cache.invalidateQueries(); toast.success("Arrival confirmed"); }, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="Containers shared with me" crumbs={[{ label: "Agent" }, { label: "Containers" }]} />
    <p className="mb-4 text-sm text-muted-foreground">Signed in as {PORTAL_AGENT}. You see cargo details only, never charges or payments.</p>
    <DataTable id="agent-containers" data={list.data ?? []} loading={list.isLoading} filterColumns={["status"]} columns={[
      { accessorKey: "number", header: "Container" }, { accessorKey: "port", header: "Port" }, { accessorKey: "vessel", header: "Vessel" }, { accessorKey: "eta", header: "ETA" },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> }, { accessorKey: "bols", header: "BOLs" }, { id: "cu", header: "Cubic ft", accessorFn: c => c.cubicFeet },
      { id: "haz", header: "Hazardous", accessorFn: c => c.hazardous ? "YES" : "No" },
      { id: "act", header: "", cell: ({ row: { original: c } }) => <Button size="sm" variant="outline" onClick={() => { setOpenId(c.id); setNote(""); }}>Open</Button> },
    ]} />
    {open && <section aria-label={`Container ${open.number}`} className="mt-4 space-y-3 border p-4 text-sm">
      <h2 className="text-lg font-medium">{open.number} to {open.port}</h2>
      {cargo.data && <><div className="overflow-x-auto"><table className="w-full"><thead><tr className="text-left">{["BOL", "Shipper", "Consignee", "Phone", "Pieces", "Weight lb", "Hazardous", "Customs"].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>
        {cargo.data.map(r => <tr key={r.bol} className="border-t"><td className="p-2">{r.bol}</td><td className="p-2">{r.shipper}</td><td className="p-2">{r.consignee}</td><td className="p-2">{r.consigneePhone}</td><td className="p-2">{r.pieces}</td><td className="p-2">{r.weightLb}</td><td className="p-2">{r.hazardous ? "YES" : "No"}</td><td className="p-2">{r.customsHold ? "ON HOLD" : "OK"}</td></tr>)}</tbody></table></div>
        <Button size="sm" variant="outline" onClick={() => downloadCsv(`${open.number}-cargo.csv`, [["BOL", "Shipper", "Consignee", "Phone", "Pieces", "Weight lb", "Hazardous", "Customs hold"], ...cargo.data!.map(r => [r.bol, r.shipper, r.consignee, r.consigneePhone, r.pieces, r.weightLb, r.hazardous ? "YES" : "No", r.customsHold ? "YES" : "No"])])}>Download cargo list (CSV)</Button></>}
      {open.arrival ? <p>Arrival confirmed by {open.arrival.agent} on {new Date(open.arrival.at).toLocaleString()}{open.arrival.note ? `: ${open.arrival.note}` : ""}.</p> : open.status === "Shipped" ? <div className="flex flex-wrap items-end gap-2"><Field label="Note (optional)"><Input value={note} onChange={e => setNote(e.target.value)} /></Field><Button disabled={confirm.isPending} onClick={() => confirm.mutate()}>Confirm arrival</Button></div> : <p className="text-muted-foreground">Arrival can be confirmed once the container has shipped.</p>}
      <Button size="sm" variant="ghost" onClick={() => setOpenId("")}>Close</Button>
    </section>}
  </>;
}
