import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/manifest/containers")({
  head: () => pageHead("Container List", "Container List for ShipMajor operations."),
  component: () => <ManifestPage mode="containers" />,
});
