import { checkLoad, type ContainerSize, type LoadType } from "@/api/capacity";
import type { Order } from "@/mocks/data";
import { downloadCsv } from "@/lib/csv";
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

export function ManifestExport({ number, cargo }: { number: string; cargo: Order[] }) {
  const download = () => downloadCsv(`manifest-${number}.csv`, [["BOL", "Shipper", "Consignee", "Port", "Commodity", "Qty", "Weight lb", "Cubic ft", "Hazardous"],
    ...cargo.flatMap(o => o.items.map(i => [o.bol, o.shipper, o.consignee, o.port, i.commodity, i.qty, i.weight * i.qty, (i.cubicFeet * i.qty).toFixed(2), o.hazardous ? "YES" : "No"]))]);
  const hazardous = cargo.filter(o => o.hazardous);
  return <div className="mb-4 space-y-2">
    {hazardous.length > 0 && <p role="alert" className="font-semibold text-destructive">Hazardous cargo: {hazardous.map(o => o.bol).join(", ")}</p>}
    <Button variant="outline" onClick={download}>Download CSV</Button>
  </div>;
}
