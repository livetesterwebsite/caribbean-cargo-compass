import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage } from "@/components/app/DeliveriesPage";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/deliveries/new")({
  head: () => pageHead("New Delivery", "New Delivery for ShipMajor operations."),
  component: () => <DeliveriesPage create />,
});
