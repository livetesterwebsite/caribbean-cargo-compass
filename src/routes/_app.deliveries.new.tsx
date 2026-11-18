import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/deliveries/new")({
  head: () => pageHead("New Delivery", "New Delivery for ShipMajor operations."),
  component: () => <DeliveriesPage create />,
});
