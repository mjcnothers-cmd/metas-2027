// Execução anual dos objetivos: alvo do ano (somando as janelas de cada período), realizado e esperado até hoje.
import type { Goal, GoalEntry, GoalPeriod } from '../types';
import { addDays, diffDays } from './dates';
import { janela, registosEfetivos } from './goals';

export type EstadoExecucao = 'concluido' | 'adiantado' | 'em_linha' | 'atrasado' | 'por_iniciar' | 'sem_meta';

export interface Execucao {
  goal: Goal;
  alvo: number;
  realizado: number;
  /** % de execução do ano (pode passar de 100). */
  pct: number;
  /** % que devia estar feita até hoje. */
  esperadoPct: number;
  estado: EstadoExecucao;
}

const maxS = (a: string, b: string) => (a > b ? a : b);
const minS = (a: string, b: string) => (a < b ? a : b);

/**
 * Soma dos alvos das janelas entre `ini` e `fim`. Janelas parciais (p. ex. semana que atravessa o ano ou
 * período que começa a meio do mês) contam na proporção dos dias incluídos.
 */
function alvoEntre(goal: Goal, periods: GoalPeriod[], ini: string, fim: string): number {
  let total = 0;
  for (const p of periods) {
    const a = maxS(maxS(p.inicio, goal.data_inicio), ini);
    const b = minS(minS(p.fim ?? '9999-12-31', goal.data_fim ?? '9999-12-31'), fim);
    if (a > b) continue;
    if (p.frequencia === 'unica') {
      // alvo único distribuído pelos dias do objetivo
      const gi = maxS(p.inicio, goal.data_inicio);
      const gf = minS(p.fim ?? goal.data_fim ?? `${fim.slice(0, 4)}-12-31`, goal.data_fim ?? '9999-12-31');
      const dur = diffDays(gi, gf) + 1;
      total += dur > 0 ? (p.alvo * (diffDays(a, b) + 1)) / dur : 0;
      continue;
    }
    for (let d = a; d <= b; ) {
      const j = janela(p.frequencia, d, goal);
      const dentroFim = minS(j.fim, b);
      const tamanho = diffDays(j.inicio, j.fim) + 1;
      total += (p.alvo * (diffDays(d, dentroFim) + 1)) / tamanho;
      d = addDays(dentroFim, 1);
    }
  }
  return total;
}

export function execucaoAnual(goal: Goal, periods: GoalPeriod[], entries: GoalEntry[], ano: number, hoje: string): Execucao {
  const ini = `${ano}-01-01`;
  const fim = `${ano}-12-31`;
  const ps = periods.filter((p) => p.goal_id === goal.id);
  const alvo = alvoEntre(goal, ps, ini, fim);
  const realizado = registosEfetivos(entries)
    .filter((e) => e.goal_id === goal.id && e.data >= ini && e.data <= fim)
    .reduce((s, e) => s + e.valor, 0);
  const esperado = hoje < ini ? 0 : alvoEntre(goal, ps, ini, minS(hoje, fim));
  const pct = alvo > 0 ? (realizado / alvo) * 100 : 0;
  const esperadoPct = alvo > 0 ? Math.min(100, (esperado / alvo) * 100) : 0;
  let estado: EstadoExecucao;
  if (alvo <= 0) estado = 'sem_meta';
  else if (realizado >= alvo) estado = 'concluido';
  else if (esperado <= 0) estado = 'por_iniciar';
  else if (realizado >= esperado * 1.1) estado = 'adiantado';
  else if (realizado >= esperado * 0.9) estado = 'em_linha';
  else estado = 'atrasado';
  return { goal, alvo: Math.round(alvo * 100) / 100, realizado, pct, esperadoPct, estado };
}

/** Objetivos ativos que têm alguma parte no ano. */
export function objetivosDoAno(goals: Goal[], ano: number): Goal[] {
  return goals.filter((g) => !g.arquivado_em && g.data_inicio <= `${ano}-12-31` && (!g.data_fim || g.data_fim >= `${ano}-01-01`));
}
