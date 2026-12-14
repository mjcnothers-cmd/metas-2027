// Hábitos: objetivos da área Saúde avaliados por janelas (dia, semana, mês…).
// Sequência = janelas seguidas com o alvo cumprido. A janela em curso só conta depois de cumprida.
import type { Frequencia, Goal, GoalEntry, GoalPeriod } from '../types';
import { addDays } from './dates';
import { janela, periodoAtivo, registosEfetivos } from './goals';
import type { Janela } from './goals';

/** Totais por dia (registos efetivos) de um objetivo. */
export function totaisPorDia(goalId: string, entries: GoalEntry[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of registosEfetivos(entries)) {
    if (e.goal_id !== goalId) continue;
    m.set(e.data, (m.get(e.data) ?? 0) + e.valor);
  }
  return m;
}

function somaJanela(totais: Map<string, number>, j: Janela, hoje: string): number {
  let s = 0;
  for (let d = j.inicio; d <= j.fim && d <= hoje; d = addDays(d, 1)) s += totais.get(d) ?? 0;
  return s;
}

export interface EstadoJanela {
  janela: Janela;
  frequencia: Frequencia;
  realizado: number;
  alvo: number;
  cumprida: boolean;
}

/** Estado da janela que contém `data`. Nulo se não houver período ativo nessa data. */
export function estadoJanela(
  goal: Goal,
  periods: GoalPeriod[],
  totais: Map<string, number>,
  data: string,
  hoje: string,
): EstadoJanela | null {
  const periodo = periodoAtivo(periods, goal.id, data);
  if (!periodo) return null;
  const j = janela(periodo.frequencia, data, goal);
  const realizado = somaJanela(totais, j, hoje);
  return { janela: j, frequencia: periodo.frequencia, realizado, alvo: periodo.alvo, cumprida: periodo.alvo > 0 && realizado >= periodo.alvo };
}

/** Janelas avaliadas do início do hábito até hoje (a última é a janela em curso). */
function janelasAteHoje(goal: Goal, periods: GoalPeriod[], totais: Map<string, number>, hoje: string, limite = 800): EstadoJanela[] {
  const lista: EstadoJanela[] = [];
  let d = goal.data_inicio;
  while (d <= hoje && lista.length < limite) {
    const est = estadoJanela(goal, periods, totais, d, hoje);
    if (!est) {
      d = addDays(d, 1);
      continue;
    }
    lista.push(est);
    d = addDays(est.janela.fim, 1);
  }
  return lista;
}

/** Sequência atual: janelas seguidas cumpridas até hoje. Se a janela em curso ainda não está cumprida, conta a partir da anterior. */
export function sequenciaAtual(goal: Goal, periods: GoalPeriod[], entries: GoalEntry[], hoje: string): number {
  const totais = totaisPorDia(goal.id, entries);
  const js = janelasAteHoje(goal, periods, totais, hoje);
  let i = js.length - 1;
  if (i >= 0 && !js[i].cumprida) i--;
  let n = 0;
  while (i >= 0 && js[i].cumprida) {
    n++;
    i--;
  }
  return n;
}

/** Maior número de janelas seguidas cumpridas desde o início do hábito. */
export function melhorSequencia(goal: Goal, periods: GoalPeriod[], entries: GoalEntry[], hoje: string): number {
  const totais = totaisPorDia(goal.id, entries);
  let melhor = 0;
  let atual = 0;
  for (const j of janelasAteHoje(goal, periods, totais, hoje)) {
    atual = j.cumprida ? atual + 1 : 0;
    melhor = Math.max(melhor, atual);
  }
  return melhor;
}

/**
 * Taxa de cumprimento nas últimas `n` janelas fechadas (mais a janela em curso, se já estiver cumprida).
 * Não conta janelas anteriores ao início do hábito.
 */
export function taxaCumprimento(
  goal: Goal,
  periods: GoalPeriod[],
  entries: GoalEntry[],
  hoje: string,
  n: number,
): { cumpridas: number; total: number; percentagem: number | null } {
  const totais = totaisPorDia(goal.id, entries);
  const js = janelasAteHoje(goal, periods, totais, hoje);
  const emCurso = js[js.length - 1];
  const fechadas = emCurso && !emCurso.cumprida ? js.slice(0, -1) : js;
  const ultimas = fechadas.slice(-n);
  const cumpridas = ultimas.filter((j) => j.cumprida).length;
  return { cumpridas, total: ultimas.length, percentagem: ultimas.length ? Math.round((cumpridas / ultimas.length) * 100) : null };
}

/** Nome da unidade de sequência para a frequência. */
export function unidadeSequencia(freq: Frequencia | undefined, n: number): string {
  switch (freq) {
    case 'semanal':
      return n === 1 ? 'semana' : 'semanas';
    case 'mensal':
      return n === 1 ? 'mês' : 'meses';
    case 'anual':
      return n === 1 ? 'ano' : 'anos';
    case 'unica':
      return n === 1 ? 'vez' : 'vezes';
    default:
      return n === 1 ? 'dia' : 'dias';
  }
}

/** Texto da sequência com concordância: "1 dia seguido", "2 semanas seguidas". */
export function textoSequencia(freq: Frequencia | undefined, n: number): string {
  const feminino = freq === 'semanal';
  const seguido = n === 1 ? (feminino ? 'seguida' : 'seguido') : feminino ? 'seguidas' : 'seguidos';
  return `${unidadeSequencia(freq, n)} ${seguido}`;
}

/** Registos efetivos de um dia com valor positivo (os que um "desfazer" deve corrigir). */
export function registosPositivosDoDia(goalId: string, entries: GoalEntry[], dia: string): GoalEntry[] {
  return registosEfetivos(entries).filter((e) => e.goal_id === goalId && e.data === dia && e.valor > 0);
}
