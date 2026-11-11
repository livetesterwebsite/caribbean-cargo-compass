import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app/AppSidebar";
import { Topbar } from "@/components/app/Topbar";
import { CommandPalette } from "@/components/app/CommandPalette";
import { ShipMajorLogo } from "@/components/app/Logo";
import { t } from "@/i18n/en";

export const Route = createFileRoute("/_app")({ component: AppLayout });

function AppLayout() {
  const [cmd, setCmd] = useState(false);
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onSearch={() => setCmd(true)} />
          <main className="flex-1 p-4 md:p-6"><Outlet /></main>
          <footer className="flex items-center justify-center gap-2 border-t px-4 py-3 text-xs text-muted-foreground no-print">
            <ShipMajorLogo className="h-7" />{t.app.poweredBy}
          </footer>
        </div>
      </div>
      <CommandPalette open={cmd} setOpen={setCmd} />
    </SidebarProvider>
  );
}
