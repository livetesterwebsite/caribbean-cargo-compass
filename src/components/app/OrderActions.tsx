import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cancelOrder, cloneOrder, getOrder, markPickedUp, updateOrder, type Order } from "@/api/orders";
import { setCollect } from "@/api/fees";
import { setCustoms } from "@/api/compliance";
import { ContractAccept } from "./ContractAccept";
import { useAppState } from "@/lib/app-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export async function addPhotos(id: string, files: File[]) {
  if (files.some(f => !f.type.startsWith("image/") || f.size > 10_000_000)) throw new Error("Use images up to 10 MB.");
  const added = await Promise.all(files.map(f => new Promise<{ name: string; dataUrl: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: f.name, dataUrl: String(reader.result) });
    reader.onerror = () => reject(new Error("Could not read the photo."));
    reader.readAsDataURL(f);
  })));
  const order = await getOrder(id);
  await updateOrder(id, { photos: [...(order?.photos ?? []), ...added] });
  return added.length;
}

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function print(title: string, body: string) {
  const w = window.open("", "_blank");
  if (!w) return void toast.error("Allow pop-ups to print.");
  w.document.write(`<title>${esc(title)}</title><style>body{font:13px sans-serif}table{width:100%;border-collapse:collapse}td,th{border:1px solid #000;padding:4px;text-align:left}.label{border:2px solid #000;padding:16px;margin-bottom:12px;break-inside:avoid}</style>${body}`);
  w.document.close();
  w.print();
}
const flags = (o: Order) => o.status === "Cancelled" ? "<h2>CANCELLED</h2>" : o.hazardous ? "<h2>HAZARDOUS</h2>" : "";
const bolHtml = (o: Order) => `<h1>Bill of Lading ${esc(o.bol)}</h1>${flags(o)}<p>Shipper: ${esc(o.shipper)} ${esc(o.shipperPhone)}<br>Consignee: ${esc(o.consignee)} ${esc(o.consigneePhone)}<br>Destination: ${esc(o.port)} · ${esc(o.serviceType)} · ${esc(o.deliveryType)}<br>Port of loading: ${esc(o.portOfLoading ?? "-")} · Container: ${esc(o.container ?? "-")}</p><table><tr><th>Qty</th><th>Commodity</th><th>Weight</th><th>Cubic ft</th></tr>${o.items.map(i => `<tr><td>${esc(i.qty)}</td><td>${esc(i.commodity)}</td><td>${esc(i.weight)}</td><td>${esc(Number(i.cubicFeet).toFixed(2))}</td></tr>`).join("")}</table>`;
const labelsHtml = (o: Order) => {
  const pieces = o.items.flatMap(i => Array.from({ length: Number(i.qty) }, () => i.commodity));
  return pieces.map((c, n) => `<div class="label"><h1>${esc(o.bol)}</h1>${flags(o)}<p>${esc(o.consignee)}<br>${esc(o.port)}<br>${esc(c)}<br>Piece ${n + 1} of ${pieces.length}</p></div>`).join("");
};

export function OrderActions({ order }: { order: Order }) {
  const { role } = useAppState();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [reason, setReason] = useState("");
  const [asking, setAsking] = useState(false);
  const [customsNote, setCustomsNote] = useState("");
  const cancelled = order.status === "Cancelled";
  const run = async (action: () => Promise<unknown>) => {
    try { await action(); await cache.invalidateQueries(); } catch (e) { toast.error(e instanceof Error ? e.message : "Action failed"); }
  };
  return <section aria-label="BOL actions" className="card-soft no-print mb-4 space-y-3 p-4 text-sm">
    <div className="flex flex-wrap gap-2">
      {order.status === "Pending" && <Button size="sm" onClick={() => run(() => markPickedUp(order.id, String(role)))}>Mark picked up</Button>}
      <Button size="sm" variant="outline" onClick={() => print(order.bol, bolHtml(order))}>Print BOL</Button>
      <Button size="sm" variant="outline" disabled={cancelled} onClick={() => print(order.bol, labelsHtml(order))}>Print labels</Button>
      {!cancelled && ["Pending", "Picked Up", "In Warehouse", "In Container"].includes(order.status) && <Button size="sm" variant="outline" onClick={() => run(() => setCollect(order.id, !order.collect))}>{order.collect ? `Collect shipment (fee $${(order.collectFee ?? 0).toFixed(2)}): switch off` : "Make collect shipment"}</Button>}
      <Button size="sm" variant="outline" onClick={() => run(async () => { const copy = await cloneOrder(order.id); toast.success(`${copy.bol} created`); await navigate({ to: "/orders/$id", params: { id: copy.id } }); })}>Clone BOL</Button>
      {!cancelled && order.status !== "Shipped" && order.status !== "Arrived" && order.status !== "Delivered" && <Button size="sm" variant="ghost" onClick={() => setAsking(!asking)}>Cancel BOL</Button>}
    </div>
    {asking && !cancelled && <div className="flex flex-wrap gap-2">
      <Input aria-label="Cancellation reason" placeholder="Reason for cancelling" className="max-w-sm" value={reason} onChange={e => setReason(e.target.value)} />
      <Button size="sm" variant="destructive" disabled={!reason.trim()} onClick={() => run(() => cancelOrder(order.id, reason, String(role)))}>Confirm (permanent)</Button>
    </div>}
    <ContractAccept order={order} />
    {!cancelled && <div className="flex flex-wrap items-center gap-2">
      <span>Customs: <strong>{order.customs?.at(-1)?.status ?? "Not set"}</strong>{order.customs?.at(-1) ? ` (${order.customs.at(-1)!.note})` : ""}</span>
      <Input aria-label="Customs note" placeholder="Customs note" className="max-w-xs" value={customsNote} onChange={e => setCustomsNote(e.target.value)} />
      {(["Hold", "Cleared"] as const).map(s => <Button key={s} size="sm" variant="outline" onClick={() => run(async () => { await setCustoms(order.id, s, customsNote, String(role)); setCustomsNote(""); })}>Mark {s.toLowerCase()}</Button>)}
    </div>}
    {order.history?.length ? <ul>{order.history.map((h, i) => <li key={i}><strong>{h.status}</strong> · {new Date(h.at).toLocaleString()} · {h.user}{h.note ? ` · ${h.note}` : ""}</li>)}</ul> : <p className="text-muted-foreground">No status changes recorded yet.</p>}
    {order.photos?.length ? <div className="flex flex-wrap gap-2">{order.photos.map((p, i) => <img key={i} src={p.dataUrl} alt={p.name} className="h-20 w-20 rounded border object-cover" />)}</div> : null}
  </section>;
}
