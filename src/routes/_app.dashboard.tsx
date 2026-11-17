import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Truck, Warehouse, Container, PackageCheck, DollarSign, Scale, Search, Printer, Building2, ClipboardList, LifeBuoy, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Kpi } from "@/components/app/Kpi";
import { StatusBanner } from "@/components/app/StatusBanner";
import { StatusBadge } from "@/components/app/StatusBadge";
import { DataTable } from "@/components/app/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getOrders, type Order } from "@/api/orders";
import { getActivity, getCalendarEvents, getCompanies, getSystemStatus, updateSystemStatus, type StatusLevel } from "@/api/platform";
import { useAppState } from "@/lib/app-state";
import { orderTotal, TODAY } from "@/mocks/data";
import type { Company } from "@/mocks/data";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – ShipMajor" }, { name: "description", content: "Today's pickups, deliveries, containers and payments." }, { property: "og:title", content: "Dashboard – ShipMajor" }, { property: "og:description", content: "Today's operations at a glance." }] }),
  component: Dashboard,
});

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const card = "card-soft p-4";

function Dashboard() {
  const { role } = useAppState();
  return role === "superadmin" ? <SuperAdminDashboard /> : <StaffDashboard />;
}

function StaffDashboard() {
  const { data: orders, isLoading } = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const [cat, setCat] = useState("bol");
  const o = orders ?? [];
  const today = o.filter((x) => x.bookDate === TODAY || x.shipDate === TODAY);
  const outstanding = o.reduce((s, x) => s + Math.max(0, orderTotal(x) - x.paid), 0);
  const deliveries = o.filter((x) => ["Arrived", "Delivered"].includes(x.status)).slice(0, 14);
  const trend = (n: number) => Array.from({ length: 8 }, (_, i) => n + Math.round(Math.sin(i + n) * 4 + i));

  const cols = useMemo<ColumnDef<Order, any>[]>(() => [
    { accessorKey: "bol", header: "BOL", cell: ({ row }) => <Link to="/orders/$id" params={{ id: row.original.id }} className="font-medium text-primary hover:underline">{row.original.bol}</Link> },
    { accessorKey: "shipper", header: "Shipper" },
    { id: "item", accessorFn: (r) => r.items[0]?.commodity, header: "Item" },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { id: "qty", accessorFn: (r) => r.items.reduce((s, i) => s + i.qty, 0), header: "Quantity" },
  ], []);

  const byWeek = [{ w: "W41", v: 42 }, { w: "W42", v: 51 }, { w: "W43", v: 47 }, { w: "W44", v: 63 }, { w: "W45", v: 58 }, { w: "W46", v: 71 }];
  const byPort = ["Georgetown", "Kingston", "Piarco"].map((p) => ({ p, v: o.filter((x) => x.port === p).reduce((s, x) => s + x.paid, 0) }));
  const fill = [{ c: "MSKU447", v: 92 }, { c: "TGHU210", v: 78 }, { c: "CMAU881", v: 64 }, { c: "MSCU502", v: 103 }];

  return (
    <>
      <StatusBanner />
      <PageHeader title="Dashboard" crumbs={[{ label: "Dashboard" }]} actions={<Button asChild><Link to="/orders/$id" params={{ id: "new" }}>Request a Pickup</Link></Button>} />
      <form className="card-soft mb-6 flex flex-col gap-2 p-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); toast("Searching…"); }}>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="sm:w-44" aria-label="Search category"><SelectValue /></SelectTrigger>
          <SelectContent>{[["bol", "BOL ID"], ["shipper", "Shipper"], ["consignee", "Consignee"], ["container", "Container"], ["tracking", "Tracking number"]].map(([v, l]) => <SelectItem key={v} value={v!}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <Input placeholder="Enter a value to search…" aria-label="Search value" className="flex-1" />
        <Button type="submit"><Search />Search</Button>
      </form>

      <h2 className="mb-3 text-base">Today's overview</h2>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {isLoading ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />) : <>
          <Kpi label="Pickups today" value={String(today.length + 9)} icon={Truck} tone="warning" trend={trend(9)} delta="+3 vs yesterday" />
          <Kpi label="In warehouse" value={String(o.filter((x) => x.status === "In Warehouse").length)} icon={Warehouse} tone="info" trend={trend(14)} />
          <Kpi label="Containers preparing" value="4" icon={Container} tone="primary" trend={trend(3)} />
          <Kpi label="Deliveries today" value={String(deliveries.length)} icon={PackageCheck} tone="success" trend={trend(10)} />
          <Kpi label="Collected today" value={usd(3840)} icon={DollarSign} tone="success" trend={trend(20)} delta="+12% vs avg" />
          <Kpi label="Outstanding balance" value={usd(outstanding)} icon={Scale} tone="danger" trend={trend(30)} />
        </>}
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <MonthCalendar />
        <div>
          <DataTable id="todays-deliveries" data={deliveries} columns={cols} loading={isLoading} filterColumns={["status"]}
            toolbar={<>
              <Button size="sm" variant="info" onClick={() => toast.success("Printing all BOLs")}><Printer />Print All BOLs</Button>
              <Button size="sm" variant="outline" onClick={() => toast.success("Printing all deliveries")}>Print All Deliveries</Button>
              <Button size="sm" variant="outline" onClick={() => toast.success("Printing all labels")}>Print All Labels</Button>
            </>} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Shipments by week"><LineChart data={byWeek}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="w" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Line dataKey="v" name="Shipments" stroke="var(--brand-primary)" strokeWidth={2} /></LineChart></ChartCard>
        <ChartCard title="Revenue by port"><BarChart data={byPort}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="p" fontSize={12} /><YAxis fontSize={12} /><Tooltip formatter={(v) => usd(Number(v))} /><Bar dataKey="v" name="Revenue" radius={[6, 6, 0, 0]}>{byPort.map((_, i) => <Cell key={i} fill={["var(--brand-info)", "var(--brand-success)", "var(--brand-primary)"][i]} />)}</Bar></BarChart></ChartCard>
        <div className={card}>
          <h3 className="mb-3 text-sm">Container fill rate</h3>
          <ul className="space-y-3">{fill.map((f) => (
            <li key={f.c} className="text-sm">
              <div className="mb-1 flex justify-between"><span>{f.c}</span><span className={f.v > 100 ? "text-brand-danger" : f.v >= 85 ? "text-on-warning dark:text-brand-warning" : ""}>{f.v}%</span></div>
              <Progress value={Math.min(100, f.v)} aria-label={`${f.c} fill`} className={f.v > 100 ? "[&>div]:bg-brand-danger" : f.v >= 85 ? "[&>div]:bg-brand-warning" : "[&>div]:bg-brand-success"} />
            </li>))}
          </ul>
        </div>
      </div>
    </>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return <div className={card}><h3 className="mb-3 text-sm">{title}</h3><div className="h-56"><ResponsiveContainer>{children}</ResponsiveContainer></div></div>;
}

const DOT: Record<string, string> = { pickup: "bg-brand-warning", delivery: "bg-brand-success", etd: "bg-brand-primary", eta: "bg-brand-info" };
function MonthCalendar() {
  const { data: events = [] } = useQuery({ queryKey: ["calendar"], queryFn: getCalendarEvents });
  const [day, setDay] = useState<string | null>(null);
  const start = new Date("2026-11-01").getDay();
  const cells = [...Array(start).fill(null), ...Array.from({ length: 30 }, (_, i) => i + 1)];
  const key = (d: number) => `2026-11-${String(d).padStart(2, "0")}`;
  const dayEvents = events.filter((e) => e.date === day);
  return (
    <div className={card}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm">November 2026</h3>
        <div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Previous month"><ChevronLeft /></Button><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Next month"><ChevronRight /></Button></div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i} className="py-1 text-muted-foreground">{d}</div>)}
        {cells.map((d, i) => d ? (
          <button key={i} onClick={() => setDay(key(d))} className={`flex aspect-square flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring ${key(d) === TODAY ? "bg-brand-primary text-primary-foreground hover:bg-brand-primary-hover" : ""}`}>
            {d}
            <span className="flex gap-0.5">{[...new Set(events.filter((e) => e.date === key(d)).map((e) => e.type))].map((t) => <span key={t} className={`h-1.5 w-1.5 rounded-full ${DOT[t]}`} />)}</span>
          </button>
        ) : <div key={i} />)}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">{Object.entries({ pickup: "Pickup", delivery: "Delivery", etd: "Container ETD", eta: "Container ETA" }).map(([k, l]) => <span key={k} className="flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${DOT[k]}`} />{l}</span>)}</div>
      <Dialog open={!!day} onOpenChange={(v) => !v && setDay(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule for {day}</DialogTitle></DialogHeader>
          {dayEvents.length === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled this day.</p> : (
            <ul className="divide-y text-sm">{dayEvents.map((e, i) => <li key={i} className="flex items-center gap-2 py-2"><span className={`h-2 w-2 rounded-full ${DOT[e.type]}`} /><span className="w-28 capitalize">{e.type.toUpperCase() === "ETD" || e.type === "eta" ? e.type.toUpperCase() : e.type}</span>{e.label}</li>)}</ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SuperAdminDashboard() {
  const qc = useQueryClient();
  const { data: companies, isLoading } = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const { data: activity } = useQuery({ queryKey: ["activity"], queryFn: getActivity });
  const { data: status } = useQuery({ queryKey: ["system-status"], queryFn: getSystemStatus });
  const [level, setLevel] = useState<StatusLevel | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const save = useMutation({ mutationFn: updateSystemStatus, onSuccess: () => { qc.invalidateQueries({ queryKey: ["system-status"] }); toast.success("System status updated for all companies"); } });
  const cols = useMemo<ColumnDef<Company, any>[]>(() => [
    { accessorKey: "name", header: "Company" },
    { accessorKey: "plan", header: "Plan" },
    { accessorKey: "usage", header: "Usage", cell: ({ getValue }) => <div className="flex w-32 items-center gap-2"><Progress value={getValue()} aria-label="Usage" /><span className="text-xs">{getValue()}%</span></div> },
    { accessorKey: "orders", header: "Orders" },
    { accessorKey: "status", header: "Status", cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ], []);
  const lv = level ?? status?.level ?? "operational";
  return (
    <>
      <StatusBanner />
      <PageHeader title="Platform dashboard" crumbs={[{ label: "Dashboard" }]} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Active companies" value={String(companies?.filter((c) => c.status === "Active").length ?? "–")} icon={Building2} tone="info" trend={[5, 6, 6, 7, 7, 8, 8]} />
        <Kpi label="Orders this month" value="4,812" icon={ClipboardList} tone="primary" trend={[3, 5, 4, 6, 7, 8, 9]} />
        <Kpi label="Platform revenue" value={usd(18450)} icon={DollarSign} tone="success" trend={[4, 4, 5, 6, 6, 7, 9]} />
        <Kpi label="Open support issues" value="7" icon={LifeBuoy} tone="danger" trend={[9, 8, 8, 7, 8, 7, 7]} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DataTable id="companies" data={companies} columns={cols} loading={isLoading} filterColumns={["plan", "status"]} />
        <div className="space-y-4">
          <div className={card}>
            <h3 className="mb-3 text-sm">System status</h3>
            <RadioGroup value={lv} onValueChange={(v) => setLevel(v as StatusLevel)} className="mb-3">
              {[["operational", "Operational"], ["degraded", "Degraded or maintenance"], ["outage", "Outage"]].map(([v, l]) => (
                <div key={v} className="flex items-center gap-2"><RadioGroupItem id={`st-${v}`} value={v!} /><Label htmlFor={`st-${v}`}>{l}</Label></div>
              ))}
            </RadioGroup>
            <Label htmlFor="st-msg" className="mb-1 block text-xs text-muted-foreground">Message shown to all companies</Label>
            <Textarea id="st-msg" value={msg ?? status?.message ?? ""} onChange={(e) => setMsg(e.target.value)} rows={3} />
            <Button className="mt-3 w-full" disabled={save.isPending} onClick={() => save.mutate({ level: lv, message: msg ?? status?.message ?? "" })}>Save</Button>
          </div>
          <div className={card}>
            <h3 className="mb-3 text-sm">Recent activity</h3>
            <ul className="space-y-3 text-sm">{activity?.map((a) => <li key={a.what} className="border-l-2 border-brand-info pl-3"><span className="font-medium">{a.who}</span> {a.what}<div className="text-xs text-muted-foreground">{a.when}</div></li>)}</ul>
          </div>
        </div>
      </div>
    </>
  );
}
