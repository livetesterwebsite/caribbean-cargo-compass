import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ChevronRight, Home } from "lucide-react";

export function PageHeader({ title, crumbs = [], actions, description }: { title: string; crumbs?: { label: string; to?: string }[]; actions?: ReactNode; description?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <Link to="/dashboard" className="inline-flex items-center hover:text-primary"><Home className="h-3.5 w-3.5" /><span className="sr-only">Home</span></Link>
          {crumbs.map((c) => (
            <span key={c.label} className="inline-flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {c.to ? <Link to="/$" params={{ _splat: c.to.slice(1) }} className="hover:text-primary">{c.label}</Link> : <span className="text-foreground">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="truncate text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
