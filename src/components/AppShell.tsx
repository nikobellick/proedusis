import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Wallet,
  FileBarChart,
  Settings,
  GraduationCap as Logo,
  LogOut,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/students", label: "Alunos", icon: Users },
  { to: "/classes", label: "Turmas", icon: GraduationCap },
  { to: "/financial", label: "Financeiro", icon: Wallet },
  { to: "/reports", label: "Relatórios", icon: FileBarChart },
  { to: "/settings", label: "Configurações", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen w-full">
      <aside className="hidden md:flex sticky top-0 h-screen w-64 shrink-0 flex-col glass-strong border-r border-glass-border">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-info glow-primary">
            <Logo className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-gradient">EduMaster</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Pro</div>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={[
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                  active
                    ? "bg-gradient-to-r from-primary/30 to-info/10 text-foreground glow-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5",
                ].join(" ")}
              >
                <Icon
                  className={[
                    "h-4 w-4 transition-transform group-hover:scale-110",
                    active ? "text-primary" : "",
                  ].join(" ")}
                />
                <span className="font-medium">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4">
          <Button
            variant="ghost"
            className="w-full justify-start rounded-xl text-muted-foreground"
            onClick={handleSignOut}
          >
            <LogOut />
            Sair
          </Button>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-50 glass-strong rounded-2xl px-1 py-2 grid grid-cols-7 gap-0.5">
        {nav.map(({ to, icon: Icon, label }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={[
                "min-w-0 flex flex-col items-center gap-0.5 px-0.5 py-1.5 rounded-xl text-[9px]",
                active ? "bg-primary/20 text-primary" : "text-muted-foreground",
              ].join(" ")}
            >
              <Icon className="h-4 w-4" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sair"
          className="h-auto w-full min-w-0 rounded-xl text-muted-foreground"
          onClick={handleSignOut}
        >
          <LogOut />
        </Button>
      </div>

      <main className="flex-1 min-w-0 px-4 md:px-8 py-6 md:py-8 pb-24 md:pb-8">{children}</main>
    </div>
  );
}
