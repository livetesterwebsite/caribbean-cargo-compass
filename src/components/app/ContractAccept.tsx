import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { acceptContract, CONTRACT_TEXT } from "@/api/compliance";
import type { Order } from "@/mocks/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ContractAccept({ order }: { order: Order }) {
  const cache = useQueryClient();
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  if (order.contract) return <p className="text-sm">Contract of carriage accepted by {order.contract.name} on {new Date(order.contract.at).toLocaleDateString()} ({order.contract.version}).</p>;
  if (order.status === "Cancelled") return null;
  return <form className="space-y-2 text-sm" onSubmit={async e => { e.preventDefault(); try { await acceptContract(order.id, name, agreed); await cache.invalidateQueries(); toast.success("Contract accepted"); } catch (err) { toast.error(err instanceof Error ? err.message : "Could not accept"); } }}>
    <p className="rounded border bg-muted/40 p-2">{CONTRACT_TEXT}</p>
    <label className="flex items-center gap-2"><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />I accept the contract of carriage</label>
    <Input aria-label="Shipper's full name" placeholder={`Type "${order.shipper}" to sign`} value={name} onChange={e => setName(e.target.value)} />
    <Button size="sm" type="submit">Accept contract</Button>
  </form>;
}
