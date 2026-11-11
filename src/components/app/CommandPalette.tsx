import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { flattenNav } from "@/config/nav";
import { getOrders } from "@/api/orders";
import { FileText, ArrowRight } from "lucide-react";

export function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const navigate = useNavigate();
  const { data: orders } = useQuery({ queryKey: ["orders"], queryFn: getOrders, enabled: open });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen(!open); } };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [open, setOpen]);
  const go = (url: string) => { setOpen(false); navigate({ to: "/$", params: { _splat: url.slice(1) } }); };
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Jump to a screen or BOL…" />
      <CommandList>
        <CommandEmpty>No matches.</CommandEmpty>
        <CommandGroup heading="Screens">
          {flattenNav().map((n) => <CommandItem key={n.url} value={`${n.title} ${n.group}`} onSelect={() => go(n.url)}><ArrowRight />{n.title}<span className="ml-auto text-xs text-muted-foreground">{n.group}</span></CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Bills of lading">
          {orders?.slice(0, 40).map((o) => <CommandItem key={o.id} value={`${o.bol} ${o.shipper} ${o.consignee} ${o.container ?? ""}`} onSelect={() => go(`/orders/${o.id}`)}><FileText />{o.bol}<span className="ml-auto text-xs text-muted-foreground">{o.shipper}</span></CommandItem>)}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
