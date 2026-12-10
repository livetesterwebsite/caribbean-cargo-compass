import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/")({
  head: () => pageHead("Shipment management", "USA to Caribbean freight management."),
  beforeLoad: () => { throw redirect({ to: "/dashboard" }); },
});
