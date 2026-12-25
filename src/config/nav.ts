import {
  LayoutDashboard, Building2, CreditCard, Package, Tags, MessageSquare, Activity, Anchor, Users,
  ClipboardList, Truck, Warehouse, Ship, Wallet, BookOpen, FileText, Calculator, UserSquare, Handshake,
  BarChart3, Settings, FolderOpen, MapPin, User, Bell, ShieldCheck, Palette, ScanLine,
  type LucideIcon,
} from "lucide-react";

export type Role = "superadmin" | "staff" | "agent" | "customer";
export interface NavItem { title: string; url: string; icon?: LucideIcon; children?: NavItem[] }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV: Record<Role, NavGroup[]> = {
  superadmin: [
    { label: "Platform", items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Companies", url: "/companies", icon: Building2 },
      { title: "Company Payments", url: "/company-payments", icon: CreditCard },
      { title: "Packages", url: "/packages", icon: Package },
      { title: "Pricing Management", url: "/pricing", icon: Tags },
      { title: "WhatsApp Terms", url: "/whatsapp-terms", icon: MessageSquare },
      { title: "System Status", url: "/system-status", icon: Activity },
    ]},
    { label: "Administration", items: [
      { title: "Ports", url: "/ports", icon: Anchor },
      { title: "Users", url: "/users", icon: Users },
      { title: "Design System", url: "/design-system", icon: Palette },
    ]},
  ],
  staff: [
    { label: "Operations", items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Requests & Orders", url: "/orders", icon: ClipboardList, children: [
        { title: "Request a Pickup", url: "/orders/new" },
        { title: "Scheduled Orders", url: "/orders" },
      ]},
      { title: "Deliveries", url: "/deliveries", icon: Truck, children: [
        { title: "New Delivery", url: "/deliveries/new" },
        { title: "Deliveries List", url: "/deliveries" },
        { title: "Empties & Stock", url: "/deliveries/empties" },
      ]},
      { title: "Courier", url: "/courier", icon: Package, children: [
        { title: "Receiving", url: "/courier" },
        { title: "Courier Billing", url: "/courier/billing" },
      ]},
      { title: "Warehouse", url: "/warehouse", icon: Warehouse, children: [
        { title: "Receipt", url: "/warehouse/receipt" },
        { title: "Receipt List", url: "/warehouse/receipts" },
        { title: "Label Scan", url: "/warehouse/label-scan" },
        { title: "Tally", url: "/warehouse/tally" },
        { title: "Storage Fees", url: "/warehouse/storage" },
        { title: "Tally List", url: "/warehouse/tallies" },
        { title: "Pallet Scan", url: "/warehouse/pallet-scan" },
        { title: "Inventory Scanner", url: "/warehouse/scanner" },
      ]},
      { title: "Manifest", url: "/manifest", icon: Ship, children: [
        { title: "Sailing Schedule", url: "/manifest/sailings" },
        { title: "Share with Agents", url: "/manifest/sharing" },
        { title: "Agent Documents", url: "/manifest/agent-documents" },
        { title: "Prepare Container", url: "/manifest/prepare" },
        { title: "Container List", url: "/manifest/containers" },
        { title: "Raw Manifest", url: "/manifest/raw" },
        { title: "Digital Manifest", url: "/manifest/digital" },
      ]},
    ]},
    { label: "Finance", items: [
      { title: "Payments", url: "/payments", icon: Wallet, children: [
        { title: "Collect Payment", url: "/payments/collect" },
        { title: "Payment History", url: "/payments" },
        { title: "Insurance Claims", url: "/claims" },
      ]},
      { title: "Ledger", url: "/ledger", icon: BookOpen },
      { title: "Invoices", url: "/invoices", icon: FileText },
      { title: "Rates & Quotes", url: "/rates", icon: Calculator },
    ]},
    { label: "Directory", items: [
      { title: "Customers", url: "/customers", icon: UserSquare },
      { title: "Agents", url: "/agents", icon: Handshake },
      { title: "Users", url: "/users", icon: Users },
      { title: "Ports", url: "/ports", icon: Anchor },
    ]},
    { label: "Insights & Admin", items: [
      { title: "Reports", url: "/reports", icon: BarChart3 },
      { title: "Notifications", url: "/notifications", icon: Bell },
      { title: "Audit Log", url: "/audit-log", icon: ShieldCheck },
      { title: "Settings", url: "/settings", icon: Settings },
      { title: "Design System", url: "/design-system", icon: Palette },
    ]},
  ],
  agent: [
    { label: "Agent", items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Containers shared with me", url: "/agent/containers", icon: Ship },
      { title: "Orders", url: "/orders", icon: ClipboardList },
      { title: "Manifest", url: "/manifest/digital", icon: ScanLine },
      { title: "Documents", url: "/documents", icon: FolderOpen },
    ]},
  ],
  customer: [
    { label: "My account", items: [
      { title: "My Shipments", url: "/my/shipments", icon: Package },
      { title: "Track", url: "/track", icon: MapPin },
      { title: "Documents", url: "/my/documents", icon: FolderOpen },
      { title: "Invoices & Payments", url: "/my/invoices", icon: Wallet },
      { title: "Request a Pickup", url: "/my/pickup", icon: Truck },
      { title: "Pre-Alerts", url: "/my/prealerts", icon: Package },
      { title: "Profile", url: "/my/profile", icon: User },
    ]},
  ],
};

export const ROLE_USER: Record<Role, { name: string; company: string }> = {
  superadmin: { name: "Nadia Persaud", company: "ShipMajor Platform" },
  staff: { name: "Marcus Thompson", company: "Caribbean Express Freight" },
  agent: { name: "Devon Clarke", company: "Kingston Port Agency" },
  customer: { name: "Alicia Ramdass", company: "Customer" },
};

/** Flat list of every reachable screen, used for breadcrumbs and the command palette. */
export function flattenNav(): { title: string; url: string; group: string }[] {
  const seen = new Map<string, { title: string; url: string; group: string }>();
  for (const groups of Object.values(NAV))
    for (const g of groups)
      for (const it of g.items) {
        if (!it.children && !seen.has(it.url)) seen.set(it.url, { title: it.title, url: it.url, group: g.label });
        it.children?.forEach((c) => !seen.has(c.url) && seen.set(c.url, { title: c.title, url: c.url, group: it.title }));
      }
  return [...seen.values()];
}
