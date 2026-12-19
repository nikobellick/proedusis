import { describe, it, expect } from 'vitest';
import { comparison, periodBounds, money, safePeriod } from '../lib/dashboard';
describe('Períodos do Dashboard', () => {
  const now = new Date(2026, 11, 19);
  it('seleciona este mês e compara com o mês anterior', () => {
    expect(periodBounds('month', now)).toEqual({ start: '2026-12-01', end: '2027-01-01', previousStart: '2026-11-01', today: '2026-12-19' });
  });
  it('seleciona mês passado', () => {
    expect(periodBounds('previous', now)).toMatchObject({ start: '2026-11-01', end: '2026-12-01', previousStart: '2026-10-01' });
  });
  it('seleciona os últimos três meses incluindo o atual', () => {
    expect(periodBounds('three', now)).toMatchObject({ start: '2026-10-01', end: '2027-01-01', previousStart: '2026-07-01' });
  });
  it('seleciona os últimos seis meses incluindo o atual', () => {
    expect(periodBounds('six', new Date(2026, 0, 20))).toMatchObject({ start: '2025-08-01', end: '2026-02-01', previousStart: '2025-02-01' });
  });
});
describe('Comparações e moeda', () => {
  it('mostra melhoria em verde e piora em vermelho', () => {
    expect(comparison(120, 100)).toEqual({ label: '+20,0%', tone: 'good' });
    expect(comparison(80, 100)).toEqual({ label: '-20,0%', tone: 'bad' });
  });
  it('reduzir pendências é melhoria', () => {
    expect(comparison(80, 100, true).tone).toBe('good');
    expect(comparison(120, 100, true).tone).toBe('bad');
  });
  it('não inventa percentual quando a base é zero', () => {
    expect(comparison(100, 0)).toEqual({ label: 'Sem base anterior', tone: 'neutral' });
    expect(comparison(0, 0)).toEqual({ label: '0,0%', tone: 'neutral' });
  });
  it('formata Real com milhar e vírgula decimal', () => {
    expect(money(1234.56).replace(/\s/g, ' ')).toBe('R$ 1.234,56');
  });
  it('usa este mês para uma opção desconhecida', () => expect(safePeriod('invalid')).toBe('month'));
});
