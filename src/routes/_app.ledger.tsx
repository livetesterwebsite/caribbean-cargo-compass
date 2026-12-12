import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getPayments, ledger, reversePayment } from "@/api/payments";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/ledger")({ head: () => pageHead("Ledger", "Charges, collections and balances by BOL."), component: LedgerPage });
const money = (n: number) => `$${n.toFixed(2)}`;

function LedgerPage() {
  const cache = useQueryClient();
  const book = useQuery({ queryKey: ["ledger"], queryFn: async () => ledger() });
  const payments = useQuery({ queryKey: ["payments"], queryFn: getPayments });
  const reverse = useMutation({ mutationFn: async (id: string) => reversePayment(id), onSuccess: async () => { await cache.invalidateQueries(); toast.success("Payment reversed"); }, onError: e => toast.error(e.message) });
  const t = book.data;
  return <>
    <PageHeader title="Ledger" crumbs={[{ label: "Finance" }, { label: "Ledger" }]} />
    {t && <dl className="mb-6 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">{([["Charged", t.charged], ["Collected", t.collected], ["Outstanding", t.outstanding], ["Customer credit", t.credit]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{money(v)}</dd></div>)}</dl>}
    <DataTable id="ledger" data={t?.rows ?? []} loading={book.isLoading} filterColumns={["port", "status"]} columns={[
      { accessorKey: "bol", header: "BOL" }, { accessorKey: "customer", header: "Customer" }, { accessorKey: "port", header: "Port" }, { accessorKey: "status", header: "Status" },
      ...(["charged", "collected", "outstanding", "credit"] as const).map(k => ({ id: k, header: k[0]!.toUpperCase() + k.slice(1), accessorFn: (r: { charged: number; collected: number; outstanding: number; credit: number }) => money(r[k]) })),
    ]} />
    <h2 className="mb-3 mt-8 text-lg font-medium">Payment entries</h2>
    <DataTable id="ledger-payments" data={payments.data ?? []} loading={payments.isLoading} columns={[
      { accessorKey: "id", header: "Receipt" }, { accessorKey: "date", header: "Date" }, { accessorKey: "bol", header: "BOL" }, { accessorKey: "type", header: "Type" },
      { id: "amount", header: "Amount", accessorFn: p => money(p.amount) },
      { id: "action", header: "Action", cell: ({ row: { original: p } }) => p.amount > 0 && !payments.data?.some(x => x.type === `Reversal of ${p.id}`) ? <Button size="sm" variant="ghost" disabled={reverse.isPending} onClick={() => reverse.mutate(p.id)}>Reverse</Button> : null },
    ]} />
  </>;
}
