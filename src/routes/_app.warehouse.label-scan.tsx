import { createFileRoute } from "@tanstack/react-router";
import { LabelScanPage } from "@/components/app/LabelScanPage";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/warehouse/label-scan")({
  head: () => pageHead("Label Scan", "Identify package recipients from label photos and flag account issues."),
  component: LabelScanPage,
});
