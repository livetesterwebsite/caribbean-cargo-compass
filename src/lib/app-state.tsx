import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/config/nav";

interface AppState { role: Role; setRole: (r: Role) => void; dark: boolean; toggleDark: () => void }
const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("staff");
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const r = localStorage.getItem("sm-role") as Role | null;
    if (r) setRoleState(r);
    setDark(localStorage.getItem("sm-theme") === "dark");
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const setRole = (r: Role) => { setRoleState(r); localStorage.setItem("sm-role", r); };
  const toggleDark = () => setDark((d) => { localStorage.setItem("sm-theme", d ? "light" : "dark"); return !d; });
  return <Ctx.Provider value={{ role, setRole, dark, toggleDark }}>{children}</Ctx.Provider>;
}
export function useAppState() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAppState outside provider");
  return c;
}
