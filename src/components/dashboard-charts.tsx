import type { ReactNode } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from './ui-bits';
import { localDate, money, number, type DashboardSummary } from '@/lib/dashboard';

const colors = ['var(--success)', 'var(--destructive)', 'var(--muted-foreground)'];
const axis = { fill: 'var(--muted-foreground)', fontSize: 11 };
const tooltip = { background: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--popover-foreground)', fontSize: 12 };
const currencyTick = (v: number) => money(v);
const percentTick = (v: number) => `${number(v)}%`;
const monthTick = (v: string) => localDate(v).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
const weekTick = (v: string) => localDate(v).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
function Empty({ detail }: { detail?: string }) {
  return <div className="flex h-[260px] flex-col items-center justify-center gap-3 text-center text-muted-foreground"><BarChart3 className="h-9 w-9 opacity-40" /><p className="text-sm">Sem dados neste período</p>{detail && <p className="max-w-sm text-xs leading-relaxed">{detail}</p>}</div>;
}
function ChartPanel({ title, subtitle, hasData, children, detail, className = '' }: { title: string; subtitle: string; hasData: boolean; children?: ReactNode; detail?: string; className?: string }) {
  return <GlassCard className={`min-w-0 overflow-hidden ${className}`} role="region" aria-label={title}>
    <h2 className="text-base font-semibold">{title}</h2><p className="mt-1 mb-5 text-xs text-muted-foreground">{subtitle}</p>
    {hasData ? <div className="h-[260px] w-full min-w-0">{children}</div> : <Empty detail={detail} />}
  </GlassCard>;
}
export function DashboardCharts({ data }: { data: DashboardSummary }) {
  return <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <ChartPanel title="Receita dos últimos 6 meses" subtitle="Valores recebidos por mês da aula • dentro do período selecionado" hasData={data.monthly.some(v => v.value > 0)}>
      <ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthly} margin={{ top: 10, right: 8, bottom: 0, left: 8 }} accessibilityLayer>
        <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={monthTick} tick={axis} tickLine={false} axisLine={false} /><YAxis tick={axis} tickFormatter={currencyTick} width={92} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltip} labelFormatter={v => localDate(String(v)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} formatter={v => [money(Number(v)), 'Receita']} cursor={{ fill: 'var(--glass)' }} /><Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={42} isAnimationActive={false} />
      </BarChart></ResponsiveContainer>
    </ChartPanel>
    <ChartPanel title="Aulas por semana" subtitle="Últimas 8 semanas • início na segunda-feira • dentro do período" hasData={data.weekly.some(v => v.value > 0)}>
      <ResponsiveContainer width="100%" height="100%"><LineChart data={data.weekly} margin={{ top: 10, right: 14, left: -25, bottom: 0 }} accessibilityLayer>
        <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={weekTick} tick={axis} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltip} labelFormatter={v => `Semana de ${weekTick(String(v))}`} formatter={v => [number(Number(v)), 'Aulas']} /><Line dataKey="value" type="monotone" stroke="var(--info)" strokeWidth={3} dot={{ r: 4, fill: 'var(--info)' }} isAnimationActive={false} />
      </LineChart></ResponsiveContainer>
    </ChartPanel>
    <ChartPanel title="Desempenho dos alunos" subtitle="Média das notas do período • aprovação a partir de 60" hasData={data.outcomes.some(v => v.value > 0)}>
      <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.outcomes.filter(v => v.value > 0)} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={4} stroke="var(--background)" isAnimationActive={false}>
          {data.outcomes.filter(v => v.value > 0).map(v => <Cell key={v.name} fill={colors[data.outcomes.findIndex(o => o.name === v.name)]} />)}
        </Pie><Tooltip contentStyle={tooltip} formatter={v => [number(Number(v)), 'Alunos']} /></PieChart></ResponsiveContainer>
        <ul className="space-y-4 pr-1">{data.outcomes.map((v, i) => <li key={v.name}><div className="flex items-center gap-2 text-[11px] text-muted-foreground"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[i] }} />{v.name}</div><p className="mt-1 pl-4 text-xl font-semibold">{number(v.value)}</p></li>)}</ul>
      </div>
    </ChartPanel>
    <ChartPanel title="Top 5 turmas por receita" subtitle="Receita recebida no período selecionado" hasData={data.classRevenue.length > 0} detail="As aulas atuais não possuem vínculo com uma turma. Não é possível atribuir a receita sem essa informação.">
      <ResponsiveContainer width="100%" height="100%"><BarChart data={data.classRevenue} layout="vertical" margin={{ right: 10 }} accessibilityLayer><CartesianGrid stroke="var(--border)" horizontal={false} /><XAxis type="number" tick={axis} tickFormatter={currencyTick} /><YAxis type="category" dataKey="name" tick={axis} width={110} /><Tooltip contentStyle={tooltip} formatter={v => [money(Number(v)), 'Receita']} /><Bar dataKey="value" fill="var(--success)" radius={[0, 6, 6, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer>
    </ChartPanel>
    <ChartPanel title="Presença por turma" subtitle="Percentual de registros de presença no período" hasData={data.attendance.length > 0} className="lg:col-span-2">
      <ResponsiveContainer width="100%" height="100%"><BarChart data={data.attendance} margin={{ top: 10, right: 8, left: -15, bottom: 0 }} accessibilityLayer><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} tickFormatter={percentTick} tick={axis} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltip} formatter={v => [`${number(Number(v), 1)}%`, 'Presença']} cursor={{ fill: 'var(--glass)' }} /><Bar dataKey="value" fill="var(--info)" maxBarSize={52} radius={[6, 6, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer>
    </ChartPanel>
  </div>;
}
