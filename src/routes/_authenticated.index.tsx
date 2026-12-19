import { createFileRoute, Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Users, Clock, DollarSign, CalendarDays, Wallet, Receipt, ArrowUpRight, ArrowDownRight, Minus, LoaderCircle, CheckCircle2, Bell, GraduationCap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/lib/store';
import { dashboardOptions, PERIODS, safePeriod, comparison, money, number, periodBounds, shortDate, type DashboardSummary } from '@/lib/dashboard';
import { GlassCard, Button, Badge } from '@/components/ui-bits';
import { DashboardCharts } from '@/components/dashboard-charts';

export const Route = createFileRoute('/_authenticated/')({
  validateSearch: (search: Record<string, unknown>): { period?: string } => typeof search['period'] === 'string' ? { period: search['period'] } : {},
  loaderDeps: ({ search }) => ({ period: safePeriod(search.period) }),
  loader: async ({ context, deps }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error('Entre na sua conta para abrir o Dashboard.');
    await context.queryClient.ensureQueryData(dashboardOptions(data.user.id, deps.period));
    return { userId: data.user.id };
  },
  head: () => ({ meta: [
    { title: 'Dashboard · EduMaster Pro' },
    { name: 'description', content: 'Indicadores, receitas, aulas, desempenho e pendências da sua gestão de ensino.' },
    { property: 'og:title', content: 'Dashboard · EduMaster Pro' },
    { property: 'og:description', content: 'Visão profissional e privada da sua operação como professor.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  pendingMs: 0,
  pendingComponent: DashboardLoading,
  errorComponent: DashboardError,
  notFoundComponent: () => <p>Dashboard não encontrado.</p>,
  component: Dashboard,
});
function DashboardLoading() {
  return <div role="status" className="flex items-center justify-center gap-3 py-24 text-muted-foreground"><LoaderCircle className="h-6 w-6 animate-spin" />Carregando Dashboard...</div>;
}
function DashboardError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <GlassCard><p className="mb-4 text-sm">Não foi possível carregar o Dashboard. Seus dados permanecem salvos.</p><Button onClick={async () => { await router.invalidate(); reset(); }}>Tentar novamente</Button></GlassCard>;
}
function Dashboard() {
  const { userId } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const period = safePeriod(search.period);
  const bounds = periodBounds(period);
  const { data, isFetching } = useSuspenseQuery(dashboardOptions(userId, period));
  const { loading, updateLesson } = useStore();
  const queryClient = useQueryClient();
  const receive = useMutation({
    mutationFn: (id: string) => updateLesson(id, { status: 'paid' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dashboard', userId] }),
  });
  const label = PERIODS.find(p => p.value === period)?.label ?? 'Este mês';
  const metricDefinitions = [
    { key: 'activeStudents', label: 'Alunos ativos', icon: Users, color: 'text-primary bg-primary/15', format: (v: number) => number(v) },
    { key: 'revenue', label: period === 'month' || period === 'previous' ? 'Receita do mês' : 'Receita do período', icon: DollarSign, color: 'text-success bg-success/15', format: money },
    { key: 'lessons', label: period === 'month' || period === 'previous' ? 'Aulas no mês' : 'Aulas no período', icon: CalendarDays, color: 'text-info bg-info/15', format: (v: number) => number(v) },
    { key: 'hours', label: period === 'month' || period === 'previous' ? 'Horas lecionadas no mês' : 'Horas lecionadas no período', icon: Clock, color: 'text-warning bg-warning/15', format: (v: number) => `${number(v, 1)} h` },
    { key: 'pending', label: 'Valor pendente a receber', icon: Wallet, color: 'text-destructive bg-destructive/15', format: money },
    { key: 'ticket', label: 'Ticket médio por aula', icon: Receipt, color: 'text-primary bg-primary/15', format: money },
  ] as const;
  if (loading) return <DashboardLoading />;
  return <div className="space-y-5">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0"><div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">EDUMASTER PRO · VISÃO GERAL</div><h1 className="text-3xl font-bold tracking-tight">Dashboard</h1><p className="mt-2 text-sm text-muted-foreground">Seu ensino em números. Mais clareza para decidir.</p></div>
      <label className="block w-full sm:w-52"><span className="mb-1.5 block text-xs text-muted-foreground">Período do Dashboard</span><select className="w-full rounded-xl border border-input bg-popover px-3 py-2.5 text-sm text-popover-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={period} onChange={e => navigate({ search: prev => ({ ...prev, period: safePeriod(e.target.value) }) })}>
        {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select></label>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><p>{label} · {shortDate(bounds.start)} a {shortDate(new Date(new Date(`${bounds.end}T12:00:00`).getTime() - 86400000).toISOString())}</p><div className="flex flex-wrap items-center gap-3"><Link to="/classes" className="inline-flex items-center gap-1.5 hover:text-foreground"><GraduationCap className="h-3.5 w-3.5" />{data.activeClasses} turmas ativas · {data.completedClasses} concluídas</Link>{isFetching && <span role="status" className="inline-flex items-center gap-1"><LoaderCircle className="h-3 w-3 animate-spin" />Atualizando...</span>}</div></div>
    <section aria-label="Indicadores do Dashboard" className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
      {metricDefinitions.map((m, i) => {
        const delta = comparison(data.current[m.key], data.previous[m.key], m.key === 'pending');
        const Trend = delta.tone === 'good' ? ArrowUpRight : delta.tone === 'bad' ? ArrowDownRight : Minus;
        return <GlassCard key={m.key} className="min-w-0 !p-4 motion-safe:animate-float-in" style={{ animationDelay: `${i * 50}ms` }} role="group" aria-label={m.label}>
          <div className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${m.color}`}><m.icon className="h-5 w-5" /></div>
          <h2 className="min-h-8 text-[11px] font-medium text-muted-foreground">{m.label}</h2><p className="mt-1 break-words text-xl font-bold tracking-tight tabular-nums sm:text-2xl" data-testid={`kpi-${m.key}`}>{m.format(data.current[m.key])}</p>
          <div className={`mt-3 flex items-center gap-1 text-xs ${delta.tone === 'good' ? 'text-success' : delta.tone === 'bad' ? 'text-destructive' : 'text-muted-foreground'}`}><Trend className="h-3.5 w-3.5 shrink-0" />{delta.label}</div><p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{period === 'month' || period === 'previous' ? 'vs. mês anterior' : 'vs. período anterior equivalente'}</p>
        </GlassCard>;
      })}
    </section>
    <p className="text-[11px] leading-relaxed text-muted-foreground">Receita = aulas pagas pela data da aula. Ticket = valor total das aulas ÷ quantidade, incluindo transporte. Alunos ativos = cadastrados até o fim do período, fora de turmas atualmente concluídas; não há histórico de conclusão para reconstruir o status passado. Períodos mensais completos podem incluir aulas futuras.</p>
    <DashboardCharts data={data} />
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <GlassCard className="min-w-0" role="region" aria-label="Próximas aulas e pendências">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">Próximas aulas e pendências</h2><p className="mt-1 text-xs text-muted-foreground">Pagamentos mais antigos do período · {data.pendingCount} pendentes</p></div><Link to="/financial" className="text-xs text-primary hover:underline">Ver financeiro →</Link></div>
        {receive.isError && <p role="alert" className="mb-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Não foi possível receber o pagamento. Tente novamente.</p>}
        {receive.isSuccess && !receive.isPending && <p role="status" className="mb-3 text-xs text-success">Pagamento recebido com sucesso.</p>}
        <div className="space-y-2">{data.pending.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma pendência neste período.</p> : data.pending.map(l => <div key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-glass px-3 py-3">
          <div className="min-w-0"><p className="text-sm font-medium">{shortDate(l.date)}</p><p className="mt-1 text-[11px] text-muted-foreground">{l.startTime.slice(0,5)} às {l.endTime.slice(0,5)}</p><p className="mt-1 text-sm font-semibold">{money(l.value)}</p></div><Button variant="success" className="!px-3 !py-2 !text-xs" aria-label={`Receber aula de ${shortDate(l.date)}`} disabled={receive.isPending} onClick={() => receive.mutate(l.id)}>{receive.isPending && receive.variables === l.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}Receber</Button>
        </div>)}</div>
        {data.pendingCount > data.pending.length && <p className="mt-3 text-xs text-muted-foreground">Exibindo as 8 pendências mais antigas. Veja todas no Financeiro.</p>}
      </GlassCard>
      <Alerts data={data} />
    </div>
  </div>;
}
function Alerts({ data }: { data: DashboardSummary }) {
  const a = data.alerts;
  return <GlassCard className="min-w-0" role="region" aria-label="Alertas"><div className="mb-5 flex items-center gap-2"><Bell className="h-4 w-4 text-warning" /><h2 className="font-semibold">Alertas</h2></div><p className="mb-4 text-xs text-muted-foreground">Notas, frequência e pagamentos do período selecionado</p>
    <div className="space-y-4">
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3"><div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-medium">Média abaixo de 60</h3><Badge color="destructive">{a.lowGradesCount}</Badge></div>{a.lowGrades.map(s => <Link key={s.id} to="/students/$id" params={{ id: s.id }} className="mt-2 flex items-center justify-between gap-2 text-xs hover:text-primary"><span className="truncate">{s.name}</span><span className="shrink-0 text-destructive">{number(s.value, 1)} / 100 →</span></Link>)}{a.lowGradesCount === 0 && <p className="text-xs text-muted-foreground">Nenhum aluno com média baixa.</p>}{a.lowGradesCount > 5 && <Link to="/reports" className="mt-2 block text-xs text-primary">Ver todos nos relatórios →</Link>}</div>
      <div className="rounded-xl border border-warning/20 bg-warning/5 p-3"><div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-medium">Presença abaixo de 75%</h3><Badge color="warning">{a.lowAttendanceCount}</Badge></div>{a.lowAttendance.map(s => <Link key={s.id} to="/students/$id" params={{ id: s.id }} className="mt-2 flex items-center justify-between gap-2 text-xs hover:text-primary"><span className="truncate">{s.name}</span><span className="shrink-0 text-warning">{number(s.value, 1)}% →</span></Link>)}{a.lowAttendanceCount === 0 && <p className="text-xs text-muted-foreground">Nenhum aluno com frequência baixa.</p>}{a.lowAttendanceCount > 5 && <Link to="/students" className="mt-2 block text-xs text-primary">Ver todos os alunos →</Link>}</div>
      <Link to="/financial" className="block rounded-xl border border-destructive/20 bg-destructive/5 p-3 transition hover:border-destructive/40"><div className="flex items-center justify-between gap-2"><h3 className="text-xs font-medium">Pagamentos pendentes há mais de 7 dias</h3><Badge color="destructive">{a.overdueCount}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{a.overdueCount ? `${money(a.overdueValue)} a receber · Ver financeiro →` : 'Nenhum pagamento em atraso neste período.'}</p></Link>
    </div>
  </GlassCard>;
}
