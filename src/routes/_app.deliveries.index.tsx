import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage } from "@/components/app/DeliveriesPage";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/deliveries/")({
  head: () => pageHead("Deliveries", "Deliveries for ShipMajor operations."),
  component: () => <DeliveriesPage />,
});
