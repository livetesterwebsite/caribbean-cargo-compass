import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getAlertsDelayed } from "@/api/notifications";
import { getNotices } from "@/api/courier";
import { DataTable } from "@/components/app/DataTable";
import { PageHeader } from "@/components/app/PageHeader";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/notifications")({ head: () => pageHead("Notifications", "Things that need attention, and messages sent to customers."), component: NotificationsPage });

function NotificationsPage() {
  const alerts = useQuery({ queryKey: ["alerts"], queryFn: getAlertsDelayed });
  const notices = useQuery({ queryKey: ["courier-notices"], queryFn: getNotices });
  return <>
    <PageHeader title="Notifications" crumbs={[{ label: "Administration" }, { label: "Notifications" }]} />
    <h2 className="mb-1 text-lg font-medium">Needs attention</h2>
    <p className="mb-3 text-sm text-muted-foreground">These clear by themselves once the cause is fixed.</p>
    {alerts.isLoading ? <p role="status">Loading…</p> : alerts.data?.length === 0 ? <p>Nothing needs attention right now.</p> : <ul className="max-w-3xl divide-y border">{alerts.data?.map(a => <li key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span><strong>{a.kind}</strong> · {a.message}</span><Link to={a.to as never} className="underline">Open</Link></li>)}</ul>}
    <h2 className="mb-3 mt-8 text-lg font-medium">Messages sent to customers (simulated)</h2>
    <DataTable id="all-notices" data={notices.data ?? []} loading={notices.isLoading} columns={[{ accessorKey: "account", header: "Customer" }, { accessorKey: "message", header: "Message" }, { id: "at", header: "Sent", accessorFn: n => new Date(n.at).toLocaleString() }]} />
  </>;
}
