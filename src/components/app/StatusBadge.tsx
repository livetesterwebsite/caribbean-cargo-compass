import { cn } from "@/lib/utils";

const MAP: Record<string, string> = {
  pending: "bg-brand-warning-tint text-on-warning dark:text-brand-warning border-brand-warning",
  scheduled: "bg-brand-warning-tint text-on-warning dark:text-brand-warning border-brand-warning",
  partial: "bg-brand-warning-tint text-on-warning dark:text-brand-warning border-brand-warning",
  trial: "bg-brand-warning-tint text-on-warning dark:text-brand-warning border-brand-warning",
  degraded: "bg-brand-warning-tint text-on-warning dark:text-brand-warning border-brand-warning",
  "picked up": "bg-brand-primary-tint text-brand-primary border-brand-primary",
  sent: "bg-brand-primary-tint text-brand-primary border-brand-primary",
  "in warehouse": "bg-brand-info-tint text-brand-info border-brand-info",
  "in container": "bg-brand-indigo-tint text-brand-indigo border-brand-indigo",
  shipped: "bg-brand-purple-tint text-brand-purple border-brand-purple",
  arrived: "bg-brand-neutral-tint text-foreground border-brand-ink",
  draft: "bg-brand-neutral-tint text-brand-neutral border-brand-neutral",
  inactive: "bg-brand-neutral-tint text-brand-neutral border-brand-neutral",
  "pending delivery": "bg-brand-orange-tint text-brand-orange border-brand-orange",
  delivered: "bg-brand-success-tint text-brand-success border-brand-success",
  paid: "bg-brand-success-tint text-brand-success border-brand-success",
  active: "bg-brand-success-tint text-brand-success border-brand-success",
  operational: "bg-brand-success-tint text-brand-success border-brand-success",
  cancelled: "bg-brand-danger-tint text-brand-danger border-brand-danger",
  unpaid: "bg-brand-danger-tint text-brand-danger border-brand-danger",
  overdue: "bg-brand-danger-tint text-brand-danger border-brand-danger",
  suspended: "bg-brand-danger-tint text-brand-danger border-brand-danger",
  outage: "bg-brand-danger-tint text-brand-danger border-brand-danger",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-l-4 px-2.5 py-0.5 text-xs font-medium", MAP[status.toLowerCase()] ?? MAP["draft"], className)}>
      {status}
    </span>
  );
}
export const paymentStatus = (total: number, paid: number) => (paid <= 0 ? "Unpaid" : paid >= total ? "Paid" : "Partial");
