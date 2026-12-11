import { checkLoad, type ContainerSize, type LoadType } from "@/api/capacity";
import type { Order } from "@/mocks/data";
import { Button } from "@/components/ui/button";

export function CapacityBar({ size, loadType, cargo }: { size: ContainerSize; loadType: LoadType; cargo: Order[] }) {
  const load = checkLoad(size, loadType, cargo);
  return <div className="max-w-3xl space-y-2 text-sm">
    {([["Volume", load.volumePct], ["Weight", load.weightPct]] as const).map(([label, pct]) => <label key={label} className="block">
      {label}: {pct.toFixed(1)}% of {size}
      <progress className={`block h-3 w-full ${pct > 100 ? "accent-red-600" : ""}`} max={100} value={Math.min(pct, 100)} />
    </label>)}
    {load.problem && <p role="alert" className="text-destructive">{load.problem}</p>}
  </div>;
}

// Quote every cell, and stop spreadsheet apps treating text as a formula.
const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;

export function ManifestExport({ number, cargo }: { number: string; cargo: Order[] }) {
  const download = () => {
    const rows = [["BOL", "Shipper", "Consignee", "Port", "Commodity", "Qty", "Weight lb", "Cubic ft", "Hazardous"],
      ...cargo.flatMap(o => o.items.map(i => [o.bol, o.shipper, o.consignee, o.port, i.commodity, i.qty, i.weight * i.qty, (i.cubicFeet * i.qty).toFixed(2), o.hazardous ? "YES" : "No"]))];
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `manifest-${number}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const hazardous = cargo.filter(o => o.hazardous);
  return <div className="mb-4 space-y-2">
    {hazardous.length > 0 && <p role="alert" className="font-semibold text-destructive">Hazardous cargo: {hazardous.map(o => o.bol).join(", ")}</p>}
    <Button variant="outline" onClick={download}>Download CSV</Button>
  </div>;
}
