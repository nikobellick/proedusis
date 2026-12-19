import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

export const PERIODS = [
  { value: 'month', label: 'Este mês' },
  { value: 'previous', label: 'Mês passado' },
  { value: 'three', label: 'Últimos 3 meses' },
  { value: 'six', label: 'Últimos 6 meses' },
] as const;
export type DashboardPeriod = typeof PERIODS[number]['value'];
export function safePeriod(value?: string): DashboardPeriod {
  return PERIODS.find(p => p.value === value)?.value ?? 'month';
}
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function periodBounds(period: DashboardPeriod, now = new Date()) {
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const count = period === 'three' ? 3 : period === 'six' ? 6 : 1;
  const end = new Date(month.getFullYear(), month.getMonth() + (period === 'previous' ? 0 : 1), 1);
  const start = new Date(end.getFullYear(), end.getMonth() - count, 1);
  const previousStart = new Date(start.getFullYear(), start.getMonth() - count, 1);
  return { start: dateKey(start), end: dateKey(end), previousStart: dateKey(previousStart), today: dateKey(now) };
}
export const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const number = (value: number, decimals = 0) => value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
export const localDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);
export const shortDate = (value: string) => localDate(value).toLocaleDateString('pt-BR');
export function comparison(current: number, previous: number, lowerIsBetter = false) {
  if (previous === 0 && current !== 0) return { label: 'Sem base anterior', tone: 'neutral' as const };
  const percent = previous === 0 ? 0 : (current - previous) / previous * 100;
  const tone = percent === 0 ? 'neutral' : (lowerIsBetter ? percent < 0 : percent > 0) ? 'good' : 'bad';
  return { label: `${percent > 0 ? '+' : ''}${number(percent, 1)}%`, tone };
}
const metrics = z.object({ activeStudents: z.number(), revenue: z.number(), lessons: z.number(), hours: z.number(), pending: z.number(), ticket: z.number() });
const series = z.array(z.object({ date: z.string(), value: z.number() }));
const studentAlert = z.array(z.object({ id: z.string(), name: z.string(), value: z.number() }));
export const dashboardSchema = z.object({
  current: metrics, previous: metrics,
  monthly: series, weekly: series,
  outcomes: z.array(z.object({ name: z.string(), value: z.number() })),
  classRevenue: z.array(z.object({ name: z.string(), value: z.number() })),
  attendance: z.array(z.object({ id: z.string(), name: z.string(), value: z.number(), records: z.number() })),
  pending: z.array(z.object({ id: z.string(), date: z.string(), value: z.number(), startTime: z.string(), endTime: z.string() })),
  pendingCount: z.number(),
  alerts: z.object({ lowGrades: studentAlert, lowGradesCount: z.number(), lowAttendance: studentAlert, lowAttendanceCount: z.number(), overdueCount: z.number(), overdueValue: z.number() }),
  activeClasses: z.number(), completedClasses: z.number(),
});
export type DashboardSummary = z.infer<typeof dashboardSchema>;
export function dashboardOptions(userId: string, period: DashboardPeriod) {
  const bounds = periodBounds(period);
  return queryOptions({
    queryKey: ['dashboard', userId, period, bounds.today],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_summary', { p_start: bounds.start, p_end: bounds.end, p_today: bounds.today });
      if (error) throw new Error('Não foi possível carregar o Dashboard. Tente novamente.');
      return dashboardSchema.parse(data);
    },
    staleTime: 30_000,
  });
}
