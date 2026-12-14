import { describe, expect, it } from 'vitest';
import type { Goal, GoalEntry, GoalPeriod } from '../../types';
import { estado, janela, periodoAtivo, progresso, proximosDoPrazo, registosEfetivos, sequencia } from '../goals';

const goal: Goal = {
  id: 'g1', modulo: 'saude', titulo: 'Musculação', tipo: 'numerico', unidade: 'treinos',
  data_inicio: '2027-01-01', data_fim: null, arquivado_em: null, created_at: '2026-12-01',
};

const periodos = (): GoalPeriod[] => [
  { id: 'p1', goal_id: 'g1', inicio: '2027-01-01', fim: '2027-03-31', frequencia: 'semanal', alvo: 3, created_at: '' },
  { id: 'p2', goal_id: 'g1', inicio: '2027-04-01', fim: null, frequencia: 'semanal', alvo: 4, created_at: '' },
];

const registo = (id: string, data: string, valor: number, substitui: string | null = null): GoalEntry =>
  ({ id, goal_id: 'g1', data, valor, nota: '', substitui_id: substitui, created_at: '' });

describe('janelas de avaliação', () => {
  it('semana começa à segunda-feira', () => {
    // 2027-01-06 é quarta-feira
    expect(janela('semanal', '2027-01-06')).toEqual({ inicio: '2027-01-04', fim: '2027-01-10' });
  });
  it('mês e ano', () => {
    expect(janela('mensal', '2027-02-14')).toEqual({ inicio: '2027-02-01', fim: '2027-02-28' });
    expect(janela('anual', '2027-06-01')).toEqual({ inicio: '2027-01-01', fim: '2027-12-31' });
  });
});

describe('períodos e alteração de meta sem alterar código', () => {
  it('mudar de 3 para 4 treinos por semana a partir de abril', () => {
    const p = periodos();
    expect(periodoAtivo(p, 'g1', '2027-03-15')?.alvo).toBe(3);
    expect(periodoAtivo(p, 'g1', '2027-04-02')?.alvo).toBe(4);
  });
  it('sem período na data devolve null', () => {
    expect(periodoAtivo(periodos(), 'g1', '2026-06-01')).toBeNull();
  });
});

describe('progresso', () => {
  it('soma os registos da semana e compara com o alvo', () => {
    const entries = [registo('a', '2027-04-05', 2), registo('b', '2027-04-07', 1), registo('c', '2027-03-30', 3)];
    const r = progresso(goal, periodos(), entries, '2027-04-08');
    expect(r.alvo).toBe(4);
    expect(r.realizado).toBe(3);
    expect(r.cumprido).toBe(false);
    expect(r.percentagem).toBeCloseTo(75);
    expect(estado(r)).toBe('Em curso');
  });
  it('uma correção substitui o registo original sem o apagar', () => {
    const entries = [registo('a', '2027-04-05', 2), registo('b', '2027-04-06', 2, 'a')];
    expect(registosEfetivos(entries).map((e) => e.id)).toEqual(['b']);
    expect(progresso(goal, periodos(), entries, '2027-04-08').realizado).toBe(2);
  });
  it('percentagem limitada a 100 e estado concluída', () => {
    const entries = [registo('a', '2027-04-05', 6)];
    const r = progresso(goal, periodos(), entries, '2027-04-08');
    expect(r.percentagem).toBe(100);
    expect(estado(r)).toBe('Concluída');
  });
  it('sem período devolve estado por iniciar', () => {
    const r = progresso(goal, [], [], '2027-04-08');
    expect(r.semPeriodo).toBe(true);
    expect(estado(r)).toBe('Por iniciar');
  });
});

describe('sequências e prazos', () => {
  it('conta dias seguidos a terminar no dia de referência', () => {
    const dias = new Set(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-05']);
    expect(sequencia(dias, '2027-01-03')).toBe(3);
    expect(sequencia(dias, '2027-01-04')).toBe(3); // sem registo hoje: conta a partir da véspera
    expect(sequencia(dias, '2027-01-05')).toBe(1);
  });
  it('objetivos com prazo próximo', () => {
    const g2: Goal = { ...goal, id: 'g2', titulo: 'Francês', data_fim: '2027-06-30' };
    const r = proximosDoPrazo([goal, g2], periodos(), '2027-06-01', 60);
    expect(r.map((g) => g.id)).toEqual(['g2']);
  });
});
