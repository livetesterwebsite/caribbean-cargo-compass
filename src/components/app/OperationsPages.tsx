import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Check, Plus, Ship, Trash2, Truck, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { getOrders } from "@/api/orders";
import { completeDelivery, getContainers, getDeliveries, getReceipts, getTallies, piecesOf, prepareContainer, receiveCargo, recordTally, scheduleDelivery, shipContainer, transferReceiptToBOL, volumeOf, weightOf, type Container, type Delivery, type Receipt, type ReceiptPackage, type Tally } from "@/api/operations";
import { PORTS, type Order } from "@/mocks/data";
import { DataTable } from "./DataTable";
import { PageHeader } from "./PageHeader";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <div className="space-y-2"><Label>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="w-full"><SelectValue placeholder={`Select ${label.toLowerCase()}`} /></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
function Field({ label, name, type = "text", defaultValue, required = true }: { label: string; name: string; type?: string; defaultValue?: string; required?: boolean }) {
  return <div className="space-y-2"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} type={type} defaultValue={defaultValue} required={required} min={type === "number" ? 0 : undefined} /></div>;
}
function Notes() { return <div className="space-y-2 sm:col-span-2"><Label htmlFor="notes">Notes</Label><Textarea name="notes" id="notes" /></div>; }
function ErrorNotice({ error }: { error: unknown }) { return error ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{error instanceof Error ? error.message : "Unable to save. Please try again."}</p> : null; }
function LoadError({ retry }: { retry: () => void }) { return <div role="alert" className="space-y-3 py-8"><p>Records could not be loaded.</p><Button variant="outline" onClick={retry}>Try again</Button></div>; }
function Summary({ values }: { values: { label: string; value: number | string }[] }) { return <dl className="mb-6 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">{values.map(v => <div key={v.label}><dt className="text-xs text-muted-foreground">{v.label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v.value}</dd></div>)}</dl>; }
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const dateNow = () => new Date().toISOString().slice(0, 10);
const columns = <T,>(keys: { key: keyof T & string; label: string }[]): ColumnDef<T>[] => keys.map(k => ({ accessorKey: k.key, header: k.label }));

export function DeliveriesPage({ create = false }: { create?: boolean }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const deliveryQuery = useQuery({ queryKey: ["deliveries"], queryFn: getDeliveries });
  const orderQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const [orderId, setOrderId] = useState("");
  const data = deliveryQuery.data ?? [];
  const save = useMutation({ mutationFn: scheduleDelivery, onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["deliveries"] }); toast.success("Delivery scheduled"); navigate({ to: "/deliveries" }); } });
  const complete = useMutation({ mutationFn: completeDelivery, onSuccess: async () => { await Promise.all([cache.invalidateQueries({ queryKey: ["deliveries"] }), cache.invalidateQueries({ queryKey: ["orders"] })]); toast.success("Delivery completed"); }, onError: e => toast.error(e.message) });
  const eligible = (orderQuery.data ?? []).filter(o => o.status !== "Cancelled" && o.status !== "Delivered" && !data.some(d => d.orderId === o.id));
  const selected = orderQuery.data?.find(o => o.id === orderId);
  const cols: ColumnDef<Delivery>[] = [...columns<Delivery>([{ key: "id", label: "Delivery" }, { key: "bol", label: "BOL" }, { key: "consignee", label: "Consignee" }, { key: "port", label: "Port" }, { key: "address", label: "Address" }, { key: "date", label: "Delivery date" }, { key: "driver", label: "Driver" }]), { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> }, { id: "actions", header: "Actions", cell: ({ row }) => row.original.status === "Scheduled" ? <Button size="sm" variant="outline" disabled={complete.isPending} onClick={e => { e.stopPropagation(); complete.mutate(row.original.id); }}><Check />Complete</Button> : <span className="text-muted-foreground">Completed</span> }];
  return <><PageHeader title={create ? "New Delivery" : "Deliveries"} crumbs={[{ label: "Operations" }, { label: "Deliveries" }]} actions={<Button asChild variant={create ? "outline" : "default"}>{create ? <Link to="/deliveries">Delivery list</Link> : <Link to="/deliveries/new"><Plus />New Delivery</Link>}</Button>} />
    {deliveryQuery.isError || orderQuery.isError ? <LoadError retry={() => { deliveryQuery.refetch(); orderQuery.refetch(); }} /> : create ? <form className="grid max-w-3xl gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); save.mutate({ orderId, date: text(f, "date"), address: text(f, "address"), driver: text(f, "driver") }); }}>
      <div className="sm:col-span-2"><Choice label="Order" value={orderId} onChange={setOrderId} options={eligible.map(o => ({ value: o.id, label: `${o.bol} · ${o.consignee} · ${o.port}` }))} /></div>
      {selected && <div className="border-l-2 border-primary pl-3 text-sm sm:col-span-2"><Truck className="mb-2 h-5 w-5 text-primary" />{selected.consignee} · {selected.consigneePhone}<p className="text-muted-foreground">{selected.port} · {selected.deliveryType}</p></div>}
      <Field label="Delivery date" name="date" type="date" defaultValue={dateNow()} /><Field label="Driver" name="driver" /><div className="sm:col-span-2"><Field label="Delivery address" name="address" /></div><ErrorNotice error={save.error} /><div className="sm:col-span-2"><Button type="submit" disabled={!orderId || save.isPending || deliveryQuery.isLoading}><Truck />{save.isPending ? "Scheduling…" : "Schedule delivery"}</Button></div>
    </form> : <><Summary values={[{ label: "Deliveries", value: data.length }, { label: "Scheduled", value: data.filter(d => d.status === "Scheduled").length }, { label: "Delivered", value: data.filter(d => d.status === "Delivered").length }, { label: "Ports", value: new Set(data.map(d => d.port)).size }]} /><DataTable id="deliveries" data={data} columns={cols} loading={deliveryQuery.isLoading} filterColumns={["port", "status", "driver"]} /></>}
  </>;
}

export function WarehousePage({ mode }: { mode: "receipt" | "receipts" | "tally" | "tallies" }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const receiptQuery = useQuery({ queryKey: ["receipts"], queryFn: getReceipts });
  const tallyQuery = useQuery({ queryKey: ["tallies"], queryFn: getTallies });
  const [selectedId, setSelectedId] = useState("");
  const [condition, setCondition] = useState("Good");
  const [destinationPort, setDestinationPort] = useState("");
  const [hazardous, setHazardous] = useState(false);
  const [packages, setPackages] = useState<PackageDraft[]>([emptyPackage()]);
  const updatePackage = <K extends keyof PackageDraft,>(index: number, key: K, value: PackageDraft[K]) => setPackages(current => current.map((pkg, i) => i === index ? { ...pkg, [key]: value } : pkg));
  const isTally = mode === "tally" || mode === "tallies";
  const create = mode === "receipt" || mode === "tally";
  const title = { receipt: "Warehouse Receipt", receipts: "Receipt List", tally: "Warehouse Tally", tallies: "Tally List" }[mode];
  const receipts = receiptQuery.data ?? [];
  const tallies = tallyQuery.data ?? [];
  const receive = useMutation({ mutationFn: receiveCargo, onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["receipts"] }); toast.success("Warehouse receipt created"); navigate({ to: "/warehouse/receipts" }); } });
  const tally = useMutation({ mutationFn: recordTally, onSuccess: async () => { await Promise.all([cache.invalidateQueries({ queryKey: ["tallies"] }), cache.invalidateQueries({ queryKey: ["receipts"] })]); toast.success("Tally recorded"); navigate({ to: "/warehouse/tallies" }); } });
  const transfer = useMutation({ mutationFn: transferReceiptToBOL, onSuccess: async order => { await Promise.all([cache.invalidateQueries({ queryKey: ["receipts"] }), cache.invalidateQueries({ queryKey: ["orders"] })]); toast.success(`BOL ${order.bol} created`); }, onError: error => toast.error(error.message) });
  const untallied = receipts.filter(r => r.status === "Received" && !tallies.some(t => t.receiptId === r.id));
  const selectedReceipt = receipts.find(r => r.id === selectedId);
  const receiptCols: ColumnDef<Receipt>[] = [...columns<Receipt>([{ key: "id", label: "Receipt" }, { key: "bol", label: "BOL" }, { key: "shipper", label: "Shipper" }, { key: "consignee", label: "Consignee" }, { key: "destinationPort", label: "Destination" }, { key: "portOfLoading", label: "Port of loading" }, { key: "date", label: "Received" }, { key: "location", label: "Location" }, { key: "pieces", label: "Pieces" }, { key: "weight", label: "Weight (lb)" }, { key: "hazardous", label: "Hazardous" }, { key: "notes", label: "Notes" }]), { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> }, { id: "actions", header: "Next step", cell: ({ row }) => { const receipt = row.original; if (receipt.status === "Transferred" && receipt.orderId) return <Button asChild size="sm" variant="outline"><Link to="/orders/$id" params={{ id: receipt.orderId }}>Open BOL</Link></Button>; const counted = tallies.find(t => t.receiptId === receipt.id)?.counted; if (receipt.status === "Tallied" && counted !== receipt.pieces) return <Button asChild size="sm" variant="outline"><Link to="/warehouse/tally">Counted {counted} of {receipt.pieces}: correct tally</Link></Button>; if (receipt.status === "Tallied") return <Button size="sm" disabled={transfer.isPending} onClick={() => transfer.mutate(receipt.id)}>Transfer to BOL</Button>; return <Button asChild size="sm" variant="outline"><Link to="/warehouse/tally">Add tally</Link></Button>; } }];
  const tallyCols: ColumnDef<Tally>[] = [...columns<Tally>([{ key: "id", label: "Tally" }, { key: "bol", label: "BOL" }, { key: "receiptId", label: "Receipt" }, { key: "date", label: "Date" }, { key: "expected", label: "Expected" }, { key: "counted", label: "Counted" }, { key: "condition", label: "Condition" }]), { id: "variance", header: "Variance", accessorFn: r => r.counted - r.expected, cell: ({ row }) => <span className={row.original.counted === row.original.expected ? "text-brand-success" : "text-brand-danger"}>{row.original.counted - row.original.expected}</span> }, { accessorKey: "notes", header: "Notes" }];
  return <><PageHeader title={title} crumbs={[{ label: "Warehouse" }, { label: title }]} actions={isTally ? <Button asChild variant={create ? "outline" : "default"}>{create ? <Link to="/warehouse/tallies">Tally list</Link> : <Link to="/warehouse/tally"><Plus />Record tally</Link>}</Button> : <Button asChild variant={create ? "outline" : "default"}>{create ? <Link to="/warehouse/receipts">Receipt list</Link> : <Link to="/warehouse/receipt"><Plus />Receive cargo</Link>}</Button>} />
    {receiptQuery.isError || tallyQuery.isError ? <LoadError retry={() => { receiptQuery.refetch(); tallyQuery.refetch(); }} /> : create ? <form className="grid max-w-4xl gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (isTally) tally.mutate({ receiptId: selectedId, date: text(f, "date"), counted: Number(text(f, "counted")), condition: condition === "Damaged" ? "Damaged" : "Good", notes: text(f, "notes") }); else receive.mutate({ shipperPhone: text(f, "shipperPhone"), consigneePhone: text(f, "consigneePhone"), shipper: text(f, "shipper"), consignee: text(f, "consignee"), destinationPort, portOfLoading: text(f, "portOfLoading"), hazardous, date: text(f, "date"), location: text(f, "location"), notes: text(f, "notes"), packages: packages.map(pkg => ({ trackingNumber: pkg.trackingNumber, description: pkg.description, lengthIn: Number(pkg.lengthIn), widthIn: Number(pkg.widthIn), heightIn: Number(pkg.heightIn), grossWeightLb: Number(pkg.grossWeightLb) })) }); }}>
      {isTally ? <>
        <div className="sm:col-span-2"><Choice label="Warehouse receipt" value={selectedId} onChange={setSelectedId} options={receipts.filter(r => r.status !== "Transferred").map(r => ({ value: r.id, label: `${r.id} · ${r.shipper} → ${r.consignee}${r.status === "Tallied" ? " (correct tally)" : ""}` }))} /></div>
        {selectedReceipt && <div className="border-l-2 border-primary pl-3 text-sm sm:col-span-2"><Warehouse className="mb-2 h-5 w-5 text-primary" /><p>{selectedReceipt.pieces} expected pieces · {selectedReceipt.weight} lb · {selectedReceipt.location}</p><p className="text-muted-foreground">{selectedReceipt.shipper} → {selectedReceipt.consignee} · {selectedReceipt.destinationPort} · Loaded at {selectedReceipt.portOfLoading}</p></div>}
        <Field label="Tally date" name="date" type="date" defaultValue={dateNow()} /><Field label="Counted packages" name="counted" type="number" />
        <Choice label="Condition" value={condition} onChange={setCondition} options={[{ value: "Good", label: "Good" }, { value: "Damaged", label: "Damaged" }]} />
        <Notes />
      </> : <>
        <Field label="Shipper" name="shipper" />
        <Field label="Consignee" name="consignee" />
        <Field label="Shipper phone" name="shipperPhone" type="tel" />
        <Field label="Consignee phone" name="consigneePhone" type="tel" />
        <Choice label="Destination port" value={destinationPort} onChange={setDestinationPort} options={PORTS.map(port => ({ value: port.name, label: `${port.name} · ${port.country}` }))} />
        <Field label="Port of loading" name="portOfLoading" defaultValue="Miami" />
        <Field label="Received date" name="date" type="date" defaultValue={dateNow()} />
        <Field label="Warehouse / bin location" name="location" />
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><Checkbox checked={hazardous} onCheckedChange={value => setHazardous(value === true)} />Hazardous cargo</label>
        <div className="space-y-4 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-medium">Packages</h2><Button type="button" variant="outline" size="sm" onClick={() => setPackages(current => [...current, emptyPackage()])}><Plus />Add package</Button></div>
          {packages.map((pkg, index) => <section key={index} className="space-y-4 border-y py-4">
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-medium">Package {index + 1}</h3>{packages.length > 1 && <Button type="button" size="icon" variant="ghost" aria-label={`Remove package ${index + 1}`} onClick={() => setPackages(current => current.filter((_, i) => i !== index))}><Trash2 /></Button>}</div>
            <div className="grid gap-4 sm:grid-cols-2"><PackageField label="Tracking number" value={pkg.trackingNumber} onChange={value => updatePackage(index, "trackingNumber", value)} /><PackageField label="Description" value={pkg.description} onChange={value => updatePackage(index, "description", value)} /></div>
            <div className="grid gap-4 sm:grid-cols-4"><PackageField label="Length (in)" type="number" min="0.1" step="0.1" value={pkg.lengthIn} onChange={value => updatePackage(index, "lengthIn", value)} /><PackageField label="Width (in)" type="number" min="0.1" step="0.1" value={pkg.widthIn} onChange={value => updatePackage(index, "widthIn", value)} /><PackageField label="Height (in)" type="number" min="0.1" step="0.1" value={pkg.heightIn} onChange={value => updatePackage(index, "heightIn", value)} /><PackageField label="Gross weight (lb)" type="number" min="0.1" step="0.1" value={pkg.grossWeightLb} onChange={value => updatePackage(index, "grossWeightLb", value)} /></div>
          </section>)}
        </div>
        <Notes />
      </>}
      <ErrorNotice error={isTally ? tally.error : receive.error} /><div className="sm:col-span-2"><Button type="submit" disabled={(isTally && !selectedId) || (isTally ? tally.isPending : receive.isPending) || receiptQuery.isLoading || tallyQuery.isLoading}><Check />{isTally ? tally.isPending ? "Saving…" : "Save tally" : receive.isPending ? "Saving…" : "Receive cargo"}</Button></div>
    </form> : isTally ? <><Summary values={[{ label: "Tallies", value: tallies.length }, { label: "Matched", value: tallies.filter(t => t.counted === t.expected).length }, { label: "Discrepancies", value: tallies.filter(t => t.counted !== t.expected || t.condition === "Damaged").length }, { label: "Awaiting tally", value: untallied.length }]} /><DataTable id="tallies" data={tallies} columns={tallyCols} loading={tallyQuery.isLoading} filterColumns={["condition"]} /></> : <><Summary values={[{ label: "Receipts", value: receipts.length }, { label: "Pieces received", value: receipts.reduce((s, r) => s + r.pieces, 0) }, { label: "Weight (lb)", value: receipts.reduce((s, r) => s + r.weight, 0).toLocaleString() }, { label: "Awaiting tally", value: untallied.length }]} /><DataTable id="receipts" data={receipts} columns={receiptCols} loading={receiptQuery.isLoading} filterColumns={["destinationPort", "status", "location"]} /></>}
  </>;
}

type PackageDraft = { trackingNumber: string; description: string; lengthIn: string; widthIn: string; heightIn: string; grossWeightLb: string };
const emptyPackage = (): PackageDraft => ({ trackingNumber: "", description: "", lengthIn: "", widthIn: "", heightIn: "", grossWeightLb: "" });
function PackageField({ label, value, onChange, type = "text", min, step }: { label: string; value: string; onChange: (value: string) => void; type?: "text" | "number"; min?: string; step?: string }) {
  return <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">{label}<Input type={type} min={min} step={step} value={value} onChange={event => onChange(event.target.value)} required /></label>;
}

export function ManifestPage({ mode }: { mode: "prepare" | "containers" | "raw" | "digital" }) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const orderQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const containerQuery = useQuery({ queryKey: ["containers"], queryFn: getContainers });
  const [port, setPort] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [containerId, setContainerId] = useState("");
  const containers = containerQuery.data ?? [];
  const orders = orderQuery.data ?? [];
  const active = containers.find(c => c.id === containerId) ?? containers[0];
  const cargo = orders.filter(o => active?.orderIds.includes(o.id));
  const eligible = orders.filter(o => o.status === "In Warehouse" && !o.container && o.port === port);
  const selectedCargo = orders.filter(o => selected.includes(o.id));
  const refresh = async () => { await Promise.all([cache.invalidateQueries({ queryKey: ["containers"] }), cache.invalidateQueries({ queryKey: ["orders"] })]); };
  const save = useMutation({ mutationFn: prepareContainer, onSuccess: async () => { await refresh(); toast.success("Container prepared and cargo assigned"); navigate({ to: "/manifest/containers" }); } });
  const ship = useMutation({ mutationFn: shipContainer, onSuccess: async () => { await refresh(); toast.success("Container marked shipped"); }, onError: e => toast.error(e.message) });
  const title = { prepare: "Prepare Container", containers: "Container List", raw: "Raw Manifest", digital: "Digital Manifest" }[mode];
  const cols: ColumnDef<Container>[] = [...columns<Container>([{ key: "number", label: "Container" }, { key: "port", label: "Port" }, { key: "vessel", label: "Vessel" }, { key: "etd", label: "Departure" }, { key: "eta", label: "Arrival" }, { key: "seal", label: "Seal" }]), { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> }, { id: "orders", header: "BOLs", accessorFn: r => r.orderIds.length }, { id: "actions", header: "Actions", cell: ({ row }) => <div className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to="/manifest/digital" search={{ container: row.original.id }}>Manifest</Link></Button>{row.original.status === "Draft" && <Button size="sm" disabled={ship.isPending} onClick={() => ship.mutate(row.original.id)}><Ship />Ship</Button>}</div> }];
  const manifestCols = useMemo<ColumnDef<Order>[]>(() => [...columns<Order>([{ key: "bol", label: "BOL" }, { key: "shipper", label: "Shipper" }, { key: "consignee", label: "Consignee" }, { key: "consigneePhone", label: "Consignee phone" }, { key: "port", label: "Port" }, { key: "deliveryType", label: "Delivery type" }]), { id: "pieces", header: "Pieces", accessorFn: piecesOf }, { id: "weight", header: "Weight (lb)", accessorFn: weightOf }, { id: "volume", header: "Volume (cu ft)", accessorFn: volumeOf }, { id: "cargo", header: "Cargo", accessorFn: o => o.items.map(i => `${i.qty} × ${i.commodity}`).join("; ") }], []);
  return <><PageHeader title={title} crumbs={[{ label: "Manifest" }, { label: title }]} actions={<Button asChild variant={mode === "prepare" ? "outline" : "default"}>{mode === "prepare" ? <Link to="/manifest/containers">Container list</Link> : <Link to="/manifest/prepare"><Plus />Prepare Container</Link>}</Button>} />
    {containerQuery.isError || orderQuery.isError ? <LoadError retry={() => { containerQuery.refetch(); orderQuery.refetch(); }} /> : mode === "prepare" ? <form className="space-y-6" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); save.mutate({ number: text(f, "number"), seal: text(f, "seal"), vessel: text(f, "vessel"), port, etd: text(f, "etd"), eta: text(f, "eta"), orderIds: selected }); }}>
      <div className="grid max-w-3xl gap-5 sm:grid-cols-2"><Field label="Container number" name="number" /><Field label="Seal number" name="seal" /><Field label="Vessel" name="vessel" /><Choice label="Destination port" value={port} onChange={v => { setPort(v); setSelected([]); }} options={PORTS.map(p => ({ value: p.name, label: `${p.name} · ${p.country}` }))} /><Field label="Departure date" name="etd" type="date" defaultValue={dateNow()} /><Field label="Arrival date" name="eta" type="date" /></div>
      <section><h2 className="mb-3 text-lg font-medium">Warehouse cargo</h2>{orderQuery.isLoading ? <Skeleton className="h-32 w-full" /> : !port ? <p className="py-4 text-sm text-muted-foreground">No destination selected.</p> : eligible.length === 0 ? <p className="py-4 text-sm text-muted-foreground">No unassigned warehouse cargo for {port}.</p> : <div className="divide-y border-y">{eligible.map(o => <label key={o.id} className="flex cursor-pointer items-center gap-3 py-3"><Checkbox aria-label={`Assign ${o.bol}`} checked={selected.includes(o.id)} onCheckedChange={v => setSelected(ids => v ? [...ids, o.id] : ids.filter(id => id !== o.id))} /><div className="min-w-0 flex-1"><p className="font-medium text-primary">{o.bol}</p><p className="break-words text-sm">{o.shipper} → {o.consignee}</p></div><span className="text-right text-xs text-muted-foreground">{piecesOf(o)} pieces<br />{volumeOf(o)} cu ft</span></label>)}</div>}</section>
      <Summary values={[{ label: "Selected BOLs", value: selected.length }, { label: "Pieces", value: selectedCargo.reduce((s, o) => s + piecesOf(o), 0) }, { label: "Weight (lb)", value: selectedCargo.reduce((s, o) => s + weightOf(o), 0) }, { label: "Volume (cu ft)", value: selectedCargo.reduce((s, o) => s + volumeOf(o), 0) }]} /><ErrorNotice error={save.error} /><Button type="submit" disabled={!selected.length || save.isPending}><Ship />{save.isPending ? "Preparing…" : "Prepare container"}</Button>
    </form> : mode === "containers" ? <><Summary values={[{ label: "Containers", value: containers.length }, { label: "Draft", value: containers.filter(c => c.status === "Draft").length }, { label: "Shipped", value: containers.filter(c => c.status === "Shipped").length }, { label: "Assigned BOLs", value: containers.reduce((s, c) => s + c.orderIds.length, 0) }]} /><DataTable id="containers" data={containers} columns={cols} loading={containerQuery.isLoading} filterColumns={["port", "status"]} /></> : <ManifestContent mode={mode} containers={containers} active={active} cargo={cargo} loading={containerQuery.isLoading || orderQuery.isLoading} containerId={containerId} setContainerId={setContainerId} columns={manifestCols} />}
  </>;
}

function ManifestContent({ mode, containers, active, cargo, loading, containerId, setContainerId, columns: cols }: { mode: "raw" | "digital"; containers: Container[]; active: Container | undefined; cargo: Order[]; loading: boolean; containerId: string; setContainerId: (value: string) => void; columns: ColumnDef<Order>[] }) {
  return <><div className="mb-5 max-w-xl"><Choice label="Container" value={containerId || active?.id || ""} onChange={setContainerId} options={containers.map(c => ({ value: c.id, label: `${c.number} · ${c.port} · ${c.status}` }))} /></div>{loading ? <Skeleton className="h-40 w-full" /> : !active ? <p className="py-8 text-muted-foreground">No containers prepared yet.</p> : <><div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-y py-4"><div><h2 className="text-xl font-semibold">{active.number}</h2><p className="mt-1 text-sm text-muted-foreground">{active.vessel} · {active.port} · Seal {active.seal}</p><p className="text-sm text-muted-foreground">Departure {active.etd} · Arrival {active.eta}</p></div><StatusBadge status={active.status} /></div><Summary values={[{ label: "Bills of lading", value: cargo.length }, { label: "Pieces", value: cargo.reduce((s, o) => s + piecesOf(o), 0) }, { label: "Weight (lb)", value: cargo.reduce((s, o) => s + weightOf(o), 0) }, { label: "Volume (cu ft)", value: cargo.reduce((s, o) => s + volumeOf(o), 0) }]} />{mode === "raw" ? <DataTable id="raw-manifest" data={cargo} columns={cols} selectable={false} /> : <><div className="mb-4 flex gap-2"><Button asChild variant="outline"><Link to="/manifest/raw" search={{ container: active.id }}>Export manifest</Link></Button></div><div className="grid gap-4 lg:grid-cols-2">{cargo.map(o => <article key={o.id} className="card-soft min-w-0 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><Link to="/orders/$id" params={{ id: o.id }} className="font-semibold text-primary">{o.bol}</Link><StatusBadge status={o.status} /></div><dl className="my-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Shipper</dt><dd className="break-words">{o.shipper}</dd></div><div><dt className="text-xs text-muted-foreground">Consignee</dt><dd className="break-words">{o.consignee}<span className="block text-xs text-muted-foreground">{o.consigneePhone}</span></dd></div></dl><ul className="space-y-2 border-t pt-3 text-sm">{o.items.map((item, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0 break-words">{item.qty} × {item.commodity}</span><span className="shrink-0 text-xs text-muted-foreground">{item.weight * item.qty} lb</span></li>)}</ul><p className="mt-3 text-xs text-muted-foreground">{piecesOf(o)} pieces · {volumeOf(o)} cu ft · {o.deliveryType}</p></article>)}</div></>}</>}</>;
}