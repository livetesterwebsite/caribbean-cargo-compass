import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { applyStorage, getFeeSettings, getStorageReport, updateFeeSettings } from "@/api/fees";
import { storedSince } from "@/api/fee-settings";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/storage")({ head: () => pageHead("Storage Fees", "Cargo in the warehouse, free days left and storage charges."), component: StoragePage });
const labels = { freeDays: "Free days", dailyFee: "Daily fee ($)", monthlyCap: "Monthly cap ($)", perCuFtDay: "$ per cu ft per day", cuFtThreshold: "Large cargo from (cu ft)", collectPct: "Collect fee (%)", collectMin: "Collect minimum ($)" } as const;

function StoragePage() {
  const cache = useQueryClient();
  const report = useQuery({ queryKey: ["storage"], queryFn: getStorageReport });
  const settings = useQuery({ queryKey: ["fee-settings"], queryFn: getFeeSettings });
  const refresh = () => cache.invalidateQueries();
  const apply = useMutation({ mutationFn: async (id: string) => applyStorage(id), onSuccess: async () => { await refresh(); toast.success("Storage charge added to the BOL"); }, onError: e => toast.error(e.message) });
  const save = useMutation({ mutationFn: async (v: { key: string; value: number }) => updateFeeSettings({ [v.key]: v.value }), onSuccess: refresh, onError: e => { toast.error(e.message); refresh(); } });
  return <>
    <PageHeader title="Storage Fees" crumbs={[{ label: "Warehouse" }, { label: "Storage Fees" }]} />
    <p className="mb-3 max-w-3xl text-sm text-muted-foreground">Cargo up to the size limit pays the daily fee, capped per 30-day month. Larger cargo pays per cubic foot per day. Confirm this reading of the terms with the client.</p>
    <div className="mb-6 grid max-w-4xl gap-3 sm:grid-cols-4">{settings.data && (Object.keys(labels) as (keyof typeof labels)[]).map(k => <Field key={k} label={labels[k]}><Input type="number" min={0} step="0.01" defaultValue={settings.data[k]} onBlur={e => { const v = Number(e.target.value); if (v !== settings.data[k]) save.mutate({ key: k, value: v }); }} /></Field>)}</div>
    <DataTable id="storage" data={report.data ?? []} loading={report.isLoading} columns={[
      { id: "bol", header: "BOL", accessorFn: r => r.order.bol }, { id: "customer", header: "Customer", accessorFn: r => r.order.shipper },
      { id: "since", header: "Stored since", accessorFn: r => storedSince(r.order) }, { accessorKey: "days", header: "Days" },
      { id: "left", header: "Free days left", accessorFn: r => r.freeDaysLeft },
      { id: "due", header: "Storage due", accessorFn: r => `$${r.amount.toFixed(2)}` },
      { id: "applied", header: "On BOL", accessorFn: r => `$${(r.order.storageFee ?? 0).toFixed(2)}` },
      { id: "act", header: "Action", cell: ({ row: { original: r } }) => <Button size="sm" variant="outline" disabled={r.amount <= 0 || r.amount === (r.order.storageFee ?? 0) || apply.isPending} onClick={() => apply.mutate(r.order.id)}>Add to BOL</Button> },
    ]} />
  </>;
}
