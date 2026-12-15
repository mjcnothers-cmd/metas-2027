// Calendário anual: feriados nacionais e eventos de cada dia (tarefas, prazos, itens com datas).
import type { Goal, Item, Tarefa, TarefaFeita } from '../types';
import { addDays, toISO } from './dates';
import { ocorrencias } from './tarefas';

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function pascoa(ano: number): string {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return toISO(new Date(Date.UTC(ano, mes - 1, dia)));
}

/** Feriados nacionais obrigatórios (Código do Trabalho, art. 234.º). Não inclui Carnaval nem feriado municipal. */
export function feriados(ano: number): Map<string, string> {
  const p = pascoa(ano);
  const fixos: [string, string][] = [
    ['01-01', 'Ano Novo'],
    ['04-25', 'Dia da Liberdade'],
    ['05-01', 'Dia do Trabalhador'],
    ['06-10', 'Dia de Portugal'],
    ['08-15', 'Assunção de Nossa Senhora'],
    ['10-05', 'Implantação da República'],
    ['11-01', 'Todos os Santos'],
    ['12-01', 'Restauração da Independência'],
    ['12-08', 'Imaculada Conceição'],
    ['12-25', 'Natal'],
  ];
  const m = new Map<string, string>(fixos.map(([d, n]) => [`${ano}-${d}`, n]));
  m.set(addDays(p, -2), 'Sexta-feira Santa');
  m.set(p, 'Páscoa');
  m.set(addDays(p, 60), 'Corpo de Deus');
  return new Map([...m.entries()].sort((x, y) => x[0].localeCompare(y[0])));
}

export type TipoEvento = 'feriado' | 'tarefa' | 'prazo' | 'item';

export interface Evento {
  tipo: TipoEvento;
  titulo: string;
  modulo?: string | null;
  feita?: boolean;
  /** Tarefa diária: aparece no detalhe do dia mas não marca o calendário (marcaria todos os dias). */
  diaria?: boolean;
  tarefaId?: string;
  detalhe?: string;
}

/** Eventos por dia do ano. */
export function eventosDoAno(
  ano: number,
  d: { tarefas: Tarefa[]; tarefasFeitas: TarefaFeita[]; goals: Goal[]; itens: Item[] },
): Map<string, Evento[]> {
  const inicio = `${ano}-01-01`;
  const fim = `${ano}-12-31`;
  const mapa = new Map<string, Evento[]>();
  const juntar = (dia: string, e: Evento) => mapa.set(dia, [...(mapa.get(dia) ?? []), e]);

  for (const [dia, nome] of feriados(ano)) juntar(dia, { tipo: 'feriado', titulo: nome });

  for (const o of ocorrencias(d.tarefas, d.tarefasFeitas, inicio, fim)) {
    juntar(o.data, {
      tipo: 'tarefa', titulo: o.tarefa.titulo, modulo: o.tarefa.modulo, feita: o.feita,
      diaria: o.tarefa.recorrencia === 'diaria', tarefaId: o.tarefa.id, detalhe: o.tarefa.hora ?? undefined,
    });
  }

  for (const g of d.goals) {
    if (g.arquivado_em || !g.data_fim || g.data_fim < inicio || g.data_fim > fim) continue;
    juntar(g.data_fim, { tipo: 'prazo', titulo: g.titulo, modulo: g.modulo, detalhe: 'Prazo do objetivo' });
  }

  for (const i of d.itens) {
    if (i.arquivado_em) continue;
    const a = i.data_inicio ?? i.data_fim;
    const b = i.data_fim ?? i.data_inicio;
    if (!a || !b || b < inicio || a > fim) continue;
    // intervalo limitado ao ano; itens muito longos (mais de 62 dias) marcam só o início e o fim
    const longo = (Date.parse(b) - Date.parse(a)) / 86_400_000 > 62;
    if (longo) {
      if (a >= inicio) juntar(a, { tipo: 'item', titulo: i.titulo, modulo: i.modulo, detalhe: 'Início' });
      if (b <= fim) juntar(b, { tipo: 'item', titulo: i.titulo, modulo: i.modulo, detalhe: 'Fim' });
      continue;
    }
    for (let dia = a < inicio ? inicio : a; dia <= b && dia <= fim; dia = addDays(dia, 1)) {
      juntar(dia, { tipo: 'item', titulo: i.titulo, modulo: i.modulo, detalhe: a === b ? undefined : dia === a ? 'Início' : dia === b ? 'Fim' : undefined });
    }
  }
  return mapa;
}
