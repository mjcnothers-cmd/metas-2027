// Planeador: ocorrências de tarefas (incluindo recorrentes) e estado de conclusão.
import type { Tarefa, TarefaFeita } from '../types';
import { addDays, diffDays, endOfMonth, parseISO } from './dates';

/** A tarefa ocorre nesta data? Recorrentes repetem-se a partir da data inicial. */
export function ocorreEm(t: Tarefa, data: string): boolean {
  if (data < t.data) return false;
  switch (t.recorrencia) {
    case 'nenhuma':
      return data === t.data;
    case 'diaria':
      return true;
    case 'semanal':
      return diffDays(t.data, data) % 7 === 0;
    case 'mensal': {
      const dia = parseISO(t.data).getUTCDate();
      const ultimo = parseISO(endOfMonth(data)).getUTCDate();
      return parseISO(data).getUTCDate() === Math.min(dia, ultimo);
    }
  }
}

export interface Ocorrencia {
  tarefa: Tarefa;
  data: string;
  feita: boolean;
}

const ORDEM_PRIORIDADE = { alta: 0, media: 1, baixa: 2 } as const;

export function ordenar(a: Ocorrencia, b: Ocorrencia) {
  return (
    a.data.localeCompare(b.data) ||
    Number(a.feita) - Number(b.feita) ||
    (a.tarefa.hora ?? '99').localeCompare(b.tarefa.hora ?? '99') ||
    ORDEM_PRIORIDADE[a.tarefa.prioridade] - ORDEM_PRIORIDADE[b.tarefa.prioridade]
  );
}

/** Ocorrências das tarefas ativas entre duas datas (inclusive). */
export function ocorrencias(tarefas: Tarefa[], feitas: TarefaFeita[], inicio: string, fim: string): Ocorrencia[] {
  const chave = new Set(feitas.map((f) => `${f.tarefa_id}|${f.data}`));
  const out: Ocorrencia[] = [];
  for (const t of tarefas) {
    if (t.arquivada_em) continue;
    for (let d = inicio > t.data ? inicio : t.data; d <= fim; d = addDays(d, 1)) {
      if (t.recorrencia === 'nenhuma' && d > t.data) break;
      if (ocorreEm(t, d)) out.push({ tarefa: t, data: d, feita: chave.has(`${t.id}|${d}`) });
    }
  }
  return out.sort(ordenar);
}

/** Tarefas únicas com data passada e por concluir. */
export function atrasadas(tarefas: Tarefa[], feitas: TarefaFeita[], hoje: string): Ocorrencia[] {
  const chave = new Set(feitas.map((f) => `${f.tarefa_id}|${f.data}`));
  return tarefas
    .filter((t) => !t.arquivada_em && t.recorrencia === 'nenhuma' && t.data < hoje && !chave.has(`${t.id}|${t.data}`))
    .map((t) => ({ tarefa: t, data: t.data, feita: false }))
    .sort(ordenar);
}
