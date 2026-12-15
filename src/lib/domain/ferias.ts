// Férias: dias úteis (sem fins de semana nem feriados nacionais) e saldo anual.
import type { FeriasAno, FeriasPeriodo } from '../types';
import { addDays, parseISO } from './dates';
import { feriados } from './calendario-anual';

/** Direito por defeito: 22 dias úteis (LTFP, art. 126.º; Código do Trabalho, art. 238.º). */
export const DIREITO_PADRAO = 22;

const cacheFeriados = new Map<number, Map<string, string>>();
const eFeriado = (iso: string) => {
  const ano = Number(iso.slice(0, 4));
  if (!cacheFeriados.has(ano)) cacheFeriados.set(ano, feriados(ano));
  return cacheFeriados.get(ano)!.has(iso);
};

export const eDiaUtil = (iso: string) => {
  const dow = parseISO(iso).getUTCDay();
  return dow !== 0 && dow !== 6 && !eFeriado(iso);
};

/** Dias úteis entre duas datas (inclusive), opcionalmente limitados a um ano. */
export function diasUteis(inicio: string, fim: string, ano?: number): number {
  let n = 0;
  const a = ano && inicio < `${ano}-01-01` ? `${ano}-01-01` : inicio;
  const b = ano && fim > `${ano}-12-31` ? `${ano}-12-31` : fim;
  for (let d = a; d <= b; d = addDays(d, 1)) if (eDiaUtil(d)) n++;
  return n;
}

/** Todos os dias (incluindo fins de semana) abrangidos por férias num ano. */
export function diasDeFerias(periodos: FeriasPeriodo[], ano: number): Map<string, FeriasPeriodo> {
  const m = new Map<string, FeriasPeriodo>();
  for (const p of periodos) {
    if (p.fim < `${ano}-01-01` || p.inicio > `${ano}-12-31`) continue;
    for (let d = p.inicio < `${ano}-01-01` ? `${ano}-01-01` : p.inicio; d <= p.fim && d <= `${ano}-12-31`; d = addDays(d, 1)) m.set(d, p);
  }
  return m;
}

export interface ResumoFerias {
  direito: number;
  transitados: number;
  total: number;
  gozados: number;
  marcados: number;
  disponiveis: number;
  definido: boolean;
  periodos: { periodo: FeriasPeriodo; dias: number }[];
}

/** Saldo de férias de um ano: gozados (até hoje), marcados (futuros) e disponíveis. */
export function resumoFerias(ano: number, periodos: FeriasPeriodo[], anos: FeriasAno[], hoje: string): ResumoFerias {
  const cfg = anos.find((x) => x.ano === ano);
  const direito = cfg?.direito ?? DIREITO_PADRAO;
  const transitados = cfg?.transitados ?? 0;
  let gozados = 0;
  let marcados = 0;
  const lista = periodos
    .filter((p) => p.fim >= `${ano}-01-01` && p.inicio <= `${ano}-12-31`)
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((p) => {
      const dias = diasUteis(p.inicio, p.fim, ano);
      const ateHoje = p.inicio <= hoje ? diasUteis(p.inicio, p.fim < hoje ? p.fim : hoje, ano) : 0;
      gozados += ateHoje;
      marcados += dias - ateHoje;
      return { periodo: p, dias };
    });
  const total = direito + transitados;
  return { direito, transitados, total, gozados, marcados, disponiveis: total - gozados - marcados, definido: !!cfg, periodos: lista };
}
