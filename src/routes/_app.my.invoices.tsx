import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Download, Eye, FileText, Receipt, Search, CheckCircle2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { createMyPayment, getMyInvoices, getMyPayments } from "@/api/customer-payments";
import type { Invoice } from "@/api/invoices";
import type { Payment } from "@/api/payments";
import { InvoiceDetail, money } from "@/components/app/InvoiceDetail";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { customerFinancePdf } from "@/lib/customer-finance-pdf";
import { deliverFile } from "@/lib/download";
import { pageHead } from "@/lib/page-head";

const invoiceQuery = queryOptions({ queryKey: ["invoices", "mine"], queryFn: getMyInvoices });
const paymentQuery = queryOptions({ queryKey: ["payments/", "mine"], queryFn: getMyPayments });
export const Route = createFileRoute("/_app/my/invoices")({
  head: () => pageHead("My Invoices & Payments", "View your shipment invoices, pay balances in the demo and download payment receipts."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(invoiceQuery), context.queryClient.ensureQueryData(paymentQuery)]),
  pendingComponent: Pending,
  component: Page,
});

function Pending() {
  return <div className="space-y-4"><Skeleton className="h-10 w-64" /><div className="grid gap-4 sm:grid-cols-3">{[1, 2, 3].map((id) => <Skeleton key={id} className="h-28" />)}</div><Skeleton className="h-64" /></div>;
}
async function download(record: Invoice | Payment) {
  try { await deliverFile(customerFinancePdf(record), `${record.id}.pdf`); }
  catch { toast.error("The PDF could not be downloaded. Please try again."); }
}

function Page() {
  const { data: invoices } = useSuspenseQuery(invoiceQuery);
  const { data: payments } = useSuspenseQuery(paymentQuery);
  const [tab, setTab] = useState<"Invoices" | "Receipts">("Invoices");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [payId, setPayId] = useState<string | null>(null);
  const preview = invoices.find((invoice) => invoice.id === previewId);
  const paying = invoices.find((invoice) => invoice.id === payId);
  const payable = invoices.filter((invoice) => invoice.status !== "Draft" && invoice.balance > 0);
  const balance = payable.reduce((sum, invoice) => sum + invoice.balance, 0);
  const overdue = payable.filter((invoice) => invoice.status === "Overdue").reduce((sum, invoice) => sum + invoice.balance, 0);
  const matches = (value: string) => value.toLowerCase().includes(search.trim().toLowerCase());
  const list = invoices.filter((invoice) => matches(`${invoice.id} ${invoice.bol}`) && (filter === "All" || (filter === "Outstanding" ? invoice.balance > 0 && invoice.status !== "Draft" : invoice.status === filter)));
  const receipts = payments.filter((payment) => matches(`${payment.id} ${payment.bol} ${payment.type}`));
  return <>
    <PageHeader title="Invoices & Payments" crumbs={[{ label: "My account" }, { label: "Invoices & Payments" }]} />
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <div className="card-soft border-l-4 border-primary p-4"><p className="text-xs text-muted-foreground">Outstanding balance · USD</p><p className="mt-2 text-xl font-semibold">{money(balance)}</p><p className="mt-1 text-xs text-muted-foreground">{payable.length} invoices to pay</p></div>
      <div className="card-soft border-l-4 border-brand-danger p-4"><p className="text-xs text-muted-foreground">Overdue · USD</p><p className="mt-2 text-xl font-semibold text-brand-danger">{money(overdue)}</p></div>
      <div className="card-soft col-span-2 border-l-4 border-brand-success p-4 lg:col-span-1"><p className="text-xs text-muted-foreground">Paid invoices</p><p className="mt-2 text-xl font-semibold">{invoices.filter((invoice) => invoice.status === "Paid").length}</p></div>
    </div>
    <p className="mb-5 flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground"><CreditCard className="mt-0.5 h-4 w-4 shrink-0" />Demo payments only. No real card is charged; changes last for this session.</p>
    <div className="mb-4 flex flex-wrap gap-2 border-b pb-3" role="group" aria-label="Finance view">{(["Invoices", "Receipts"] as const).map((item) => <Button key={item} variant={tab === item ? "default" : "ghost"} aria-pressed={tab === item} onClick={() => setTab(item)}>{item === "Invoices" ? <FileText /> : <Receipt />}{item}{item === "Receipts" && ` (${payments.length})`}</Button>)}</div>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search invoices and receipts" className="pl-9" placeholder="Search invoice, receipt or BOL" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {tab === "Invoices" && <Select value={filter} onValueChange={setFilter}><SelectTrigger className="sm:w-48" aria-label="Invoice status"><SelectValue /></SelectTrigger><SelectContent>{["All", "Outstanding", "Overdue", "Paid", "Partial", "Sent", "Draft"].map((status) => <SelectItem key={status} value={status}>{status === "All" ? "All invoices" : status}</SelectItem>)}</SelectContent></Select>}
    </div>
    {tab === "Invoices" ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((invoice) => <article key={invoice.id} className="card-soft flex flex-col p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{invoice.id}</h2><StatusBadge status={invoice.status} /></div>
      <p className="mt-1 text-sm text-muted-foreground">{invoice.bol}</p>
      <dl className="my-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Issued</dt><dd>{invoice.issued}</dd></div><div><dt className="text-xs text-muted-foreground">Due</dt><dd>{invoice.due}</dd></div><div><dt className="text-xs text-muted-foreground">Invoice total</dt><dd>{money(invoice.total)}</dd></div><div><dt className="text-xs text-muted-foreground">Balance due</dt><dd className={`font-semibold ${invoice.balance ? "text-brand-danger" : "text-brand-success"}`}>{money(invoice.balance)}</dd></div></dl>
      <div className="mt-auto flex flex-wrap gap-2 border-t pt-3"><Button variant="ghost" size="sm" onClick={() => setPreviewId(invoice.id)}><Eye />Details</Button><Button variant="outline" size="sm" onClick={() => void download(invoice)} aria-label={`Download ${invoice.id}`}><Download />PDF</Button>{invoice.balance > 0 && invoice.status !== "Draft" && <Button size="sm" onClick={() => setPayId(invoice.id)}><CreditCard />Pay Now</Button>}</div>
      {invoice.status === "Draft" && <p className="mt-3 text-xs text-muted-foreground">Payment opens when your invoice is issued.</p>}
    </article>)}{list.length === 0 && <Empty icon="invoice" onClear={() => { setSearch(""); setFilter("All"); }} />}</div> : <div className="space-y-3">{receipts.map((payment) => <article key={payment.id} className="card-soft flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><Receipt className="mt-1 h-5 w-5 shrink-0 text-brand-success" /><div className="min-w-0"><h2 className="font-semibold">{payment.id} · {money(payment.amount)}</h2><p className="break-words text-sm text-muted-foreground">{payment.bol} · {payment.date} · {payment.type}</p></div></div><Button variant="outline" size="sm" onClick={() => void download(payment)}><Download />Download receipt</Button></article>)}{receipts.length === 0 && <Empty icon="receipt" onClear={() => setSearch("")} />}</div>}
    <Sheet open={!!preview} onOpenChange={(open) => !open && setPreviewId(null)}><SheetContent className="w-full overflow-y-auto sm:max-w-lg">{preview && <><InvoiceDetail inv={preview} staff={false} /><div className="mt-5 flex flex-wrap gap-2"><Button variant="outline" onClick={() => void download(preview)}><Download />Download invoice</Button>{preview.balance > 0 && preview.status !== "Draft" && <Button onClick={() => { setPayId(preview.id); setPreviewId(null); }}><CreditCard />Pay Now</Button>}<Button asChild variant="link"><Link to="/my/shipments">My Shipments</Link></Button></div></>}</SheetContent></Sheet>
    {paying && <PayDialog key={paying.id} invoice={paying} onClose={() => setPayId(null)} />}
  </>;
}
function Empty({ icon, onClear }: { icon: "invoice" | "receipt"; onClear: () => void }) {
  return <div className="col-span-full py-12 text-center"><Wallet className="mx-auto h-10 w-10 text-brand-info" /><h2 className="mt-4 font-semibold">No {icon === "invoice" ? "invoices" : "receipts"} found</h2><Button variant="link" onClick={onClear}>Clear filters</Button></div>;
}
function PayDialog({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const cache = useQueryClient();
  const [amount, setAmount] = useState(invoice.balance.toFixed(2));
  const [card, setCard] = useState("success");
  const [requestId] = useState(() => crypto.randomUUID());
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const numeric = Number(amount);
  const valid = Number.isFinite(numeric) && numeric > 0 && numeric <= invoice.balance && /^\d+(\.\d{1,2})?$/.test(amount);
  const save = useMutation({
    mutationFn: () => {
      if (card === "decline") throw new Error("The demo card was declined. Choose the approved demo card and try again.");
      return createMyPayment({ orderId: invoice.orderId, amount: numeric, requestId });
    },
    onSuccess: async (payment) => {
      setReceipt(payment);
      await Promise.all([cache.invalidateQueries({ queryKey: ["orders"] }), cache.invalidateQueries({ queryKey: ["invoices"] }), cache.invalidateQueries({ queryKey: ["payments/"] })]);
    },
  });
  return <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}><DialogContent className="max-h-[94vh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
    <DialogHeader><DialogTitle>{receipt ? "Payment recorded" : "Pay invoice"}</DialogTitle><DialogDescription>{invoice.id} · {invoice.bol} · Demo only</DialogDescription></DialogHeader>
    {receipt ? <><div className="py-4 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-brand-success" /><p className="mt-3 text-2xl font-semibold">{money(receipt.amount)}</p><p className="mt-2 text-sm">Receipt {receipt.id}</p><p className="mt-2 text-sm text-muted-foreground">Remaining balance: {money(invoice.balance)}</p><p className="mt-2 text-xs text-muted-foreground">No real money was charged.</p></div><DialogFooter className="gap-2"><Button variant="outline" onClick={() => void download(receipt)}><Download />Download receipt</Button><Button onClick={onClose}>Done</Button></DialogFooter></> : <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (valid && !save.isPending) save.mutate(); }}>
      <div className="flex justify-between border-b pb-3 text-sm"><span>Balance due · USD</span><strong>{money(invoice.balance)}</strong></div>
      <div className="space-y-2"><Label htmlFor="pay-amount">Payment amount (USD)</Label><Input id="pay-amount" inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); save.reset(); }} aria-invalid={!valid} aria-describedby={!valid ? "amount-error" : undefined} disabled={save.isPending} />{!valid && <p id="amount-error" role="alert" className="text-sm text-destructive">Enter an amount from $0.01 to {money(invoice.balance)}, with up to two decimal places.</p>}</div>
      <div className="space-y-2"><Label>Demo card</Label><Select value={card} onValueChange={(value) => { setCard(value); save.reset(); }} disabled={save.isPending}><SelectTrigger aria-label="Demo card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="success">Visa •••• 4242 — approved</SelectItem><SelectItem value="decline">Visa •••• 0002 — declined</SelectItem></SelectContent></Select></div>
      <p className="text-xs text-muted-foreground">Simulated card payment. Do not enter real card details.</p>
      {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
      <DialogFooter className="gap-2"><Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>Cancel</Button><Button type="submit" disabled={!valid || save.isPending}><CreditCard />{save.isPending ? "Processing…" : `Pay ${money(valid ? numeric : 0)}`}</Button></DialogFooter>
    </form>}
  </DialogContent></Dialog>;
}
