import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { REPORTS, runReport, type ReportKind } from "@/api/reports";
import { PageHeader } from "@/components/app/PageHeader";
import { Field } from "@/components/app/Section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/lib/csv";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/reports")({ head: () => pageHead("Reports", "Shipments, collections, balances and container loads, with CSV download."), component: ReportsPage });
const today = () => new Date().toISOString().slice(0, 10);

function ReportsPage() {
  const [kind, setKind] = useState<ReportKind>("shipments-status");
  const [from, setFrom] = useState(`${new Date().getFullYear()}-01-01`);
  const [to, setTo] = useState(today());
  const report = useQuery({ queryKey: ["report", kind, from, to], queryFn: () => runReport(kind, from, to), retry: false });
  const data = report.data;
  return <>
    <PageHeader title="Reports" crumbs={[{ label: "Administration" }, { label: "Reports" }]} />
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <Field label="Report"><select className="h-9 rounded-md border bg-card px-3 text-sm" value={kind} onChange={e => setKind(e.target.value as ReportKind)}>{(Object.keys(REPORTS) as ReportKind[]).map(k => <option key={k} value={k}>{REPORTS[k]}</option>)}</select></Field>
      <Field label="From (booking date)"><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Field>
      <Field label="To"><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></Field>
      <Button variant="outline" disabled={!data?.rows.length} onClick={() => data && downloadCsv(`${kind}-${from}-${to}.csv`, [data.columns, ...data.rows])}>Download CSV</Button>
    </div>
    {report.error && <p role="alert" className="text-destructive">{(report.error as Error).message}</p>}
    {report.isLoading && <p role="status">Loading…</p>}
    {data && <><h2 className="mb-2 font-medium">{data.title}</h2>{data.rows.length === 0 ? <p>No data for these dates.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left">{data.columns.map(c => <th key={c} className="p-2">{c}</th>)}</tr></thead><tbody>{data.rows.map((r, i) => <tr key={i} className="border-t">{r.map((v, j) => <td key={j} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>}</>}
    <p className="mt-4 text-sm text-muted-foreground">Cancelled BOLs are counted only in the status report. Dates use each BOL's booking date, and payments use the payment date.</p>
  </>;
}
