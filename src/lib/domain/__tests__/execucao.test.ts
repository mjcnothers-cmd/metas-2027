import { describe, expect, it } from 'vitest';
import type { Goal, GoalEntry, GoalPeriod } from '../../types';
import { execucaoAnual, objetivosDoAno } from '../execucao';

const goal = (id: string, inicio = '2027-01-01', fim: string | null = '2027-12-31'): Goal =>
  ({ id, modulo: 'formacao', titulo: id, tipo: 'numerico', unidade: '', data_inicio: inicio, data_fim: fim, arquivado_em: null, created_at: '' });
const per = (goal_id: string, frequencia: GoalPeriod['frequencia'], alvo: number, inicio = '2027-01-01', fim: string | null = null): GoalPeriod =>
  ({ id: `${goal_id}${inicio}`, goal_id, inicio, fim, frequencia, alvo, created_at: '' });
let n = 0;
const reg = (goal_id: string, data: string, valor: number): GoalEntry => ({ id: `e${++n}`, goal_id, data, valor, nota: '', substitui_id: null, created_at: '' });

describe('execução anual', () => {
  it('mensal: 2 livros por mês = 24 no ano; esperado até meio do ano', () => {
    const g = goal('livros');
    const e = execucaoAnual(g, [per('livros', 'mensal', 2)], [reg('livros', '2027-01-10', 2), reg('livros', '2027-02-10', 2), reg('livros', '2027-03-01', 2)], 2027, '2027-03-31');
    expect(e.alvo).toBe(24);
    expect(e.realizado).toBe(6);
    expect(e.pct).toBeCloseTo(25, 5);
    expect(e.esperadoPct).toBeCloseTo(25, 5);
    expect(e.estado).toBe('em_linha');
  });

  it('diário: 365 dias; atrasado quando bem abaixo do esperado', () => {
    const e = execucaoAnual(goal('d'), [per('d', 'diaria', 1)], [reg('d', '2027-01-01', 1)], 2027, '2027-01-31');
    expect(e.alvo).toBe(365);
    expect(e.estado).toBe('atrasado');
  });

  it('semanal: semanas que atravessam o ano contam em proporção', () => {
    // 2027 começa numa sexta: a primeira semana tem 3 dias no ano
    const e = execucaoAnual(goal('s'), [per('s', 'semanal', 7)], [], 2027, '2026-12-15');
    expect(e.alvo).toBeCloseTo(365, 5);
    expect(e.estado).toBe('por_iniciar');
  });

  it('mudança de meta a meio do ano e objetivo que começa em julho', () => {
    const g = goal('m', '2027-07-01');
    const e = execucaoAnual(g, [per('m', 'mensal', 10, '2027-07-01', '2027-09-30'), per('m', 'mensal', 20, '2027-10-01')], [reg('m', '2027-07-05', 30)], 2027, '2027-12-31');
    expect(e.alvo).toBe(30 + 60);
    expect(e.pct).toBeCloseTo(33.33, 1);
  });

  it('anual e única; concluído', () => {
    expect(execucaoAnual(goal('a'), [per('a', 'anual', 12)], [reg('a', '2027-05-01', 12)], 2027, '2027-06-01').estado).toBe('concluido');
    const u = execucaoAnual(goal('u', '2027-01-01', '2028-12-31'), [per('u', 'unica', 100)], [], 2027, '2027-06-01');
    expect(u.alvo).toBeCloseTo(50, 0); // metade do prazo cai em 2027
  });

  it('objetivos do ano', () => {
    expect(objetivosDoAno([goal('a'), goal('b', '2026-01-01', '2026-12-31'), goal('c', '2026-06-01', null)], 2027).map((g) => g.id)).toEqual(['a', 'c']);
  });
});
