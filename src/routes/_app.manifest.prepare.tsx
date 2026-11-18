import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/prepare")({
  head: () => pageHead("Prepare Container", "Prepare Container for ShipMajor operations."),
  component: () => <ManifestPage mode="prepare" />,
});
