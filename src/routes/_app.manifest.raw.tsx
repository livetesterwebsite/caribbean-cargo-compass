import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/raw")({
  head: () => pageHead("Raw Manifest", "Raw Manifest for ShipMajor operations."),
  validateSearch: (s: Record<string, unknown>) => ({ container: typeof s["container"] === "string" ? s["container"] : undefined }),
  component: () => <ManifestPage mode="raw" />,
});
