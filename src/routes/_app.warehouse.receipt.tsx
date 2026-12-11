import { createFileRoute } from "@tanstack/react-router";
import { WarehousePage, ManifestPage } from "@/components/app/OperationsPages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/receipt")({
  head: () => pageHead("Warehouse Receipt", "Warehouse Receipt for ShipMajor operations."),
  component: () => <WarehousePage mode="receipt" />,
});
