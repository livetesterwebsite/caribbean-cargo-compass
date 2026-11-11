import { Bell, Moon, Search, Sun, Check } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAppState } from "@/lib/app-state";
import { ROLE_USER, type Role } from "@/config/nav";
import { t } from "@/i18n/en";

const NOTIFS = [
  { text: "Container MSKU4471820 departed Port Everglades", when: "10 min" },
  { text: "Payment of $420 received for BOL-26014", when: "1 h" },
  { text: "3 pickups scheduled for tomorrow", when: "2 h" },
];

export function Topbar({ onSearch }: { onSearch: () => void }) {
  const { role, setRole, dark, toggleDark } = useAppState();
  const user = ROLE_USER[role];
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card px-3 no-print">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <button onClick={onSearch} className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-3 text-left text-sm text-muted-foreground hover:border-primary sm:max-w-md">
        <Search className="h-4 w-4 shrink-0" /><span className="truncate">{t.topbar.searchPlaceholder}</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[10px] sm:inline">⌘K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t.topbar.notifications} className="relative">
              <Bell /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-danger" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b px-4 py-2 text-sm font-semibold">{t.topbar.notifications}</div>
            {NOTIFS.map((n) => <div key={n.text} className="border-b px-4 py-2.5 text-sm last:border-0">{n.text}<div className="text-xs text-muted-foreground">{n.when} ago</div></div>)}
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" aria-label={t.topbar.theme} onClick={toggleDark}>{dark ? <Sun /> : <Moon />}</Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-2 px-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-ink text-xs font-semibold text-primary-foreground dark:bg-brand-primary">{user.name.split(" ").map((w) => w[0]).join("")}</span>
              <span className="hidden text-left leading-tight sm:block"><span className="block text-sm">{user.name}</span><span className="block text-xs text-muted-foreground">{t.roles[role]}</span></span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{t.topbar.switchRole}</DropdownMenuLabel>
            {(Object.keys(t.roles) as Role[]).map((r) => (
              <DropdownMenuItem key={r} onSelect={() => setRole(r)}>{r === role ? <Check /> : <span className="w-4" />}{t.roles[r]}</DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><a href="/login">Sign out</a></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
