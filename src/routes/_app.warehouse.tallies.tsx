import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/tallies")({
  head: () => pageHead("Tally List", "Tally List for ShipMajor operations."),
  component: () => <WarehousePage mode="tallies" />,
});
