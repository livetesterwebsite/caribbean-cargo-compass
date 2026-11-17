import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { getPorts, type Port } from "@/api/ports";

export const Route = createFileRoute("/_app/ports")({
  head: () => ({ meta: [{ title: "Ports – ShipMajor" }, { name: "description", content: "Destination ports." }, { property: "og:title", content: "Ports – ShipMajor" }, { property: "og:description", content: "Destination ports." }] }),
  component: Page,
});

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["ports"], queryFn: getPorts });
  const cols = useMemo<ColumnDef<Port, any>[]>(() => [{ accessorKey: "code", header: "Code" }, { accessorKey: "name", header: "Name" }, { accessorKey: "country", header: "Country" }], []);
  return (
    <>
      <PageHeader title="Ports" crumbs={[{ label: "Administration" }, { label: "Ports" }]} />
      <DataTable id="ports" data={data as Port[] | undefined} columns={cols} loading={isLoading} filterColumns={["country"]} />
    </>
  );
}
