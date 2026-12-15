import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { findCargo } from "@/api/inventory";
import { warehouseStock } from "@/api/inventory";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/scanner")({ head: () => pageHead("Inventory Scanner", "Find cargo by BOL, receipt or tracking number."), component: ScannerPage });

function ScannerPage() {
  const [q, setQ] = useState("");
  const find = useMutation({ mutationFn: () => findCargo(q) });
  const stock = useQuery({ queryKey: ["warehouse-stock"], queryFn: warehouseStock });
  return <>
    <PageHeader title="Inventory Scanner" crumbs={[{ label: "Warehouse" }, { label: "Inventory Scanner" }]} />
    <form className="mb-2 flex max-w-xl gap-2" onSubmit={e => { e.preventDefault(); find.mutate(); }}>
      <Input autoFocus aria-label="BOL, receipt or tracking number" placeholder="Scan or type a BOL, receipt or tracking number" value={q} onChange={e => setQ(e.target.value)} />
      <Button type="submit" disabled={find.isPending}>Find</Button>
    </form>
    <p className="mb-4 text-sm text-muted-foreground">A USB or Bluetooth barcode scanner types the code and presses Enter, so it works in this box.</p>
    {find.error && <p role="alert" className="mb-4 text-destructive">{find.error.message}</p>}
    {find.data && (find.data.length === 0 ? <p className="mb-4">Nothing found for "{q.trim()}".</p> : <ul className="mb-6 max-w-3xl divide-y border">{find.data.map(f => <li key={`${f.kind}-${f.ref}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span><strong>{f.kind}</strong> {f.ref} · {f.status} · {f.where}</span><Link to={f.to as never} className="underline">Open</Link></li>)}</ul>)}
    <h2 className="mb-3 text-lg font-medium">In the warehouse now</h2>
    <DataTable id="warehouse-stock" data={stock.data ?? []} loading={stock.isLoading} filterColumns={["port"]} columns={[{ accessorKey: "bol", header: "BOL" }, { accessorKey: "customer", header: "Customer" }, { accessorKey: "port", header: "Port" }, { accessorKey: "location", header: "Location" }, { accessorKey: "pieces", header: "Pieces" }]} />
  </>;
}
