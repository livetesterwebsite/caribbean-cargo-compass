import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ShipMajor – Shipment management" }, { name: "description", content: "USA to Caribbean freight management." }] }),
  beforeLoad: () => { throw redirect({ to: "/dashboard" }); },
});
