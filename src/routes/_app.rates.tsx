import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bookQuote, createQuote, getQuotes, getRateCards, updateRateCard, type Quote, type QuoteInput, type QuoteItem } from "@/api/rates";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/rates")({ head: () => pageHead("Rates & Quotes", "Rate cards by destination, quotes and booking from a quote."), component: RatesPage });
const money = (n: number) => `$${n.toFixed(2)}`;
const blank: QuoteItem = { qty: 1, commodity: "", weight: 0, cubicFeet: 0 };
const rateFields = [["perCubicFoot", "$ per cu ft"], ["minPerItem", "Min per item"], ["handling", "Handling"], ["pickupFee", "Pickup fee"], ["insurancePct", "Insurance %"]] as const;

function RatesPage() {
  const cache = useQueryClient();
  const cards = useQuery({ queryKey: ["rate-cards"], queryFn: getRateCards });
  const quotes = useQuery({ queryKey: ["quotes"], queryFn: getQuotes });
  const [form, setForm] = useState<QuoteInput>({ port: "", pickup: false, declaredValue: 0, items: [blank] });
  const [booking, setBooking] = useState<Quote | null>(null);
  const [who, setWho] = useState({ shipper: "", shipperPhone: "", consignee: "", consigneePhone: "" });
  const refresh = () => cache.invalidateQueries();
  const quote = useMutation({ mutationFn: async (v: QuoteInput) => createQuote(v), onSuccess: async q => { await refresh(); toast.success(`${q.id}: ${money(q.total)}`); } });
  const book = useMutation({ mutationFn: async () => bookQuote(booking!.id, who), onSuccess: async o => { setBooking(null); await refresh(); toast.success(`${o.bol} created`); }, onError: e => toast.error(e.message) });
  const rate = useMutation({ mutationFn: async (v: { port: string; key: string; value: number }) => updateRateCard(v.port, { [v.key]: v.value }), onSuccess: refresh, onError: e => toast.error(e.message) });
  const setItem = (n: number, patch: Partial<QuoteItem>) => setForm(f => ({ ...f, items: f.items.map((it, i) => i === n ? { ...it, ...patch } : it) }));
  const num = (v: string) => v === "" ? 0 : Number(v);

  return <>
    <PageHeader title="Rates & Quotes" crumbs={[{ label: "Finance" }, { label: "Rates & Quotes" }]} />
    <form className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); quote.mutate(form); }}>
      <Field label="Destination port"><select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={form.port} onChange={e => setForm({ ...form, port: e.target.value })}><option value="">Select…</option>{cards.data?.map(c => <option key={c.port}>{c.port}</option>)}</select></Field>
      <Field label="Declared value for insurance ($)"><Input type="number" min={0} value={form.declaredValue} onChange={e => setForm({ ...form, declaredValue: num(e.target.value) })} /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.pickup} onChange={e => setForm({ ...form, pickup: e.target.checked })} />Include pickup</label>
      {form.items.map((it, i) => <div key={i} className="grid gap-3 sm:col-span-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
        <Field label="Item"><Input value={it.commodity} onChange={e => setItem(i, { commodity: e.target.value })} /></Field>
        <Field label="Qty"><Input type="number" min={1} value={it.qty} onChange={e => setItem(i, { qty: num(e.target.value) })} /></Field>
        <Field label="Cubic ft each"><Input type="number" min={0} step="0.1" value={it.cubicFeet} onChange={e => setItem(i, { cubicFeet: num(e.target.value) })} /></Field>
        <Field label="Weight lb each"><Input type="number" min={0} value={it.weight} onChange={e => setItem(i, { weight: num(e.target.value) })} /></Field>
        <Button type="button" variant="ghost" disabled={form.items.length === 1} onClick={() => setForm({ ...form, items: form.items.filter((_, n) => n !== i) })}>Remove</Button>
      </div>)}
      {quote.error && <p role="alert" className="text-sm text-destructive sm:col-span-3">{quote.error.message}</p>}
      <div className="flex gap-2 sm:col-span-3"><Button type="button" variant="outline" onClick={() => setForm({ ...form, items: [...form.items, blank] })}>Add item</Button><Button type="submit" disabled={quote.isPending}>Get quote</Button></div>
    </form>

    <h2 className="mb-3 text-lg font-medium">Quotes</h2>
    <DataTable id="quotes" data={quotes.data ?? []} loading={quotes.isLoading} columns={[
      { accessorKey: "id", header: "Quote" }, { accessorKey: "port", header: "Port" }, { accessorKey: "created", header: "Created" }, { accessorKey: "validUntil", header: "Valid until" },
      { id: "lines", header: "Charges", accessorFn: q => q.lines.map(l => `${l.label} ${money(l.amount)}`).join(", ") },
      { id: "total", header: "Total", accessorFn: q => money(q.total) },
      { id: "action", header: "Booking", cell: ({ row: { original: q } }) => q.bookedAs ? <Link to="/orders" className="underline">{q.bookedAs}</Link> : <Button size="sm" onClick={() => setBooking(q)}>Book</Button> },
    ]} />
    {booking && <form className="mt-4 grid max-w-3xl gap-3 border p-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); book.mutate(); }}>
      <p className="font-medium sm:col-span-2">Book {booking.id} ({money(booking.total)})</p>
      {(["shipper", "shipperPhone", "consignee", "consigneePhone"] as const).map(k => <Field key={k} label={k === "shipper" ? "Shipper" : k === "consignee" ? "Consignee" : k === "shipperPhone" ? "Shipper phone" : "Consignee phone"}><Input value={who[k]} onChange={e => setWho({ ...who, [k]: e.target.value })} /></Field>)}
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={book.isPending}>Create BOL</Button><Button type="button" variant="ghost" onClick={() => setBooking(null)}>Close</Button></div>
    </form>}

    <h2 className="mb-3 mt-8 text-lg font-medium">Rate cards</h2>
    <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Port</th>{rateFields.map(([, label]) => <th key={label} className="p-2">{label}</th>)}</tr></thead><tbody>
      {cards.data?.map(c => <tr key={c.port} className="border-t"><td className="p-2">{c.port}</td>{rateFields.map(([key, label]) => <td key={key} className="p-2"><Input aria-label={`${c.port} ${label}`} className="w-24" type="number" min={0} step="0.01" defaultValue={c[key]} onBlur={e => { const v = num(e.target.value); if (v !== c[key]) rate.mutate({ port: c.port, key, value: v }); }} /></td>)}</tr>)}
    </tbody></table></div>
  </>;
}
