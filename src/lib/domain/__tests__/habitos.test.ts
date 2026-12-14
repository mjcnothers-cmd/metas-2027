import { describe, expect, it } from 'vitest';
import type { Goal, GoalEntry, GoalPeriod } from '../../types';
import { melhorSequencia, registosPositivosDoDia, sequenciaAtual, taxaCumprimento, textoSequencia, unidadeSequencia } from '../habitos';

const habito = (id: string, inicio = '2027-01-01'): Goal => ({
  id, modulo: 'saude', titulo: id, tipo: 'sim_nao', unidade: '',
  data_inicio: inicio, data_fim: null, arquivado_em: null, created_at: '',
});
const periodo = (goal_id: string, frequencia: GoalPeriod['frequencia'], alvo: number, inicio = '2027-01-01', fim: string | null = null): GoalPeriod =>
  ({ id: `p-${goal_id}-${inicio}`, goal_id, inicio, fim, frequencia, alvo, created_at: '' });
let n = 0;
const reg = (goal_id: string, data: string, valor = 1, substitui: string | null = null): GoalEntry =>
  ({ id: `e${n++}`, goal_id, data, valor, nota: '', substitui_id: substitui, created_at: '' });

describe('hábito diário', () => {
  const g = habito('agua');
  const p = [periodo('agua', 'diaria', 1)];
  // 1 a 3 feito, 4 falhou, 5 a 7 feito
  const e = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-05', '2027-01-06', '2027-01-07'].map((d) => reg('agua', d));

  it('sequência atual conta até hoje quando hoje está feito', () => {
    expect(sequenciaAtual(g, p, e, '2027-01-07')).toBe(3);
  });
  it('hoje ainda por fazer não quebra a sequência', () => {
    expect(sequenciaAtual(g, p, e, '2027-01-08')).toBe(3);
  });
  it('um dia falhado (ontem) quebra a sequência', () => {
    expect(sequenciaAtual(g, p, e, '2027-01-09')).toBe(0);
  });
  it('melhor sequência', () => {
    expect(melhorSequencia(g, p, e, '2027-01-09')).toBe(3);
  });
  it('taxa de cumprimento ignora o dia em curso por fazer', () => {
    // janelas fechadas: 1..8 (8 dias), cumpridas 6
    expect(taxaCumprimento(g, p, e, '2027-01-09', 30)).toEqual({ cumpridas: 6, total: 8, percentagem: 75 });
  });
  it('um registo corrigido para 0 deixa de contar', () => {
    const original = reg('agua', '2027-01-08');
    const correcao = reg('agua', '2027-01-08', 0, original.id);
    expect(sequenciaAtual(g, p, [...e, original], '2027-01-08')).toBe(4);
    expect(sequenciaAtual(g, p, [...e, original, correcao], '2027-01-08')).toBe(3);
    expect(registosPositivosDoDia('agua', [...e, original, correcao], '2027-01-08')).toHaveLength(0);
  });
});

describe('hábito semanal (3 vezes por semana)', () => {
  const g = habito('treino', '2027-01-04'); // segunda-feira
  const p = [periodo('treino', 'semanal', 3, '2027-01-04')];
  const e = [
    // semana 1: 3 treinos (cumprida)
    reg('treino', '2027-01-04'), reg('treino', '2027-01-06'), reg('treino', '2027-01-08'),
    // semana 2: 3 treinos (cumprida)
    reg('treino', '2027-01-11'), reg('treino', '2027-01-13'), reg('treino', '2027-01-15'),
    // semana 3 (em curso): 1 treino
    reg('treino', '2027-01-18'),
  ];
  it('sequência em semanas, com a semana em curso ainda aberta', () => {
    expect(sequenciaAtual(g, p, e, '2027-01-19')).toBe(2);
    expect(unidadeSequencia('semanal', 2)).toBe('semanas');
  });
  it('taxa nas últimas semanas fechadas', () => {
    expect(taxaCumprimento(g, p, e, '2027-01-19', 4)).toEqual({ cumpridas: 2, total: 2, percentagem: 100 });
  });
});

describe('mudança de meta a meio do ano', () => {
  it('usa o alvo do período de cada janela', () => {
    const g = habito('passos');
    const p = [periodo('passos', 'diaria', 1, '2027-01-01', '2027-01-03'), periodo('passos', 'diaria', 2, '2027-01-04')];
    const e = [reg('passos', '2027-01-02'), reg('passos', '2027-01-03'), reg('passos', '2027-01-04')];
    // dia 4 tem 1 de 2: não cumprido, mas é o dia em curso
    expect(sequenciaAtual(g, p, e, '2027-01-04')).toBe(2);
    expect(sequenciaAtual(g, p, [...e, reg('passos', '2027-01-04')], '2027-01-04')).toBe(3);
  });
});

describe('texto da sequência', () => {
  it('concordância em género e número', () => {
    expect(textoSequencia('diaria', 1)).toBe('dia seguido');
    expect(textoSequencia('diaria', 4)).toBe('dias seguidos');
    expect(textoSequencia('semanal', 1)).toBe('semana seguida');
    expect(textoSequencia('semanal', 3)).toBe('semanas seguidas');
    expect(textoSequencia('mensal', 2)).toBe('meses seguidos');
  });
});

describe('sem dados', () => {
  it('hábito sem registos', () => {
    const g = habito('x');
    const p = [periodo('x', 'diaria', 1)];
    expect(sequenciaAtual(g, p, [], '2027-01-01')).toBe(0);
    expect(taxaCumprimento(g, p, [], '2027-01-01', 30)).toEqual({ cumpridas: 0, total: 0, percentagem: null });
  });
});
