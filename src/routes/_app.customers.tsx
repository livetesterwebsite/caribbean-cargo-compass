import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { getCustomers, type Customer } from "@/api/customers";

export const Route = createFileRoute("/_app/customers")({
  head: () => ({ meta: [{ title: "Customers – ShipMajor" }, { name: "description", content: "Customer directory." }, { property: "og:title", content: "Customers – ShipMajor" }, { property: "og:description", content: "Customer directory." }] }),
  component: Page,
});

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["customers"], queryFn: getCustomers });
  const cols = useMemo<ColumnDef<Customer, any>[]>(() => [{ accessorKey: "code", header: "Code" }, { accessorKey: "name", header: "Name" }, { accessorKey: "phone", header: "Phone" }, { accessorKey: "email", header: "Email" }, { accessorKey: "city", header: "City" }, { accessorKey: "country", header: "Country" }, { accessorKey: "addresses", header: "Addresses" }, { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> }], []);
  return (
    <>
      <PageHeader title="Customers" crumbs={[{ label: "Directory" }, { label: "Customers" }]} />
      <DataTable id="customers" data={data as Customer[] | undefined} columns={cols} loading={isLoading} filterColumns={["status", "country"]} />
    </>
  );
}
