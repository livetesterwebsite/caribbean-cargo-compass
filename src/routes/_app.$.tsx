import { createFileRoute, Link } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { flattenNav } from "@/config/nav";
import { t } from "@/i18n/en";

export const Route = createFileRoute("/_app/$")({
  head: () => ({ meta: [{ title: "ShipMajor" }, { name: "description", content: "ShipMajor shipment management." }] }),
  component: Placeholder,
});

function Placeholder() {
  const { _splat } = Route.useParams();
  const item = flattenNav().find((n) => n.url === `/${_splat}`);
  if (!item) return (
    <div className="card-soft mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-5xl text-brand-primary">404</h1>
      <p className="mt-2 text-muted-foreground">This page doesn't exist.</p>
      <Button asChild className="mt-4"><Link to="/dashboard">Back to dashboard</Link></Button>
    </div>
  );
  return (
    <>
      <PageHeader title={item.title} crumbs={[{ label: item.group }, { label: item.title }]} />
      <div className="card-soft flex flex-col items-center gap-3 p-12 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-warning-tint text-on-warning dark:text-brand-warning"><Construction className="h-8 w-8" /></div>
        <h2 className="text-lg">{item.title}</h2>
        <p className="max-w-sm text-muted-foreground">{t.common.comingSoon}</p>
      </div>
    </>
  );
}
