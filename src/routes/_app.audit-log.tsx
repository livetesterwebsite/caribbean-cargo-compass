import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getAudit } from "@/api/audit";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/audit-log")({ head: () => pageHead("Audit Log", "Who changed what, and when."), component: AuditPage });

function AuditPage() {
  const log = useQuery({ queryKey: ["audit"], queryFn: getAudit });
  return <>
    <PageHeader title="Audit Log" crumbs={[{ label: "Administration" }, { label: "Audit Log" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">Entries cannot be edited or deleted. Users show as "Staff" or a role until real sign-in exists. The log starts empty in this prototype and clears when the app reloads.</p>
    <DataTable id="audit" data={log.data ?? []} loading={log.isLoading} filterColumns={["action", "user"]} columns={[
      { id: "at", header: "When", accessorFn: e => new Date(e.at).toLocaleString() }, { accessorKey: "user", header: "User" }, { accessorKey: "action", header: "Action" }, { accessorKey: "subject", header: "Subject" }, { accessorKey: "detail", header: "Detail" },
    ]} />
  </>;
}
