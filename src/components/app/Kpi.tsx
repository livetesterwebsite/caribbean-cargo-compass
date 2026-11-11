import { Line, LineChart, ResponsiveContainer } from "recharts";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONE = {
  primary: ["text-brand-primary", "bg-brand-primary-tint", "var(--brand-primary)"],
  info: ["text-brand-info", "bg-brand-info-tint", "var(--brand-info)"],
  success: ["text-brand-success", "bg-brand-success-tint", "var(--brand-success)"],
  warning: ["text-on-warning dark:text-brand-warning", "bg-brand-warning-tint", "var(--brand-warning)"],
  danger: ["text-brand-danger", "bg-brand-danger-tint", "var(--brand-danger)"],
  neutral: ["text-brand-neutral", "bg-brand-neutral-tint", "var(--brand-neutral)"],
} as const;

export function Kpi({ label, value, icon: Icon, tone = "primary", trend, delta }: { label: string; value: string; icon: LucideIcon; tone?: keyof typeof TONE; trend?: number[]; delta?: string }) {
  const [txt, bg, stroke] = TONE[tone];
  return (
    <div className="card-soft flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg", bg, txt)}><Icon className="h-4 w-4" /></span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-2xl font-semibold">{value}</div>
          {delta && <div className="text-xs text-muted-foreground">{delta}</div>}
        </div>
        {trend && (
          <div className="h-10 w-24" aria-hidden>
            <ResponsiveContainer><LineChart data={trend.map((v, i) => ({ i, v }))}><Line dataKey="v" stroke={stroke} strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
