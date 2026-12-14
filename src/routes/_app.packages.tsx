import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getPlans, updatePlan, type Plan } from "@/api/billing-admin";
import { PageHeader } from "@/components/app/PageHeader";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/packages")({ head: () => pageHead("Packages", "Plan prices, included limits and features."), component: PackagesPage });
const FEATURES = [["courier", "Courier"], ["deliveries", "Deliveries and empties"], ["palletScan", "Pallet scan (AI)"], ["whatsapp", "WhatsApp alerts"]] as const;
const NUMBERS = [["monthlyPrice", "Monthly price ($)"], ["includedUsers", "Users included"], ["includedOrders", "Orders included per month"]] as const;

function PackagesPage() {
  const cache = useQueryClient();
  const plans = useQuery({ queryKey: ["plans"], queryFn: getPlans });
  const save = useMutation({ mutationFn: async (v: { name: Plan["name"]; patch: Parameters<typeof updatePlan>[1] }) => updatePlan(v.name, v.patch), onSuccess: () => cache.invalidateQueries(), onError: (e: Error) => { toast.error(e.message); cache.invalidateQueries(); } });
  return <>
    <PageHeader title="Packages" crumbs={[{ label: "Platform" }, { label: "Packages" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">A price change applies to invoices created after the change. Invoices already created keep their price. Figures here are samples until the client sets the real plans.</p>
    <div className="grid gap-4 lg:grid-cols-3">
      {plans.data?.map(p => <section key={p.name} aria-label={`${p.name} plan`} className="space-y-3 border p-4 text-sm">
        <h2 className="text-lg font-medium">{p.name}</h2>
        {NUMBERS.map(([k, label]) => <label key={k} className="block">{label}<Input type="number" min={0} step={k === "monthlyPrice" ? "0.01" : "1"} defaultValue={p[k]} onBlur={e => { const v = Number(e.target.value); if (v !== p[k]) save.mutate({ name: p.name, patch: { [k]: v } }); }} /></label>)}
        <fieldset><legend className="mb-1 font-medium">Included features</legend>
          {FEATURES.map(([k, label]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={p.features[k]} onChange={e => save.mutate({ name: p.name, patch: { features: { [k]: e.target.checked } } })} />{label}</label>)}
        </fieldset>
      </section>)}
    </div>
  </>;
}
