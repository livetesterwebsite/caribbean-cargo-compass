import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { createDelivery, getDeliveries, setDeliveryStatus, totalOf, type Delivery, type DeliveryInput } from "@/api/deliveries";
import { availableOf, getEmptyItems, isLow } from "@/api/empties";
import { DataTable } from "./DataTable";
import { PageHeader } from "./PageHeader";
import { Field } from "./Section";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const blankItem = { description: "", qty: 1, price: 0 };
// A cloned delivery waits here until the new-delivery form opens.
let draft: DeliveryInput | null = null;

export function DeliveriesPage({ create = false }: { create?: boolean }) {
  return <>
    <PageHeader title={create ? "New Delivery" : "Deliveries"} crumbs={[{ label: "Operations" }, { label: "Deliveries" }]} actions={<Button asChild variant={create ? "outline" : "default"}><Link to={create ? "/deliveries" : "/deliveries/new"}>{create ? "Delivery list" : "New delivery"}</Link></Button>} />
    {create ? <DeliveryForm /> : <DeliveryList />}
  </>;
}

function DeliveryList() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const query = useQuery({ queryKey: ["deliveries"], queryFn: getDeliveries });
  const [cancelId, setCancelId] = useState("");
  const change = useMutation({ mutationFn: async (v: { id: string; status: "Completed" | "Canceled" }) => setDeliveryStatus(v.id, v.status), onSuccess: async d => { setCancelId(""); await cache.invalidateQueries(); toast.success(`${d.bol} ${d.status.toLowerCase()}`); }, onError: e => toast.error(e.message) });
  const columns: ColumnDef<Delivery>[] = [
    { accessorKey: "bol", header: "Delivery BOL" }, { accessorKey: "consignee", header: "Consignee" }, { accessorKey: "address", header: "Address" }, { accessorKey: "date", header: "Date" },
    { id: "items", header: "Items", accessorFn: d => d.items.map(i => `${i.qty} × ${i.description}`).join(", ") },
    { accessorKey: "instructions", header: "Instructions" },
    { id: "total", header: "Total", accessorFn: d => `$${totalOf(d).toFixed(2)}` },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "Actions", cell: ({ row: { original: d } }) => <div className="flex gap-2">
      {d.status === "Scheduled" && (cancelId === d.id ? <>
        <Button size="sm" variant="destructive" disabled={change.isPending} onClick={() => change.mutate({ id: d.id, status: "Canceled" })}>Confirm cancel (permanent)</Button>
        <Button size="sm" variant="ghost" onClick={() => setCancelId("")}>Keep</Button>
      </> : <>
        <Button size="sm" disabled={change.isPending} onClick={() => change.mutate({ id: d.id, status: "Completed" })}>Complete</Button>
        <Button size="sm" variant="ghost" onClick={() => setCancelId(d.id)}>Cancel</Button>
      </>)}
      <Button size="sm" variant="outline" onClick={() => { draft = d; navigate({ to: "/deliveries/new" }); }}>Clone</Button>
    </div> },
  ];
  const empties = useQuery({ queryKey: ["empties"], queryFn: getEmptyItems });
  const low = empties.data?.filter(isLow) ?? [];
  if (query.isError) return <p role="alert">Deliveries could not be loaded.</p>;
  return <>{low.length > 0 && <p role="alert" className="mb-3 font-medium text-destructive">Low stock: {low.map(i => `${i.name} (${availableOf(i)} left)`).join(", ")}</p>}<DataTable id="deliveries" data={query.data ?? []} columns={columns} loading={query.isLoading} filterColumns={["status"]} /></>;
}

function DeliveryForm() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [form, setForm] = useState<DeliveryInput>(() => {
    const d = draft;
    // Copy only the input fields: a clone gets its own BOL number, status and date.
    return { consignee: d?.consignee ?? "", phone: d?.phone ?? "", address: d?.address ?? "", date: "", instructions: d?.instructions ?? "", items: d?.items.map(i => ({ ...i })) ?? [blankItem], dropOffFee: d?.dropOffFee ?? 0, discount: d?.discount ?? 0 };
  });
  const catalog = useQuery({ queryKey: ["empties"], queryFn: getEmptyItems });
  const set = (patch: Partial<DeliveryInput>) => setForm(f => ({ ...f, ...patch }));
  const setItem = (index: number, patch: object) => set({ items: form.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const save = useMutation({ mutationFn: async (v: DeliveryInput) => createDelivery(v), onSuccess: async d => { draft = null; await cache.invalidateQueries(); toast.success(`${d.bol} scheduled`); navigate({ to: "/deliveries" }); } });
  const text = (label: string, key: "consignee" | "phone" | "address" | "date" | "instructions", type = "text") => <Field label={label}><Input type={type} value={form[key]} onChange={e => set({ [key]: e.target.value })} /></Field>;

  return <form className="grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate(form); }}>
    {text("Consignee", "consignee")}{text("Phone", "phone", "tel")}{text("Delivery address", "address")}{text("Delivery date", "date", "date")}{text("Instructions", "instructions")}
    <div className="space-y-3 sm:col-span-2">
      {form.items.map((item, i) => <div key={i} className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <Field label="Item"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={item.itemId ?? ""} onChange={e => { const c = catalog.data?.find(x => x.id === e.target.value); setItem(i, c ? { itemId: c.id, description: c.name, price: c.price } : { itemId: undefined, description: "", price: 0 }); }}><option value="">Other (type below)</option>{catalog.data?.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name} ({availableOf(c)} available)</option>)}</select>{!item.itemId && <Input aria-label="Item description" value={item.description} onChange={e => setItem(i, { description: e.target.value })} />}</Field>
        <Field label="Quantity"><Input type="number" min={1} value={item.qty} onChange={e => setItem(i, { qty: Number(e.target.value) })} /></Field>
        <Field label="Unit price ($)"><Input type="number" min={0} step="0.01" readOnly={!!item.itemId} value={item.price} onChange={e => setItem(i, { price: Number(e.target.value) })} /></Field>
        <Button type="button" variant="ghost" disabled={form.items.length === 1} onClick={() => set({ items: form.items.filter((_, n) => n !== i) })}>Remove</Button>
      </div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => set({ items: [...form.items, blankItem] })}>Add item</Button>
    </div>
    <Field label="Drop-off fee ($)"><Input type="number" min={0} step="0.01" value={form.dropOffFee} onChange={e => set({ dropOffFee: Number(e.target.value) })} /></Field>
    <Field label="Discount ($)"><Input type="number" min={0} step="0.01" value={form.discount} onChange={e => set({ discount: Number(e.target.value) })} /></Field>
    <p className="font-semibold sm:col-span-2">Total: ${totalOf(form).toFixed(2)}</p>
    {save.error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{save.error.message}</p>}
    <div className="sm:col-span-2"><Button type="submit" disabled={save.isPending}>Schedule delivery</Button></div>
  </form>;
}
