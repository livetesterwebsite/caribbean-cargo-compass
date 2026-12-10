import { createFileRoute } from "@tanstack/react-router";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, MapPin, Plus, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { getMyProfile, profileSchema, updateMyProfile, type ProfileInput } from "@/api/customer-profile";
import { PORTAL_CUSTOMER } from "@/api/invoices";
import { PageHeader } from "@/components/app/PageHeader";
import { Field, Section } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/my/profile")({ head: () => pageHead("Profile", "Manage your contact details, pickup addresses and shipment notifications."), component: ProfilePage });

const channels = [["whatsapp", "WhatsApp"], ["sms", "SMS"], ["email", "Email"]] as const;
const header = <PageHeader title="Profile" crumbs={[{ label: "My account" }, { label: "Profile" }]} />;

function ProfilePage() {
  const profile = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile });
  if (profile.data) return <ProfileForm initial={profile.data} />;
  return <>{header}<p role="status" className="text-muted-foreground">{profile.isError ? "Your profile could not be loaded. Reload the page to try again." : "Loading your profile…"}</p></>;
}

function ProfileForm({ initial }: { initial: ProfileInput }) {
  const cache = useQueryClient();
  const { register, control, watch, setValue, reset, handleSubmit, formState: { errors, isDirty } } = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const addresses = useFieldArray({ control, name: "addresses" });
  const notify = watch("notify");
  const save = useMutation({ mutationFn: updateMyProfile, onSuccess: data => { cache.setQueryData(["my-profile"], data); reset(data); toast.success("Profile saved"); }, onError: () => toast.error("Profile not saved. Please try again.") });
  const listError = errors.addresses?.root?.message ?? errors.addresses?.message;

  return <>
    {header}
    <form noValidate onSubmit={handleSubmit(data => save.mutate(data))} className="mx-auto grid max-w-3xl gap-4">
      <Section title="Contact details" tone="success" icon={<User className="h-4 w-4" />}>
        <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-3">
          {([["Name", PORTAL_CUSTOMER.name], ["Account", PORTAL_CUSTOMER.account], ["Email", PORTAL_CUSTOMER.email]] as const).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>)}
        </dl>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone" error={errors.phone?.message}><Input type="tel" autoComplete="tel" {...register("phone")} /></Field>
          <Field label="Alternate phone (optional)" error={errors.altPhone?.message}><Input type="tel" {...register("altPhone")} /></Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">To change your name or email, contact your shipping company.</p>
      </Section>

      <Section title="Pickup addresses" tone="info" icon={<MapPin className="h-4 w-4" />} actions={<Button type="button" size="sm" variant="outline" onClick={() => addresses.append({ address: "", city: "", state: "", zip: "" })}><Plus className="h-4 w-4" />Add address</Button>}>
        <div className="grid gap-4">
          {addresses.fields.map((item, i) => <fieldset key={item.id} className="grid gap-3 border-b pb-4 sm:grid-cols-6">
            <legend className="sr-only">Address {i + 1}</legend>
            <Field label="Street address" className="sm:col-span-6" error={errors.addresses?.[i]?.address?.message}><Input {...register(`addresses.${i}.address`)} /></Field>
            <Field label="City" className="sm:col-span-3" error={errors.addresses?.[i]?.city?.message}><Input {...register(`addresses.${i}.city`)} /></Field>
            <Field label="State" error={errors.addresses?.[i]?.state?.message}><Input maxLength={2} {...register(`addresses.${i}.state`)} /></Field>
            <Field label="ZIP" className="sm:col-span-2" error={errors.addresses?.[i]?.zip?.message}><Input inputMode="numeric" maxLength={5} {...register(`addresses.${i}.zip`)} /></Field>
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-6">
              {i === 0 ? <span className="text-xs font-medium text-brand-primary">Default pickup address</span> : <Button type="button" size="sm" variant="ghost" onClick={() => addresses.move(i, 0)}>Make default</Button>}
              {addresses.fields.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => addresses.remove(i)} aria-label={`Remove address ${i + 1}`}><Trash2 className="h-4 w-4" />Remove</Button>}
            </div>
          </fieldset>)}
          {listError && <p role="alert" className="text-xs text-brand-danger">{listError}</p>}
        </div>
      </Section>

      <Section title="Shipment notifications" tone="warning" icon={<Bell className="h-4 w-4" />}>
        {channels.map(([key, label]) => <label key={key} className="flex items-center justify-between py-2 text-sm">{label}<Switch checked={notify[key]} onCheckedChange={v => setValue(`notify.${key}`, v, { shouldDirty: true })} /></label>)}
      </Section>

      <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-card p-3">
        <span className="mr-auto text-xs text-muted-foreground">{isDirty ? "Unsaved changes" : ""}</span>
        <Button type="button" variant="outline" disabled={!isDirty || save.isPending} onClick={() => reset()}>Discard</Button>
        <Button type="submit" disabled={!isDirty || save.isPending}>{save.isPending ? "Saving…" : "Save changes"}</Button>
      </div>
    </form>
  </>;
}
