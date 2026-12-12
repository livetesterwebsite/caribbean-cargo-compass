import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addEmptyItem, adjustStock, availableOf, getEmptyItems, isLow, updateEmptyItem, type EmptyItem } from "@/api/empties";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/deliveries/empties")({ head: () => pageHead("Empties & Stock", "Price list and stock for empty barrels, bins and boxes."), component: EmptiesPage });

function EmptiesPage() {
  const cache = useQueryClient();
  const items = useQuery({ queryKey: ["empties"], queryFn: getEmptyItems });
  const [form, setForm] = useState({ name: "", price: 0, stock: 0, lowAt: 5 });
  const [adjust, setAdjust] = useState({ id: "", change: 0, reason: "" });
  const refresh = () => cache.invalidateQueries();
  const fail = (e: Error) => { toast.error(e.message); refresh(); };
  const add = useMutation({ mutationFn: async () => addEmptyItem(form), onSuccess: async () => { setForm({ name: "", price: 0, stock: 0, lowAt: 5 }); await refresh(); toast.success("Item added"); } });
  const edit = useMutation({ mutationFn: async (v: { id: string; patch: Partial<Pick<EmptyItem, "price" | "lowAt" | "active">> }) => updateEmptyItem(v.id, v.patch), onSuccess: refresh, onError: fail });
  const stock = useMutation({ mutationFn: async () => adjustStock(adjust.id, adjust.change, adjust.reason), onSuccess: async () => { setAdjust({ id: "", change: 0, reason: "" }); await refresh(); toast.success("Stock updated"); } });
  const low = items.data?.filter(isLow) ?? [];
  return <>
    <PageHeader title="Empties & Stock" crumbs={[{ label: "Deliveries" }, { label: "Empties & Stock" }]} />
    {low.length > 0 && <p role="alert" className="mb-4 font-medium text-destructive">Low stock: {low.map(i => i.name).join(", ")}</p>}
    <DataTable id="empties" data={items.data ?? []} loading={items.isLoading} columns={[
      { accessorKey: "name", header: "Item" },
      { id: "price", header: "Price ($)", cell: ({ row: { original: i } }) => <Input aria-label={`${i.name} price`} className="w-24" type="number" min={0} step="0.01" defaultValue={i.price} onBlur={e => { const v = Number(e.target.value); if (v !== i.price) edit.mutate({ id: i.id, patch: { price: v } }); }} /> },
      { accessorKey: "stock", header: "In stock" }, { accessorKey: "reserved", header: "Reserved" }, { id: "avail", header: "Available", accessorFn: i => availableOf(i) },
      { id: "low", header: "Alert at", cell: ({ row: { original: i } }) => <Input aria-label={`${i.name} alert level`} className="w-20" type="number" min={0} defaultValue={i.lowAt} onBlur={e => { const v = Number(e.target.value); if (v !== i.lowAt) edit.mutate({ id: i.id, patch: { lowAt: v } }); }} /> },
      { id: "state", header: "Status", accessorFn: i => !i.active ? "Hidden" : isLow(i) ? "Low stock" : "OK" },
      { id: "act", header: "Actions", cell: ({ row: { original: i } }) => <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => setAdjust({ id: i.id, change: 0, reason: "" })}>Adjust stock</Button><Button size="sm" variant="ghost" onClick={() => edit.mutate({ id: i.id, patch: { active: !i.active } })}>{i.active ? "Hide" : "Show"}</Button></div> },
    ]} />
    {adjust.id && <form className="mt-4 grid max-w-3xl gap-3 border p-4 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); stock.mutate(); }}>
      <Field label="Change (+ received, − lost or used)"><Input type="number" value={adjust.change} onChange={e => setAdjust({ ...adjust, change: Number(e.target.value) })} /></Field>
      <Field label="Reason"><Input value={adjust.reason} onChange={e => setAdjust({ ...adjust, reason: e.target.value })} /></Field>
      <div className="flex items-end gap-2"><Button type="submit" disabled={stock.isPending}>Save</Button><Button type="button" variant="ghost" onClick={() => setAdjust({ id: "", change: 0, reason: "" })}>Close</Button></div>
      {stock.error && <p role="alert" className="text-sm text-destructive sm:col-span-3">{stock.error.message}</p>}
    </form>}
    <h2 className="mb-3 mt-8 text-lg font-medium">Add an item</h2>
    <form className="grid max-w-3xl gap-3 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
      <Field label="Name"><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Price ($)"><Input type="number" min={0} step="0.01" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} /></Field>
      <Field label="Starting stock"><Input type="number" min={0} value={form.stock} onChange={e => setForm({ ...form, stock: Number(e.target.value) })} /></Field>
      <Field label="Low-stock alert at"><Input type="number" min={0} value={form.lowAt} onChange={e => setForm({ ...form, lowAt: Number(e.target.value) })} /></Field>
      {add.error && <p role="alert" className="text-sm text-destructive sm:col-span-4">{add.error.message}</p>}
      <div className="sm:col-span-4"><Button type="submit" disabled={add.isPending}>Add item</Button></div>
    </form>
  </>;
}
