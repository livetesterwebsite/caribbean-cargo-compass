import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Mail, MessageCircle, Link2, Printer } from "lucide-react";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import type { Invoice } from "@/api/invoices";

export const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function InvoiceDetail({ inv, staff = true }: { inv: Invoice; staff?: boolean }) {
  const payLink = `${typeof location !== "undefined" ? location.origin : ""}/pay/${inv.id}`;
  return <>
    <SheetHeader><SheetTitle className="flex items-center gap-2">{inv.id} <StatusBadge status={inv.status} /></SheetTitle><SheetDescription>{inv.customer} · {inv.bol} · Due {inv.due}</SheetDescription></SheetHeader>
    <table className="mt-4 w-full text-sm"><tbody>
      {inv.lines.map((l, i) => <tr key={i} className="border-b"><td className="py-2">{l.label}</td><td className={`py-2 text-right ${l.amount < 0 ? "text-brand-success" : ""}`}>{money(l.amount)}</td></tr>)}
      <tr><td className="pt-3">Tax (exports, 0%)</td><td className="pt-3 text-right">{money(0)}</td></tr>
      <tr className="font-semibold"><td className="pt-2">Total</td><td className="pt-2 text-right">{money(inv.total)}</td></tr>
      <tr><td>Paid</td><td className="text-right">−{money(inv.paid)}</td></tr>
      <tr className="font-semibold"><td>Balance due</td><td className={`text-right ${inv.balance ? "text-brand-danger" : "text-brand-success"}`}>{money(inv.balance)}</td></tr>
    </tbody></table>
    {staff && <div className="mt-6 space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => toast.success(`Invoice emailed to ${inv.customer} (demo)`)}><Mail />Send email</Button>
        <Button variant="outline" onClick={() => toast.success(`Invoice sent by WhatsApp to ${inv.phone} (demo)`)}><MessageCircle />WhatsApp</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer />Print</Button>
      </div>
      {inv.balance > 0 && <div className="rounded-md border bg-muted/40 p-3 text-sm"><p className="flex items-center gap-1 font-medium"><Link2 className="h-4 w-4" />Pay Online link preview</p><p className="mt-1 break-all text-muted-foreground">{payLink}</p><p className="mt-1 text-xs text-muted-foreground">Demo only — online payments aren't connected yet.</p></div>}
      <Button asChild variant="link" className="px-0"><Link to="/orders/$id" params={{ id: inv.orderId }}>Open BOL {inv.bol}</Link></Button>
    </div>}
  </>;
}
