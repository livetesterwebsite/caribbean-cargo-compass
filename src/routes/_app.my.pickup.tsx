import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, Loader2, MapPin, Package, Plus, Trash2, Truck, Upload, User } from "lucide-react";
import { toast } from "sonner";
import { createMyPickup, localDate, pickupAddresses, pickupSchema, type PickupInput } from "@/api/customer-pickups";
import { PORTAL_CUSTOMER } from "@/api/invoices";
import { PORTS, type Order } from "@/mocks/data";
import { PageHeader } from "@/components/app/PageHeader";
import { Field, Section } from "@/components/app/Section";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/my/pickup")({ head: () => pageHead("Request a Pickup", "Request a cargo pickup from your US address to the Caribbean, with recipient details and photos."), component: PickupPage });
const defaults: PickupInput = { date: "", startTime: "09:00", endTime: "12:00", address: "1840 NW 7th Ave", address2: "", city: "Miami", state: "FL", zip: "33136", phone: PORTAL_CUSTOMER.phone, instructions: "", recipient: "", recipientPhone: "", recipientAddress: "", recipientCity: "", port: "Georgetown", deliveryType: "Door to Port", serviceType: "Ocean", items: [{ qty: 1, commodity: "", weight: 0 }], photos: [] };
// Start from the default address and phone saved on the Profile page.
const savedDefaults = (): PickupInput => ({ ...defaults, ...pickupAddresses[0], phone: PORTAL_CUSTOMER.phone });

function PickupPage() {
  const cache = useQueryClient();
  const [today, setToday] = useState("");
  const [review, setReview] = useState<PickupInput | null>(null);
  const [confirmed, setConfirmed] = useState<Order | null>(null);
  const [readingPhotos, setReadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const requestId = useRef("");
  const form = useForm<PickupInput>({ resolver: zodResolver(pickupSchema), defaultValues: savedDefaults(), mode: "onBlur" });
  const { register, watch, setValue, handleSubmit, control, formState: { errors } } = form;
  const lines = useFieldArray({ control, name: "items" });
  const values = watch();
  useEffect(() => { const date = localDate(); setToday(date); setValue("date", date); requestId.current = crypto.randomUUID(); }, [setValue]);
  const save = useMutation({ mutationFn: (input: PickupInput) => createMyPickup(input, requestId.current), onSuccess: async order => {
    setConfirmed(order); setReview(null);
    await Promise.all([cache.invalidateQueries({ queryKey: ["orders"] }), cache.invalidateQueries({ queryKey: ["invoices"] })]);
    window.scrollTo({ top: 0, behavior: "instant" });
  } });
  const selectedPort = PORTS.find(port => port.name === values.port);
  const chooseAddress = (address: string) => {
    const saved = pickupAddresses.find(item => item.address === address);
    if (!saved) return;
    for (const key of ["address", "city", "state", "zip"] as const) setValue(key, saved[key], { shouldDirty: true, shouldValidate: true });
  };
  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setPhotoError("");
    if (values.photos.length + files.length > 4) { setPhotoError("Add up to 4 photos."); return; }
    const selected = Array.from(files);
    if (selected.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) { setPhotoError("Choose JPG, PNG or WebP photos, up to 5 MB each."); return; }
    setReadingPhotos(true);
    try {
      const photos = await Promise.all(selected.map(file => new Promise<{ name: string; dataUrl: string }>((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve({ name: file.name, dataUrl: reader.result }) : reject(new Error("Could not read photo.")); reader.onerror = () => reject(new Error("Could not read photo.")); reader.readAsDataURL(file);
      })));
      setValue("photos", [...form.getValues("photos"), ...photos], { shouldDirty: true, shouldValidate: true });
    } catch { setPhotoError("The photos could not be read. Please try again."); }
    finally { setReadingPhotos(false); }
  }
  const selector = (name: "port" | "deliveryType" | "serviceType", label: string, options: readonly string[]) => <Field label={label} error={errors[name]?.message}><Select value={values[name]} onValueChange={value => setValue(name, value as PickupInput[typeof name], { shouldValidate: true, shouldDirty: true })}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{options.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select></Field>;
  if (confirmed) return <>
    <PageHeader title="Pickup requested" crumbs={[{ label: "My account" }, { label: "Request a Pickup" }]} />
    <div className="mx-auto max-w-2xl border-t-4 border-brand-success bg-card p-6 sm:p-8">
      <CheckCircle2 className="mb-4 h-12 w-12 text-brand-success" />
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-semibold">{confirmed.bol}</h2><StatusBadge status="Pending" /></div>
      <p className="mt-3 text-sm text-muted-foreground">Your preferred pickup window has been requested. Scheduling is awaiting confirmation.</p>
      <dl className="my-6 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-muted-foreground">Requested pickup</dt><dd>{confirmed.pickupDetails?.date} · {confirmed.pickupDetails?.startTime}–{confirmed.pickupDetails?.endTime}</dd></div><div><dt className="text-muted-foreground">Pickup address</dt><dd>{confirmed.pickupDetails?.address}, {confirmed.city}, {confirmed.state} {confirmed.pickupDetails?.zip}</dd></div><div><dt className="text-muted-foreground">Recipient</dt><dd>{confirmed.consignee} · {confirmed.port}</dd></div><div><dt className="text-muted-foreground">Cargo</dt><dd>{confirmed.items.reduce((sum, item) => sum + item.qty, 0)} pieces · {confirmed.pickupDetails?.photos.length ?? 0} photos</dd></div></dl>
      <p className="mb-5 text-xs text-muted-foreground">Demo request · available for this session only. Charges are awaiting a quote.</p>
      <div className="flex flex-wrap gap-3"><Button asChild><Link to="/my/shipments"><Package />My Shipments</Link></Button><Button variant="outline" onClick={() => { form.reset(savedDefaults()); setValue("date", today); requestId.current = crypto.randomUUID(); save.reset(); setConfirmed(null); }}>Request another pickup</Button></div>
    </div>
  </>;
  return <form noValidate className="mx-auto max-w-5xl space-y-4 pb-8" onSubmit={handleSubmit(data => {
    if (data.date < localDate()) { form.setError("date", { message: "Choose today or a future pickup date." }); form.setFocus("date"); return; }
    save.reset(); setReview(data);
  }, () => toast.error("Please check the highlighted fields."))}>
    <PageHeader title="Request a Pickup" crumbs={[{ label: "My account" }, { label: "Request a Pickup" }]} />
    <div className="flex flex-wrap justify-between gap-2 border-b pb-4 text-sm"><span className="font-medium">{PORTAL_CUSTOMER.name} <span className="text-muted-foreground">· {PORTAL_CUSTOMER.account}</span></span><span className="text-muted-foreground">Charges awaiting quote</span></div>
    <Section title="Pickup details" tone="info" icon={<CalendarClock className="h-4 w-4" />}>
      <div className="grid gap-4 sm:grid-cols-3"><Field label="Preferred date" error={errors.date?.message}><Input type="date" min={today} {...register("date")} /></Field><Field label="From" error={errors.startTime?.message}><Input type="time" {...register("startTime")} /></Field><Field label="Until" error={errors.endTime?.message}><Input type="time" {...register("endTime")} /></Field></div>
      <p className="mt-3 text-xs text-muted-foreground">Pickup window is subject to confirmation.</p>
    </Section>
    <Section title="Pickup address" tone="success" icon={<MapPin className="h-4 w-4" />}>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Street address" error={errors.address?.message}><Input list="pickup-addresses" autoComplete="address-line1" {...register("address")} onChange={event => { setValue("address", event.target.value, { shouldDirty: true }); chooseAddress(event.target.value); }} /><datalist id="pickup-addresses">{pickupAddresses.map(address => <option key={address.address} value={address.address}>{address.city}, {address.state} {address.zip}</option>)}</datalist></Field><Field label="Apartment / unit (optional)"><Input autoComplete="address-line2" {...register("address2")} /></Field><Field label="City" error={errors.city?.message}><Input autoComplete="address-level2" {...register("city")} /></Field><div className="grid grid-cols-2 gap-3"><Field label="State" error={errors.state?.message}><Input autoComplete="address-level1" maxLength={2} {...register("state")} /></Field><Field label="ZIP code" error={errors.zip?.message}><Input autoComplete="postal-code" inputMode="numeric" {...register("zip")} /></Field></div><Field label="Contact phone" error={errors.phone?.message}><Input type="tel" autoComplete="tel" {...register("phone")} /></Field><Field label="Country"><Input readOnly value="USA" /></Field><Field label="Pickup instructions (optional)" className="sm:col-span-2" error={errors.instructions?.message}><Textarea rows={3} placeholder="Gate code, access details, call on arrival…" {...register("instructions")} /></Field></div>
    </Section>
    <Section title="Recipient & destination" tone="warning" icon={<User className="h-4 w-4" />}>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Recipient name" error={errors.recipient?.message}><Input {...register("recipient")} /></Field><Field label="Recipient phone" error={errors.recipientPhone?.message}><Input type="tel" placeholder="Include country code" {...register("recipientPhone")} /></Field><Field label="Recipient address" error={errors.recipientAddress?.message}><Input {...register("recipientAddress")} /></Field><Field label="Recipient city" error={errors.recipientCity?.message}><Input {...register("recipientCity")} /></Field>{selector("port", "Destination port", PORTS.map(port => port.name))}<Field label="Destination country"><Input readOnly value={selectedPort?.country ?? ""} /></Field>{selector("deliveryType", "Delivery service", ["Door to Port", "Door to Door"])}{selector("serviceType", "Shipping service", ["Ocean", "Air"])}</div>
    </Section>
    <Section title="Cargo" tone="danger" icon={<Package className="h-4 w-4" />}>
      <div className="divide-y">{lines.fields.map((line, index) => <div key={line.id} className="grid grid-cols-2 gap-3 py-4 first:pt-0 sm:grid-cols-[minmax(0,1fr)_80px_120px_36px]"><Field label={`Item ${index + 1} description`} error={errors.items?.[index]?.commodity?.message} className="col-span-2 sm:col-span-1"><Input placeholder="Barrel – household goods" {...register(`items.${index}.commodity`)} /></Field><Field label="Quantity" error={errors.items?.[index]?.qty?.message}><Input type="number" min={1} step={1} {...register(`items.${index}.qty`, { valueAsNumber: true })} /></Field><Field label="Weight (lb / item)" error={errors.items?.[index]?.weight?.message}><Input type="number" min={0} step="any" {...register(`items.${index}.weight`, { valueAsNumber: true })} /></Field><Button className="self-end" type="button" size="icon" variant="ghost" aria-label={`Remove item ${index + 1}`} disabled={lines.fields.length === 1} onClick={() => lines.remove(index)}><Trash2 /></Button></div>)}</div><Button type="button" variant="outline" onClick={() => lines.append({ qty: 1, commodity: "", weight: 0 })}><Plus />Add item</Button>
      <div className="mt-5 border-t pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-medium">Cargo photos <span className="text-muted-foreground">(optional)</span></h3><Button asChild type="button" variant="outline" size="sm" disabled={readingPhotos || values.photos.length >= 4}><label className="cursor-pointer"><Upload />{readingPhotos ? "Reading photos…" : "Add photos"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={readingPhotos || values.photos.length >= 4} onChange={event => { void addPhotos(event.target.files); event.target.value = ""; }} /></label></Button></div><p className="mt-2 text-xs text-muted-foreground">Up to 4 photos · JPG, PNG or WebP · 5 MB each</p>{photoError && <p role="alert" className="mt-2 text-sm text-brand-danger">{photoError}</p>}<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{values.photos.map((photo, index) => <figure key={`${photo.name}-${index}`} className="min-w-0"><img src={photo.dataUrl} alt={`Cargo photo ${index + 1}`} className="aspect-square w-full rounded-md border object-cover" /><figcaption className="mt-1 flex items-center gap-1"><span className="min-w-0 flex-1 truncate text-xs">{photo.name}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove photo ${index + 1}`} onClick={() => setValue("photos", values.photos.filter((_, at) => at !== index))}><Trash2 /></Button></figcaption></figure>)}</div></div>
    </Section>
    <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t bg-background py-3"><p className="text-xs text-muted-foreground">Demo request · session-only</p><Button type="submit" disabled={readingPhotos}><Truck />Review pickup</Button></div>
    <Dialog open={!!review} onOpenChange={open => !open && !save.isPending && setReview(null)}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Review pickup request</DialogTitle><DialogDescription>Check your details before submitting. No payment is required.</DialogDescription></DialogHeader>{review && <><dl className="space-y-3 text-sm"><div><dt className="font-medium">Preferred window</dt><dd>{review.date} · {review.startTime}–{review.endTime}</dd></div><div><dt className="font-medium">Pickup</dt><dd className="break-words">{review.address} {review.address2}, {review.city}, {review.state} {review.zip}</dd><dd>{review.phone}</dd></div><div><dt className="font-medium">Recipient</dt><dd className="break-words">{review.recipient} · {review.recipientPhone}</dd><dd className="break-words">{review.recipientAddress}, {review.recipientCity}</dd><dd>{review.port} · {review.deliveryType} · {review.serviceType}</dd></div><div><dt className="font-medium">Cargo</dt>{review.items.map((item, index) => <dd key={index} className="break-words">{item.qty} × {item.commodity} · {item.weight} lb / item</dd>)}<dd>{review.photos.length} photos</dd></div>{review.instructions && <div><dt className="font-medium">Instructions</dt><dd className="break-words">{review.instructions}</dd></div>}</dl>{save.error && <p role="alert" className="text-sm text-brand-danger">{save.error instanceof Error ? save.error.message : "Could not submit the request. Please try again."}</p>}<DialogFooter><Button variant="outline" disabled={save.isPending} onClick={() => setReview(null)}>Edit details</Button><Button disabled={save.isPending} onClick={() => save.mutate(review)}>{save.isPending ? <Loader2 className="animate-spin" /> : <Truck />}{save.isPending ? "Submitting…" : "Submit request"}</Button></DialogFooter></>}</DialogContent></Dialog>
  </form>;
}
