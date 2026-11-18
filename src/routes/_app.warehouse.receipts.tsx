import { createFileRoute } from "@tanstack/react-router";
import { DeliveriesPage, WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/receipts")({
  head: () => pageHead("Receipt List", "Receipt List for ShipMajor operations."),
  component: () => <WarehousePage mode="receipts" />,
});
