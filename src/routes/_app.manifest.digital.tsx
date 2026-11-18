import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/digital")({
  head: () => pageHead("Digital Manifest", "Digital Manifest for ShipMajor operations."),
  validateSearch: (s: Record<string, unknown>) => ({ container: typeof s["container"] === "string" ? s["container"] : undefined }),
  component: () => <ManifestPage mode="digital" />,
});
