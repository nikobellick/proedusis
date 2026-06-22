import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, GraduationCap, Clock, DollarSign, TrendingUp, Calendar, CheckCircle2 } from "lucide-react";
import { useStore, durationHours, lessonValue } from "../lib/store";
import { GlassCard, PageHeader, CountUp, Badge, Stagger } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({ meta: [{ title: "Dashboard · EduMaster Pro" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { state } = useStore();
  const now = new Date();
  const monthLessons = state.lessons.filter((l) => {
    const d = new Date(l.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const hoursMonth = monthLessons.reduce((acc, l) => acc + durationHours(l.startTime, l.endTime), 0);
  const revenueMonth = monthLessons.reduce((acc, l) => acc + lessonValue(l), 0);
  const totalPaid = state.lessons.filter((l) => l.status === "paid").reduce((a, l) => a + lessonValue(l), 0);
  const totalPending = state.lessons.filter((l) => l.status === "pending").reduce((a, l) => a + lessonValue(l), 0);

  const completedClasses = state.classes.filter((c) => c.completed).length;
  const activeClasses = state.classes.length - completedClasses;

  const metrics = [
    { label: "Alunos Cadastrados", value: state.students.length, icon: Users, color: "from-primary to-[oklch(0.55_0.22_295)]", glow: "glow-primary" },
    { label: "Turmas Ativas", value: activeClasses, icon: GraduationCap, color: "from-info to-[oklch(0.7_0.13_200)]", glow: "glow-info" },
    { label: "Turmas Concluídas", value: completedClasses, icon: CheckCircle2, color: "from-success to-[oklch(0.6_0.16_170)]", glow: "glow-success" },
    { label: "Horas no Mês", value: hoursMonth, icon: Clock, color: "from-warning to-[oklch(0.75_0.15_70)]", glow: "glow-warning", decimals: 1 },
    { label: "Receita no Mês", value: revenueMonth, icon: DollarSign, color: "from-success to-[oklch(0.6_0.16_170)]", glow: "glow-success", prefix: "R$ ", decimals: 2 },
  ];

  const recentLessons = [...state.lessons].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Visão geral da sua operação como professor" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <Stagger>
          {metrics.map((m) => (
            <GlassCard key={m.label} className="overflow-hidden relative group hover:-translate-y-0.5">
              <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${m.color} opacity-20 blur-2xl group-hover:opacity-40 transition`} />
              <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${m.color} ${m.glow} mb-3`}>
                <m.icon className="h-5 w-5 text-white" />
              </div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{m.label}</div>
              <div className="mt-1 text-3xl font-bold tracking-tight">
                <CountUp value={m.value} prefix={m.prefix} decimals={m.decimals ?? 0} />
              </div>
            </GlassCard>
          ))}
        </Stagger>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <GlassCard className="lg:col-span-2 animate-float-in" style={{ animationDelay: "300ms" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">Aulas Recentes</h2>
              <p className="text-xs text-muted-foreground">Últimos registros lançados</p>
            </div>
            <Link to="/financial" className="text-xs text-primary hover:underline">Ver todas</Link>
          </div>
          <div className="space-y-2">
            {recentLessons.length === 0 && <div className="text-sm text-muted-foreground py-8 text-center">Nenhuma aula registrada ainda.</div>}
            {recentLessons.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3 hover:bg-white/[0.06] transition">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary shrink-0"><Calendar className="h-4 w-4" /></div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{new Date(l.date).toLocaleDateString("pt-BR")}</div>
                    <div className="text-xs text-muted-foreground">{l.startTime} às {l.endTime} · {durationHours(l.startTime, l.endTime).toFixed(1)}h</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-semibold">R$ {lessonValue(l).toFixed(2)}</span>
                  <Badge color={l.status === "paid" ? "success" : "warning"}>{l.status === "paid" ? "Pago" : "Pendente"}</Badge>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="animate-float-in" style={{ animationDelay: "400ms" }}>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-success" />
            <h2 className="text-lg font-semibold">Resumo Financeiro</h2>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-gradient-to-br from-success/15 to-transparent border border-success/20 p-4">
              <div className="text-[11px] uppercase tracking-widest text-success">Total Recebido</div>
              <div className="text-2xl font-bold mt-1">R$ <CountUp value={totalPaid} decimals={2} /></div>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-destructive/15 to-transparent border border-destructive/20 p-4">
              <div className="text-[11px] uppercase tracking-widest text-destructive">Total Pendente</div>
              <div className="text-2xl font-bold mt-1">R$ <CountUp value={totalPending} decimals={2} /></div>
            </div>
            <Link to="/financial" className="block text-center text-xs text-primary hover:underline pt-1">Gerenciar financeiro →</Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
