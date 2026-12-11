import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addSailing, getSailings, isOpen, type Sailing } from "@/api/sailings";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PORTS } from "@/mocks/data";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/sailings")({ head: () => pageHead("Sailing Schedule", "Sailings with cargo cut-off, departure and arrival dates."), component: SailingsPage });

const inputs = [["vessel", "Vessel", "text"], ["voyage", "Voyage", "text"], ["cutOff", "Cargo cut-off", "date"], ["etd", "Departure", "date"], ["eta", "Arrival", "date"]] as const;

function SailingsPage() {
  const cache = useQueryClient();
  const query = useQuery({ queryKey: ["sailings"], queryFn: getSailings });
  const add = useMutation({ mutationFn: async (v: Omit<Sailing, "id">) => addSailing(v), onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["sailings"] }); toast.success("Sailing added"); } });
  return <>
    <PageHeader title="Sailing Schedule" crumbs={[{ label: "Manifest" }, { label: "Sailings" }]} />
    <form className="mb-6 grid gap-3 sm:grid-cols-3" onSubmit={e => {
      e.preventDefault();
      const form = e.currentTarget;
      const f = new FormData(form);
      const get = (k: string) => String(f.get(k) ?? "").trim();
      add.mutate({ vessel: get("vessel"), voyage: get("voyage"), port: get("port"), cutOff: get("cutOff"), etd: get("etd"), eta: get("eta") }, { onSuccess: () => form.reset() });
    }}>
      <Field label="Destination port"><select name="port" className="h-9 w-full rounded-md border bg-card px-3 text-sm">{PORTS.map(p => <option key={p.name}>{p.name}</option>)}</select></Field>
      {inputs.map(([name, label, type]) => <Field key={name} label={label}><Input name={name} type={type} required /></Field>)}
      {add.error && <p role="alert" className="text-sm text-destructive sm:col-span-3">{add.error.message}</p>}
      <div className="sm:col-span-3"><Button type="submit" disabled={add.isPending}>Add sailing</Button></div>
    </form>
    <DataTable id="sailings" data={query.data ?? []} loading={query.isLoading} filterColumns={["port"]} columns={[
      { accessorKey: "port", header: "Port" }, { accessorKey: "vessel", header: "Vessel" }, { accessorKey: "voyage", header: "Voyage" },
      { accessorKey: "cutOff", header: "Cut-off" }, { accessorKey: "etd", header: "Departure" }, { accessorKey: "eta", header: "Arrival" },
      { id: "booking", header: "Booking", accessorFn: s => isOpen(s) ? "Open" : "Closed" },
    ]} />
  </>;
}
