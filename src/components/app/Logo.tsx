import logo from "@/assets/shipmajor-logo.asset.json";
import { Anchor } from "lucide-react";
import { cn } from "@/lib/utils";

/** ShipMajor platform mark (footer, login). Black artwork, so it sits on a light chip in dark mode. */
export function ShipMajorLogo({ className }: { className?: string }) {
  return <img src={logo.url} alt="ShipMajor" className={cn("h-10 w-auto rounded-md bg-card p-1 dark:bg-foreground", className)} />;
}

/** Tenant company logo shown at the top of the sidebar. Falls back to an initials badge. */
export function TenantLogo({ name, src, collapsed }: { name: string; src?: string; collapsed?: boolean }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <div className="flex min-w-0 items-center gap-2">
      {src ? <img src={src} alt={name} className="h-9 w-9 shrink-0 rounded-lg object-cover" /> : (
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
          {initials || <Anchor />}
        </div>
      )}
      {!collapsed && <span className="truncate text-sm font-semibold text-sidebar-accent-foreground">{name}</span>}
    </div>
  );
}
