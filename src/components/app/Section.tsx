import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SectionTone = "info" | "success" | "warning" | "danger" | "neutral" | "primary";
const TONE: Record<SectionTone, string> = {
  info: "border-l-brand-info [&>header]:bg-brand-info-tint [&>header_svg]:text-brand-info",
  success: "border-l-brand-success [&>header]:bg-brand-success-tint [&>header_svg]:text-brand-success",
  warning: "border-l-brand-warning [&>header]:bg-brand-warning-tint [&>header_svg]:text-on-warning dark:[&>header_svg]:text-brand-warning",
  danger: "border-l-brand-danger [&>header]:bg-brand-danger-tint [&>header_svg]:text-brand-danger",
  neutral: "border-l-brand-neutral [&>header]:bg-brand-neutral-tint [&>header_svg]:text-brand-neutral",
  primary: "border-l-brand-primary [&>header]:bg-brand-primary-tint [&>header_svg]:text-brand-primary",
};

/** Form section with the ShipMajor coloured strip: a coloured left border and a tinted header. */
export function Section({ title, tone, icon, actions, children, className }: { title: string; tone: SectionTone; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("card-soft overflow-hidden border-l-4", TONE[tone], className)}>
      <header className="flex items-center justify-between gap-2 px-4 py-2.5">
        <h2 className="flex items-center gap-2 text-sm">{icon}{title}</h2>
        {actions}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Field({ label, error, children, className }: { label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-xs font-medium text-muted-foreground", className)}>
      {label}
      {children}
      {error && <span role="alert" className="text-brand-danger">{error}</span>}
    </label>
  );
}
