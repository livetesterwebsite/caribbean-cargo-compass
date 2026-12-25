import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAllAgentDocuments, reviewDocument } from "@/api/agent-portal";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/agent-documents")({ head: () => pageHead("Agent Documents", "Documents uploaded by destination agents."), component: AgentDocumentsPage });

function AgentDocumentsPage() {
  const cache = useQueryClient();
  const docs = useQuery({ queryKey: ["all-agent-docs"], queryFn: getAllAgentDocuments });
  const review = useMutation({ mutationFn: async (id: string) => reviewDocument(id, "Staff"), onSuccess: async () => { await cache.invalidateQueries(); toast.success("Marked as reviewed"); }, onError: (e: Error) => toast.error(e.message) });
  return <>
    <PageHeader title="Agent Documents" crumbs={[{ label: "Manifest" }, { label: "Agent Documents" }]} />
    <DataTable id="all-agent-docs" data={docs.data ?? []} loading={docs.isLoading} filterColumns={["status", "type", "agent"]} columns={[
      { accessorKey: "id", header: "Document" }, { accessorKey: "agent", header: "Agent" }, { accessorKey: "container", header: "Container" }, { id: "bol", header: "BOL", accessorFn: d => d.bol || "Whole container" }, { accessorKey: "type", header: "Type" }, { accessorKey: "note", header: "Note" },
      { id: "file", header: "File", cell: ({ row: { original: d } }) => <a className="underline" href={d.data} download={d.name}>{d.name}</a> },
      { id: "at", header: "Uploaded", accessorFn: d => new Date(d.uploadedAt).toLocaleString() }, { accessorKey: "status", header: "Status" },
      { id: "act", header: "", cell: ({ row: { original: d } }) => d.status === "Uploaded" ? <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate(d.id)}>Mark reviewed</Button> : null },
    ]} />
  </>;
}
