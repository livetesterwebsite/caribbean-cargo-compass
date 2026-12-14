import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getPriceLog, getPrices, setPrice, type PriceKey } from "@/api/billing-admin";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/pricing")({ head: () => pageHead("Pricing Management", "Usage fees charged to companies, with a change history."), component: PricingPage });
const ROWS: [PriceKey, string][] = [["extraOrder", "Each order above the plan limit ($)"], ["extraUser", "Each user above the plan limit, per month ($)"], ["whatsappMessage", "Each WhatsApp message ($)"], ["aiScan", "Each AI label or pallet scan ($)"]];
const label = (k: PriceKey) => ROWS.find(r => r[0] === k)![1];

function PricingPage() {
  const cache = useQueryClient();
  const prices = useQuery({ queryKey: ["prices"], queryFn: getPrices });
  const log = useQuery({ queryKey: ["price-log"], queryFn: getPriceLog });
  const save = useMutation({ mutationFn: async (v: { key: PriceKey; value: number }) => setPrice(v.key, v.value, "Super Admin"), onSuccess: async () => { await cache.invalidateQueries(); toast.success("Price saved"); }, onError: (e: Error) => { toast.error(e.message); cache.invalidateQueries(); } });
  return <>
    <PageHeader title="Pricing Management" crumbs={[{ label: "Platform" }, { label: "Pricing Management" }]} />
    <p className="mb-4 max-w-3xl text-sm text-muted-foreground">Order and user fees are charged on company invoices. WhatsApp and AI scan prices are recorded for future usage billing and are not on invoices yet.</p>
    <div className="mb-8 grid max-w-3xl gap-3">
      {prices.data && ROWS.map(([k, text]) => <label key={k} className="flex items-center justify-between gap-4 text-sm">{text}<Input aria-label={text} className="w-28" type="number" min={0} step="0.01" defaultValue={prices.data[k]} onBlur={e => { const v = Number(e.target.value); if (v !== prices.data[k]) save.mutate({ key: k, value: v }); }} /></label>)}
    </div>
    <h2 className="mb-3 text-lg font-medium">Price history</h2>
    <DataTable id="price-log" data={log.data ?? []} loading={log.isLoading} columns={[
      { id: "at", header: "Changed", accessorFn: r => new Date(r.at).toLocaleString() }, { id: "what", header: "Price", accessorFn: r => label(r.key) },
      { id: "from", header: "From", accessorFn: r => `$${r.from}` }, { id: "to", header: "To", accessorFn: r => `$${r.to}` }, { accessorKey: "user", header: "By" },
    ]} />
  </>;
}
