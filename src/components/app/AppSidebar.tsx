import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { NAV, ROLE_USER } from "@/config/nav";
import { useAppState } from "@/lib/app-state";
import { TenantLogo } from "./Logo";

export function AppSidebar() {
  const { role } = useAppState();
  const { state } = useSidebar();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const collapsed = state === "collapsed";
  const isActive = (u: string) => path === u;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border py-3">
        <TenantLogo name={ROLE_USER[role].company} collapsed={collapsed} />
      </SidebarHeader>
      <SidebarContent>
        {NAV[role].map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel className="text-sidebar-foreground/70">{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((it) => it.children ? (
                  <Collapsible key={it.title} defaultOpen={it.children.some((c) => isActive(c.url))} className="group/col">
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton tooltip={it.title} isActive={it.children.some((c) => isActive(c.url))}>
                          {it.icon && <it.icon />}<span>{it.title}</span>
                          <ChevronDown className="ml-auto transition-transform group-data-[state=open]/col:rotate-180" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {it.children.map((c) => (
                            <SidebarMenuSubItem key={c.url}>
                              <SidebarMenuSubButton asChild isActive={isActive(c.url)} className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
                                <Link to="/$" params={{ _splat: c.url.slice(1) }}>{c.title}</Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={it.url}>
                    <SidebarMenuButton asChild tooltip={it.title} isActive={isActive(it.url)} className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
                      <Link to="/$" params={{ _splat: it.url.slice(1) }}>{it.icon && <it.icon />}<span>{it.title}</span></Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
