import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { getCompanies, type Company } from "@/api/platform";

export const Route = createFileRoute("/_app/companies")({
  head: () => ({ meta: [{ title: "Companies – ShipMajor" }, { name: "description", content: "Tenant shipping companies." }, { property: "og:title", content: "Companies – ShipMajor" }, { property: "og:description", content: "Tenant shipping companies." }] }),
  component: Page,
});

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const cols = useMemo<ColumnDef<Company, any>[]>(() => [{ accessorKey: "name", header: "Company" }, { accessorKey: "plan", header: "Plan" }, { accessorKey: "usage", header: "Usage", cell: ({ getValue }) => `${getValue()}%` }, { accessorKey: "orders", header: "Orders" }, { accessorKey: "ports", header: "Ports", cell: ({ getValue }) => (getValue() as string[]).join(", ") }, { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> }], []);
  return (
    <>
      <PageHeader title="Companies" crumbs={[{ label: "Platform" }, { label: "Companies" }]} />
      <DataTable id="companies" data={data as Company[] | undefined} columns={cols} loading={isLoading} filterColumns={["plan", "status"]} />
    </>
  );
}
