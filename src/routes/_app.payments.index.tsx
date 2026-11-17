import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { getPayments, type Payment } from "@/api/payments";

export const Route = createFileRoute("/_app/payments/")({
  head: () => ({ meta: [{ title: "Payment History – ShipMajor" }, { name: "description", content: "All collected payments." }, { property: "og:title", content: "Payment History – ShipMajor" }, { property: "og:description", content: "All collected payments." }] }),
  component: Page,
});

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["payments/"], queryFn: getPayments });
  const cols = useMemo<ColumnDef<Payment, any>[]>(() => [{ accessorKey: "id", header: "Receipt" }, { accessorKey: "date", header: "Date" }, { accessorKey: "bol", header: "BOL" }, { accessorKey: "amount", header: "Amount", cell: ({ getValue }) => `$${Number(getValue()).toLocaleString()}` }, { accessorKey: "type", header: "Method" }, { accessorKey: "port", header: "Port" }, { accessorKey: "user", header: "Collected by" }, { accessorKey: "deliveryId", header: "Delivery" }], []);
  return (
    <>
      <PageHeader title="Payment History" crumbs={[{ label: "Payments" }, { label: "Payment History" }]} />
      <DataTable id="payments/" data={data as Payment[] | undefined} columns={cols} loading={isLoading} filterColumns={["type", "port", "user"]} />
    </>
  );
}
