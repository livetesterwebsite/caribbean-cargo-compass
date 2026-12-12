import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarClock, User, MapPin, Package, Calculator, Anchor, Plus, Trash2, Printer, Tag, Copy, Save, FilePlus, Bell, Upload, CheckCircle2, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Section, Field } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getOrder, updateOrder, createOrder } from "@/api/orders";
import { OrderActions, addPhotos } from "@/components/app/OrderActions";
import { AGENTS, PORTS, TODAY } from "@/mocks/data";
import { t } from "@/i18n/en";

export const Route = createFileRoute("/_app/orders/$id")({
  head: () => ({ meta: [{ title: "Order (BOL) – ShipMajor" }, { name: "description", content: "Create or edit a pickup order and bill of lading." }, { property: "og:title", content: "Order – ShipMajor" }, { property: "og:description", content: "Pickup order and BOL editor." }] }),
  component: OrderPage,
});

const money = z.coerce.number().min(0, "Must be 0 or more");
const schema = z.object({
  pickDate: z.string().min(1, "Pick date is required"), startTime: z.string(), endTime: z.string(), instructions: z.string().optional(),
  shipper: z.string().min(2, "Shipper name is required"), sAddr1: z.string().min(3, "Address is required"), sAddr2: z.string().optional(),
  sCity: z.string().min(2, "City is required"), sState: z.string().min(2, "State is required"), sZip: z.string().regex(/^\d{5}$/, "5-digit ZIP"),
  sCountry: z.string(), sCc: z.string(), sPhone: z.string().min(7, "Phone is required"), sAlt: z.string().optional(), sEmail: z.string().email("Invalid email").or(z.literal("")),
  consignee: z.string().min(2, "Consignee name is required"), cAddr1: z.string().min(3, "Address is required"), cAddr2: z.string().optional(), cCity: z.string().min(2, "City is required"),
  cState: z.string().optional(), cZip: z.string().optional(), cCountry: z.string(), cCc: z.string(), cPhone: z.string().min(7, "Phone is required"), whatsapp: z.boolean(), cAlt: z.string().optional(),
  cEmail: z.string().email("Invalid email").or(z.literal("")), port: z.string().min(1, "Choose a port"), agent: z.string().optional(), deliveryType: z.string(), serviceType: z.string(),
  items: z.array(z.object({ qty: z.coerce.number().int().min(1, "≥1"), commodity: z.string().min(1, "Required"), weight: money, cubicFeet: money, amount: money })).min(1, "Add at least one item"),
  pickup: money, handling: money, insurance: money, discount: money, collect: z.boolean(), paid: money,
});
type FormValues = z.infer<typeof schema>;
const STEPS = ["Pending", "Picked Up", "In Warehouse", "In Container", "Shipped", "Arrived", "Delivered"];

function OrderPage() {
  const { id } = Route.useParams();
  const isNew = id === "new";
  const { data: order, isLoading } = useQuery({ queryKey: ["order", id], queryFn: () => getOrder(id), enabled: !isNew });
  if (!isNew && isLoading) return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  const defaults: FormValues = {
    pickDate: order?.pickupDetails?.date ?? TODAY, startTime: order?.pickupDetails?.startTime ?? "09:00", endTime: order?.pickupDetails?.endTime ?? "12:00", instructions: order?.pickupDetails?.instructions ?? "", shipper: order?.shipper ?? "", sAddr1: order?.pickupDetails?.address ?? (order ? "1450 NW 79th St" : ""), sAddr2: order?.pickupDetails?.address2 ?? "", sCity: order?.city ?? "",
    sState: order?.state ?? "", sZip: order?.pickupDetails?.zip ?? (order ? "33147" : ""), sCountry: "USA", sCc: "+1", sPhone: order?.shipperPhone.replace("+1 ", "") ?? "", sAlt: "", sEmail: "",
    consignee: order?.consignee ?? "", cAddr1: order?.pickupDetails?.recipientAddress ?? (order ? "24 Main Street" : ""), cAddr2: "", cCity: order?.pickupDetails?.recipientCity ?? order?.port ?? "", cState: "", cZip: "", cCountry: PORTS.find((p) => p.name === order?.port)?.country ?? "Guyana",
    cCc: "+592", cPhone: order?.consigneePhone.replace(/^\+\d+ /, "") ?? "", whatsapp: true, cAlt: "", cEmail: "", port: order?.port ?? "", agent: order?.agent ?? "",
    deliveryType: order?.deliveryType ?? "Door to Door", serviceType: order?.serviceType ?? "Ocean",
    items: order?.items ?? [{ qty: 1, commodity: "", weight: 0, cubicFeet: 0, amount: 0 }],
    pickup: order?.pickup ?? 25, handling: order?.handling ?? 15, insurance: order?.insurance ?? 0, discount: order?.discount ?? 0, collect: false, paid: order?.paid ?? 0,
  };
  return <>
    {order?.warehouseReceiptId && <section aria-label="Warehouse receipt details" className="card-soft mb-4 p-4 text-sm">
      <p className="font-medium">Warehouse receipt {order.warehouseReceiptId} · Loaded at {order.portOfLoading}</p>
      <p className={order.hazardous ? "font-semibold text-brand-danger" : ""}>Hazardous cargo: {order.hazardous ? "YES" : "No"}</p>
      {order.warehouseNotes && <p>Warehouse notes: {order.warehouseNotes}</p>}
    </section>}
    {order && <OrderActions order={order} />}
    <fieldset disabled={order?.status === "Cancelled"} className="min-w-0">
    <OrderForm key={id} id={id} isNew={isNew} defaults={defaults} bol={order?.bol} status={order?.status ?? "Pending"} container={order?.container} shipDate={order?.shipDate} bookDate={order?.bookDate ?? TODAY} />
    </fieldset>
  </>;
}

function OrderForm({ id, isNew, defaults, bol, status, container, shipDate, bookDate }: { id: string; isNew: boolean; defaults: FormValues; bol?: string; status: string; container?: string | null; shipDate?: string | null; bookDate: string }) {
  const nav = useNavigate(); const qc = useQueryClient();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) as any, defaultValues: defaults, mode: "onBlur" });
  const { register, control, watch, handleSubmit, formState: { errors, isDirty } } = form;
  const items = useFieldArray({ control, name: "items" });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const v = watch();
  const freight = v.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.amount) || 0), 0);
  const total = freight + Number(v.pickup || 0) + Number(v.handling || 0) + Number(v.insurance || 0) - Number(v.discount || 0);
  const balance = total - Number(v.paid || 0);

  // Autosave indicator for existing orders
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (isNew || !isDirty) return;
    setSaveState("saving"); clearTimeout(timer.current);
    timer.current = setTimeout(() => { updateOrder(id, { shipper: v.shipper, consignee: v.consignee }).then(() => setSaveState("saved")); }, 900);
    return () => clearTimeout(timer.current);
  }, [JSON.stringify(v)]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSave = handleSubmit(async (d) => {
    if (isNew) {
      const o = await createOrder({ bookDate: TODAY, shipDate: null, status: "Pending", shipper: d.shipper, shipperPhone: `${d.sCc} ${d.sPhone}`, city: d.sCity, state: d.sState, consignee: d.consignee, consigneePhone: `${d.cCc} ${d.cPhone}`, port: d.port, agent: d.agent || null, container: null, deliveryType: d.deliveryType, serviceType: d.serviceType as "Ocean", items: d.items, freight, pickup: d.pickup, handling: d.handling, insurance: d.insurance, discount: d.discount, paid: d.paid });
      qc.invalidateQueries({ queryKey: ["orders"] }); toast.success(`${o.bol} created`); nav({ to: "/orders/$id", params: { id: o.id } });
    } else { await updateOrder(id, { shipper: d.shipper, consignee: d.consignee, items: d.items, freight, paid: d.paid, shipperPhone: `${d.sCc} ${d.sPhone}`, consigneePhone: `${d.cCc} ${d.cPhone}`, port: d.port, agent: d.agent || null, deliveryType: d.deliveryType, serviceType: d.serviceType as "Ocean" | "Air", pickup: Number(d.pickup), handling: Number(d.handling), insurance: Number(d.insurance), discount: Number(d.discount) }); qc.invalidateQueries({ queryKey: ["orders"] }); setSaveState("saved"); toast.success("Order saved"); }
  }, () => toast.error("Please fix the highlighted fields"));

  const stepIdx = STEPS.indexOf(status);
  const sel = (name: keyof FormValues, opts: string[], label: string) => (
    <Field label={label} error={errors[name]?.message as string}>
      <Select value={String(v[name] ?? "")} onValueChange={(x) => form.setValue(name, x as never, { shouldDirty: true, shouldValidate: true })}>
        <SelectTrigger aria-label={label}><SelectValue placeholder="Select…" /></SelectTrigger>
        <SelectContent>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  );
  const ro = (label: string, value?: string | null) => <Field label={label}><Input readOnly value={value ?? t.common.notAssigned} className="bg-muted italic" /></Field>;

  return (
    <form onSubmit={onSave} noValidate className="pb-24">
      <PageHeader title={isNew ? "Request a Pickup" : `Order ${bol}`} crumbs={[{ label: "Requests & Orders", to: "/orders" }, { label: isNew ? "New" : bol! }]}
        actions={<div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-brand-ink px-3 py-1 font-semibold text-primary-foreground dark:bg-brand-primary">{isNew ? "NEW" : bol}</span>
          <span className="rounded-full border bg-card px-3 py-1">Booked {bookDate}</span>
          <StatusBadge status={status} />
        </div>} />

      <ol className="card-soft mb-6 flex overflow-x-auto p-4" aria-label="Status timeline">
        {STEPS.map((s, i) => (
          <li key={s} className="flex min-w-28 flex-1 flex-col items-center text-center text-xs">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? "invisible" : i <= stepIdx ? "bg-brand-success" : "bg-border"}`} />
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${i <= stepIdx ? "border-brand-success bg-brand-success text-primary-foreground" : "bg-card"}`}>{i <= stepIdx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}</span>
              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? "invisible" : i < stepIdx ? "bg-brand-success" : "bg-border"}`} />
            </div>
            <span className="mt-1 font-medium">{s}</span>
            <span className="text-muted-foreground">{i <= stepIdx ? `Nov ${String(1 + i * 2).padStart(2, "0")}, 10:${10 + i}` : "—"}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Section title="Pick Information" tone="info" icon={<CalendarClock className="h-4 w-4" />}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Pick date" error={errors.pickDate?.message}><Input type="date" {...register("pickDate")} /></Field>
              <Field label="Start time"><Input type="time" {...register("startTime")} /></Field>
              <Field label="End time"><Input type="time" {...register("endTime")} /></Field>
              <Field label="Pickup instructions" className="sm:col-span-3"><Textarea rows={2} {...register("instructions")} placeholder="Gate code, call on arrival…" /></Field>
              {ro("Received by", isNew ? null : "Kezia S.")}{ro("Drop at", isNew ? null : "Miami Warehouse – Bay 3")}
            </div>
          </Section>

          <Section title="Shipper" tone="success" icon={<User className="h-4 w-4" />} actions={<div className="flex gap-1"><Button type="button" size="sm" variant="ghost" onClick={() => toast("Customer import opened")}>Import Customer</Button><Button type="button" size="sm" variant="ghost" onClick={() => toast("New customer")}>New</Button></div>}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Shipper name" error={errors.shipper?.message} className="sm:col-span-2"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" {...register("shipper")} placeholder="Search customers…" /></div></Field>
              <Field label="Address 1" error={errors.sAddr1?.message} className="sm:col-span-2"><div className="flex gap-1"><Input {...register("sAddr1")} placeholder="Start typing an address…" autoComplete="address-line1" /><Button type="button" variant="outline" size="icon" aria-label="Show on map" onClick={() => toast("Map pin dropped")}><MapPin /></Button></div></Field>
              <Field label="Address 2"><Input {...register("sAddr2")} /></Field>
              <Field label="City" error={errors.sCity?.message}><Input {...register("sCity")} /></Field>
              <Field label="State" error={errors.sState?.message}><Input {...register("sState")} /></Field>
              <Field label="ZIP" error={errors.sZip?.message}><Input {...register("sZip")} inputMode="numeric" /></Field>
              {sel("sCountry", ["USA"], "Country")}
              <Field label="Phone" error={errors.sPhone?.message}><div className="flex gap-1"><select aria-label="Country code" className="h-9 rounded-md border border-input bg-background px-2 text-sm" {...register("sCc")}><option>+1</option><option>+592</option><option>+1876</option><option>+1868</option></select><Input {...register("sPhone")} inputMode="tel" /></div></Field>
              <Field label="Alternate phone"><Input {...register("sAlt")} /></Field>
              <Field label="Email" error={errors.sEmail?.message}><div className="flex gap-1"><Input type="email" {...register("sEmail")} /><Button type="button" variant="outline" size="icon" aria-label="Notify shipper" onClick={() => toast.success("Shipper notified")}><Bell /></Button></div></Field>
            </div>
          </Section>

          <Section title="Consignee" tone="warning" icon={<User className="h-4 w-4" />}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Consignee name" error={errors.consignee?.message} className="sm:col-span-2"><Input {...register("consignee")} /></Field>
              <Field label="Address 1" error={errors.cAddr1?.message} className="sm:col-span-2"><Input {...register("cAddr1")} /></Field>
              <Field label="Address 2"><Input {...register("cAddr2")} /></Field>
              <Field label="City" error={errors.cCity?.message}><Input {...register("cCity")} /></Field>
              <Field label="State / Region"><Input {...register("cState")} /></Field>
              <Field label="ZIP / Postal"><Input {...register("cZip")} /></Field>
              {sel("cCountry", ["Guyana", "Jamaica", "Trinidad and Tobago"], "Country")}
              <Field label="Phone" error={errors.cPhone?.message}><div className="flex gap-1"><select aria-label="Country code" className="h-9 rounded-md border border-input bg-background px-2 text-sm" {...register("cCc")}><option>+592</option><option>+1876</option><option>+1868</option><option>+1</option></select><Input {...register("cPhone")} inputMode="tel" /></div></Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm"><Checkbox checked={v.whatsapp} onCheckedChange={(x) => form.setValue("whatsapp", !!x, { shouldDirty: true })} />WhatsApp on this number</label>
              <Field label="Alternate phone"><Input {...register("cAlt")} /></Field>
              <Field label="Email" error={errors.cEmail?.message}><Input type="email" {...register("cEmail")} /></Field>
              {sel("port", PORTS.map((p) => p.name), "Port")}
              {sel("agent", AGENTS, "Agent")}
              {sel("deliveryType", ["Port to Port", "Door to Port", "Port to Door", "Door to Door"], "Delivery type")}
              {sel("serviceType", ["Ocean", "Air"], "Service type")}
            </div>
          </Section>

          <Section title="Handling" tone="primary" icon={<Anchor className="h-4 w-4" />}>
            <div className="grid gap-3 sm:grid-cols-3">{ro("Container number", container)}{ro("Seal / lock number", container ? "SL-883120" : null)}{ro("Ship & voyage", container ? "MSC Caribe / 046S" : null)}{ro("Strip on", null)}{ro("Ship date", shipDate)}{ro("ETA", null)}</div>
          </Section>

          <Section title="Items" tone="danger" icon={<Package className="h-4 w-4" />} actions={<div className="flex gap-1"><Button type="button" size="sm" variant="ghost" onClick={() => items.append({ qty: 1, commodity: "", weight: 0, cubicFeet: 0, amount: 0 })}><Plus />Add Item</Button><Button type="button" size="sm" variant="ghost" onClick={() => toast("Tally added")}>Add Tally</Button></div>}>
            <div className="space-y-2">
              <div className="hidden grid-cols-[70px_minmax(0,1fr)_90px_90px_100px_40px] gap-2 text-xs font-medium text-muted-foreground md:grid"><span>Qty</span><span>Commodity</span><span>Weight lb</span><span>Cubic ft</span><span>Amount $</span><span /></div>
              {items.fields.map((f, i) => (
                <div key={f.id} className="grid grid-cols-2 gap-2 rounded-lg border p-2 md:grid-cols-[70px_minmax(0,1fr)_90px_90px_100px_40px] md:border-0 md:p-0">
                  <Input aria-label="Quantity" type="number" {...register(`items.${i}.qty`)} aria-invalid={!!errors.items?.[i]?.qty} />
                  <Input aria-label="Commodity" {...register(`items.${i}.commodity`)} placeholder="e.g. Barrel – household" aria-invalid={!!errors.items?.[i]?.commodity} className="aria-invalid:border-brand-danger" />
                  <Input aria-label="Weight" type="number" {...register(`items.${i}.weight`)} />
                  <Input aria-label="Cubic feet" type="number" {...register(`items.${i}.cubicFeet`)} />
                  <Input aria-label="Amount" type="number" step="0.01" {...register(`items.${i}.amount`)} />
                  <Button type="button" variant="ghost" size="icon" aria-label="Delete item" onClick={() => items.remove(i)} disabled={items.fields.length === 1}><Trash2 className="text-brand-danger" /></Button>
                </div>
              ))}
              {errors.items?.message && <p role="alert" className="text-xs text-brand-danger">{errors.items.message}</p>}
              <label className="mt-3 flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground hover:border-primary">
                <Upload className="h-5 w-5" />Upload cargo photos<span className="text-xs">JPG or PNG, up to 10 MB</span>
                <input type="file" accept="image/*" multiple className="sr-only" disabled={isNew} onChange={(e) => { addPhotos(id, Array.from(e.target.files ?? [])).then(n => { qc.invalidateQueries({ queryKey: ["order", id] }); toast.success(`${n} photo(s) saved`); }).catch((err: Error) => toast.error(err.message)); e.target.value = ""; }} />
              </label>
            </div>
          </Section>
        </div>

        <aside className="xl:sticky xl:top-20 xl:self-start">
          <Section title="Amounts & Freight" tone="neutral" icon={<Calculator className="h-4 w-4" />}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Freight (items)</dt><dd className="font-medium">${freight.toFixed(2)}</dd></div>
              {(["pickup", "handling", "insurance", "discount"] as const).map((k) => (
                <div key={k} className="flex items-center justify-between gap-2"><dt className="capitalize">{k}{k === "discount" ? " (−)" : ""}</dt><dd><Input aria-label={k} type="number" step="0.01" className="h-8 w-28 text-right" {...register(k)} /></dd></div>
              ))}
              <label className="flex items-center gap-2"><Checkbox checked={v.collect} onCheckedChange={(x) => form.setValue("collect", !!x)} />Collect at destination</label>
              <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Total</dt><dd>${total.toFixed(2)}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt>Paid</dt><dd><Input aria-label="Paid" type="number" step="0.01" className="h-8 w-28 text-right"  readOnly {...register("paid")} /></dd></div>
              <div className={`flex justify-between rounded-lg px-3 py-2 font-semibold ${balance > 0 ? "bg-brand-danger-tint text-brand-danger" : "bg-brand-success-tint text-brand-success"}`}><dt>Balance</dt><dd>${balance.toFixed(2)}</dd></div>
            </dl>
          </Section>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur no-print md:left-[var(--sidebar-width)] peer-data-[state=collapsed]:md:left-[var(--sidebar-width-icon)]">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <span className="mr-auto flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
            {saveState === "saving" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />{t.common.saving}</> : saveState === "saved" ? <><CheckCircle2 className="h-3.5 w-3.5 text-brand-success" />{t.common.savedJustNow}</> : isNew ? "Not saved yet" : "All changes saved"}
          </span>
          <Button type="button" variant="outline" size="sm" asChild><Link to="/orders/$id" params={{ id: "new" }}><FilePlus />New Order</Link></Button>
          <Button type="submit" size="sm" variant="success"><Save />Save</Button>
        </div>
      </div>
    </form>
  );
}
