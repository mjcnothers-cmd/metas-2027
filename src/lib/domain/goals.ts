// Motor de objetivos: períodos, janelas de avaliação, progresso e sequências.
import type { Frequencia, Goal, GoalEntry, GoalPeriod } from '../types';
import { addDays, diffDays, endOfMonth, endOfWeek, endOfYear, startOfMonth, startOfWeek, startOfYear } from './dates';

export interface Janela {
  inicio: string;
  fim: string;
}

/** Janela de avaliação da frequência que contém a data de referência. */
export function janela(freq: Frequencia, data: string, goal?: Pick<Goal, 'data_inicio' | 'data_fim'>): Janela {
  switch (freq) {
    case 'diaria':
      return { inicio: data, fim: data };
    case 'semanal':
      return { inicio: startOfWeek(data), fim: endOfWeek(data) };
    case 'mensal':
      return { inicio: startOfMonth(data), fim: endOfMonth(data) };
    case 'anual':
      return { inicio: startOfYear(data), fim: endOfYear(data) };
    case 'unica':
      return { inicio: goal?.data_inicio ?? data, fim: goal?.data_fim ?? endOfYear(data) };
  }
}

/** Registos válidos: um registo substituído por uma correção deixa de contar. */
export function registosEfetivos<T extends { id: string; substitui_id: string | null }>(entries: T[]): T[] {
  const substituidos = new Set(entries.map((e) => e.substitui_id).filter((x): x is string => !!x));
  return entries.filter((e) => !substituidos.has(e.id));
}

/** Período ativo numa data. Se houver sobreposição, ganha o que começou mais tarde. */
export function periodoAtivo(periods: GoalPeriod[], goalId: string, data: string): GoalPeriod | null {
  const candidatos = periods
    .filter((p) => p.goal_id === goalId && p.inicio <= data && (p.fim === null || p.fim >= data))
    .sort((a, b) => b.inicio.localeCompare(a.inicio));
  return candidatos[0] ?? null;
}

export interface Progresso {
  alvo: number;
  realizado: number;
  percentagem: number;   // 0–100, limitado a 100
  cumprido: boolean;
  janela: Janela;
  semPeriodo: boolean;
}

/** Progresso do objetivo na janela que contém a data de referência. */
export function progresso(goal: Goal, periods: GoalPeriod[], entries: GoalEntry[], data: string): Progresso {
  const periodo = periodoAtivo(periods, goal.id, data);
  if (!periodo) {
    return { alvo: 0, realizado: 0, percentagem: 0, cumprido: false, janela: { inicio: data, fim: data }, semPeriodo: true };
  }
  const j = janela(periodo.frequencia, data, goal);
  const realizado = registosEfetivos(entries)
    .filter((e) => e.goal_id === goal.id && e.data >= j.inicio && e.data <= j.fim)
    .reduce((soma, e) => soma + e.valor, 0);
  const alvo = periodo.alvo;
  const percentagem = alvo > 0 ? Math.min(100, (realizado / alvo) * 100) : 0;
  return { alvo, realizado, percentagem, cumprido: alvo > 0 && realizado >= alvo, janela: j, semPeriodo: false };
}

/** Dias seguidos com registo positivo, a terminar em `fim` (ou na véspera, se `fim` ainda não tem registo). */
export function sequencia(diasComRegisto: Set<string>, fim: string): number {
  let d = diasComRegisto.has(fim) ? fim : addDays(fim, -1);
  let n = 0;
  while (diasComRegisto.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Estado do objetivo para apresentação. */
export function estado(p: Progresso): 'Por iniciar' | 'Em curso' | 'Concluída' {
  if (p.cumprido) return 'Concluída';
  return p.realizado > 0 ? 'Em curso' : 'Por iniciar';
}

/** Objetivos com prazo nos próximos `dias` dias (data de fim do objetivo ou fim do último período). */
export function proximosDoPrazo(goals: Goal[], periods: GoalPeriod[], hoje: string, dias = 60): Goal[] {
  return goals
    .filter((g) => !g.arquivado_em)
    .filter((g) => {
      const fimPeriodo = periods.filter((p) => p.goal_id === g.id && p.fim).map((p) => p.fim as string);
      const fins = [g.data_fim, ...fimPeriodo].filter((x): x is string => !!x && x >= hoje);
      return fins.some((f) => diffDays(hoje, f) <= dias);
    })
    .sort((a, b) => (a.data_fim ?? '').localeCompare(b.data_fim ?? ''));
}
