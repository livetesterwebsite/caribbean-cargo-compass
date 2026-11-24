import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Mail, MessageCircle, Link2, Printer } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable } from "@/components/app/DataTable";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { InvoiceDetail } from "@/components/app/InvoiceDetail";
import { aging, getInvoices, type Invoice } from "@/api/invoices";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/invoices")({ head: () => pageHead("Invoices", "Customer invoices, balances and receivables aging."), component: Page });
const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Page() {
  const { data, isLoading } = useQuery({ queryKey: ["invoices"], queryFn: getInvoices });
  const [open, setOpen] = useState<Invoice | null>(null);
  const a = useMemo(() => aging(data ?? []), [data]);
  const cols = useMemo<ColumnDef<Invoice, any>[]>(() => [
    { accessorKey: "id", header: "Invoice" }, { accessorKey: "bol", header: "BOL" }, { accessorKey: "customer", header: "Customer" },
    { accessorKey: "issued", header: "Issued" }, { accessorKey: "due", header: "Due" },
    { accessorKey: "total", header: "Total", cell: ({ getValue }) => money(getValue()) },
    { accessorKey: "balance", header: "Balance", cell: ({ getValue }) => money(getValue()) },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ], []);
  const buckets: [string, number, string][] = [["Current", a.current, "border-brand-success"], ["1–30 days", a.d30, "border-brand-warning"], ["31–60 days", a.d60, "border-brand-warning"], ["60+ days", a.d90, "border-brand-danger"]];
  return <>
    <PageHeader title="Invoices" crumbs={[{ label: "Finance" }, { label: "Invoices" }]} description="Click an invoice to see its lines and send it to the customer." />
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {buckets.map(([l, v, c]) => <div key={l} className={`card-soft border-l-4 p-4 ${c}`}><p className="text-xs text-muted-foreground">{l}</p>{isLoading ? <Skeleton className="mt-2 h-7 w-24" /> : <p className="mt-1 text-xl font-semibold">{money(v)}</p>}</div>)}
    </div>
    <DataTable id="invoices" data={data} columns={cols} loading={isLoading} filterColumns={["status"]} onRowClick={setOpen} />
    <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">{open && <InvoiceDetail inv={open} />}</SheetContent>
    </Sheet>
  </>;
}

