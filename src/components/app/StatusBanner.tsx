import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, XOctagon } from "lucide-react";
import { getSystemStatus } from "@/api/platform";
import { cn } from "@/lib/utils";

const CFG = {
  operational: { icon: CheckCircle2, cls: "border-brand-success bg-brand-success-tint", label: "All systems operational" },
  degraded: { icon: AlertTriangle, cls: "border-brand-warning bg-brand-warning-tint", label: "Degraded performance / maintenance" },
  outage: { icon: XOctagon, cls: "border-brand-danger bg-brand-danger-tint", label: "Service outage" },
};
export function StatusBanner() {
  const { data } = useQuery({ queryKey: ["system-status"], queryFn: getSystemStatus });
  if (!data) return null;
  const c = CFG[data.level];
  return (
    <div role="status" className={cn("mb-4 flex items-start gap-3 rounded-xl border-l-4 px-4 py-3 text-sm", c.cls)}>
      <c.icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div><span className="font-semibold">{c.label}.</span> {data.message}</div>
    </div>
  );
}
