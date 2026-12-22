import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { dashboardSchema, dateKey, periodBounds } from '../lib/dashboard';

// Opt-in: uses only the temporary account minted for the current verification.
// Every fixture is tracked by its returned id and removed in finally.
const enabled = process.env['DASHBOARD_INTEGRATION'] === '1';
describe.skipIf(!enabled)('Resumo real do Dashboard com conta temporária', () => {
  it('calcula totais, comparação, aprovação, presença, atraso e ordenação sem modificar dados reais', async () => {
    const path = `${homedir()}/.cache/lovable-auth/session.json`;
    expect(existsSync(path)).toBe(true);
    const minted = JSON.parse(readFileSync(path, 'utf8'));
    expect(minted.email.startsWith('agent-test+')).toBe(true);
    const client = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${minted.session.access_token}` } },
    });
    const { data: auth, error: authError } = await client.auth.getUser(minted.session.access_token);
    if (authError || !auth.user) throw new Error('Conta temporária indisponível');
    const user_id = auth.user.id;
    const owned = new Map<string, string[]>();
    async function insert(table: string, rows: Record<string, unknown>[]) {
      const { data, error } = await client.from(table).insert(rows.map(r => ({ user_id, ...r }))).select('id');
      if (error) throw new Error(`Falha ao criar registros de teste em ${table}`);
      const ids = (data ?? []).map(r => r.id as string);
      owned.set(table, [...(owned.get(table) ?? []), ...ids]);
      return ids;
    }
    const today = new Date();
    const dates = (ago: number) => { const d = new Date(today); d.setDate(d.getDate() - ago); return dateKey(d); };
    const bounds = periodBounds('month', today);
    try {
      const [classId] = await insert('classes', [{ name: 'Verificação temporária', subject: 'Teste', schedule: '', room: '', color: '#6C5CE7', completed: false }]);
      const students = await insert('students', ['60','59','Sem nota','100'].map(name => ({ name, class_id: classId, email: '', phone: '' })));
      await insert('grades', [
        { student_id: students[0], title: 'Teste', value: 60, date: dates(0) },
        { student_id: students[1], title: 'Teste', value: 59, date: dates(0) },
        { student_id: students[3], title: 'Teste', value: 100, date: dates(0) },
      ]);
      await insert('attendance', [0,1,2,3].flatMap(i => [
        { student_id: students[0], date: dates(0), present: i < 3 },
        { student_id: students[1], date: dates(0), present: i < 2 },
      ]));
      const base = { start_time: '10:00', end_time: '12:00', hourly_rate: 80, include_transport: true, transport_fee: 15 };
      await insert('lessons', [
        { ...base, date: dates(0), status: 'paid' },
        { ...base, date: dates(8), status: 'pending' },
        { ...base, date: dates(7), status: 'pending' },
        { ...base, date: bounds.previousStart, status: 'paid', hourly_rate: 40 },
      ]);
      const { data, error } = await client.rpc('get_dashboard_summary', { p_start: bounds.start, p_end: bounds.end, p_today: bounds.today });
      if (error) throw new Error('Falha ao consultar resumo de teste');
      const summary = dashboardSchema.parse(data);
      // Last week of the month ensures both pending lessons are in the selected month.
      const inMonth = [dates(7), dates(8)].filter(d => d >= bounds.start).length;
      expect(summary.current.activeStudents).toBe(4);
      expect(summary.current.revenue).toBe(175);
      expect(summary.previous.revenue).toBe(95);
      expect(summary.current.lessons).toBe(1 + inMonth);
      expect(summary.current.hours).toBe(2 * (1 + inMonth));
      expect(summary.current.ticket).toBe(175);
      expect(summary.current.pending).toBe(175 * inMonth);
      expect(summary.outcomes.map(v => v.value)).toEqual([2,1,1]);
      expect(summary.alerts.lowGradesCount).toBe(1);
      expect(summary.alerts.lowGrades[0]?.value).toBe(59);
      expect(summary.alerts.lowAttendanceCount).toBe(1);
      expect(summary.alerts.lowAttendance[0]?.value).toBe(50);
      expect(summary.attendance[0]?.value).toBe(62.5);
      expect(summary.alerts.overdueCount).toBe(dates(8) >= bounds.start ? 1 : 0);
      expect(summary.pending.map(v => v.date)).toEqual(summary.pending.map(v => v.date).sort());
      expect(summary.monthly).toHaveLength(6);
      expect(summary.weekly).toHaveLength(8);
      expect(summary.classRevenue).toEqual([]);
    } finally {
      for (const table of ['attendance','grades','lessons','students','classes']) {
        const ids = owned.get(table) ?? [];
        if (ids.length) {
          const { error } = await client.from(table).delete().in('id', ids).eq('user_id', user_id);
          if (error) throw new Error(`Falha ao remover registros temporários de ${table}`);
        }
      }
    }
  }, 30000);
});
