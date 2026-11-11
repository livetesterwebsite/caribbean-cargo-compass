import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { LayoutGrid, List, Package, Plus, Printer, Tag } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrders, type Order } from "@/api/orders";
import { ORDER_STATUSES } from "@/mocks/data";
import { t } from "@/i18n/en";

export const Route = createFileRoute("/_app/orders/")({
  head: () => ({ meta: [{ title: "Scheduled Orders – ShipMajor" }, { name: "description", content: "All scheduled pickups and bills of lading." }, { property: "og:title", content: "Scheduled Orders – ShipMajor" }, { property: "og:description", content: "All scheduled pickups and BOLs." }] }),
  component: OrdersPage,
});

const NA = () => <span className="italic text-muted-foreground">{t.common.notAssigned}</span>;
const Thumb = () => <span className="grid h-9 w-9 place-items-center rounded-md bg-brand-info-tint text-brand-info"><Package className="h-4 w-4" /></span>;

function OrdersPage() {
  const nav = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const [status, setStatus] = useState<string | null>(null);
  const [view, setView] = useState<"table" | "grid">("table");
  const rows = useMemo(() => (data ?? []).filter((o) => !status || o.status === status), [data, status]);
  const cols = useMemo<ColumnDef<Order, any>[]>(() => [
    { id: "thumb", header: "Cargo", enableSorting: false, cell: () => <Thumb /> },
    { accessorKey: "bol", header: "BOL", cell: ({ row }) => <Link to="/orders/$id" params={{ id: row.original.id }} className="font-medium text-primary hover:underline">{row.original.bol}</Link> },
    { accessorKey: "shipper", header: "Shipper" },
    { accessorKey: "shipperPhone", header: "Phone" },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: "city", header: "City" },
    { accessorKey: "shipDate", header: "Ship date", cell: ({ getValue }) => getValue() ?? <NA /> },
    { accessorKey: "container", header: "Container", cell: ({ getValue }) => getValue() ?? <NA /> },
    { accessorKey: "consignee", header: "Consignee" },
    { accessorKey: "port", header: "Port" },
    { accessorKey: "agent", header: "Agent", cell: ({ getValue }) => getValue() ?? <NA /> },
    { accessorKey: "deliveryType", header: "Delivery type" },
  ], []);
  const bulk = (r: Order[]) => <>
    <Button size="sm" variant="info" onClick={() => toast.success(`Printing ${r.length} BOLs`)}><Printer />Print BOLs</Button>
    <Button size="sm" variant="outline" onClick={() => toast.success(`Printing ${r.length} labels`)}><Tag />Print Labels</Button>
  </>;
  return (
    <>
      <PageHeader title="Scheduled Orders" crumbs={[{ label: "Requests & Orders" }, { label: "Scheduled Orders" }]}
        actions={<>
          <div className="flex rounded-md border" role="group" aria-label="View">
            <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" aria-label="Table view" aria-pressed={view === "table"} onClick={() => setView("table")}><List /></Button>
            <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" aria-label="Card view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid /></Button>
          </div>
          <Button asChild><Link to="/orders/$id" params={{ id: "new" }}><Plus />New Order</Link></Button>
        </>} />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {[null, ...ORDER_STATUSES].map((s) => (
          <button key={s ?? "all"} aria-pressed={status === s} onClick={() => setStatus(s)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${status === s ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary"}`}>
            {s ?? "All"} <span className="opacity-70">({(data ?? []).filter((o) => !s || o.status === s).length})</span>
          </button>
        ))}
      </div>
      {view === "table" ? (
        <DataTable id="orders" data={rows} columns={cols} loading={isLoading} filterColumns={["port", "deliveryType"]} bulkActions={bulk} onRowClick={(o) => nav({ to: "/orders/$id", params: { id: o.id } })} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {isLoading ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />) : rows.slice(0, 40).map((o) => (
            <Link key={o.id} to="/orders/$id" params={{ id: o.id }} className="card-soft block p-4 transition-shadow hover:ring-2 hover:ring-primary">
              <div className="mb-2 flex items-center justify-between gap-2"><span className="font-semibold text-primary">{o.bol}</span><StatusBadge status={o.status} /></div>
              <div className="text-sm">{o.shipper} → {o.consignee}</div>
              <div className="mt-2 text-xs text-muted-foreground">{o.port} · {o.deliveryType}</div>
              <div className="text-xs text-muted-foreground">Container: {o.container ?? t.common.notAssigned}</div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
