import { diaSemana, segunda, somarDias } from './datas';
import type { Habito, RegistosHabito, Regra } from './tipos';

/** Regra em vigor num dia. Nula antes do início do hábito. */
export function regraEm(h: Habito, dia: string): Regra | null {
  if (dia < h.inicio) return null;
  return h.regras.findLast((r) => r.desde <= dia) ?? null;
}

const emPausa = (h: Habito, dia: string): boolean =>
  (h.arquivadoEm !== null && dia >= h.arquivadoEm) || h.pausas.some((p) => dia >= p.de && dia < p.ate);

/** Há dias em arquivo entre `de` e `ate` (inclusive)? */
export const temPausa = (h: Habito, de: string, ate: string): boolean =>
  (h.arquivadoEm !== null && ate >= h.arquivadoEm) || h.pausas.some((p) => ate >= p.de && de < p.ate);

export function reporHabito(h: Habito, hoje: string): Habito {
  const pausa = h.arquivadoEm && h.arquivadoEm < hoje ? [{ de: h.arquivadoEm, ate: hoje }] : [];
  return { ...h, arquivadoEm: null, pausas: [...h.pausas, ...pausa] };
}

export function previstoEm(h: Habito, dia: string): boolean {
  const r = regraEm(h, dia);
  if (!r || emPausa(h, dia)) return false;
  return r.frequencia.tipo !== 'dias' || r.frequencia.dias.includes(diaSemana(dia));
}

export function cumprido(h: Habito, r: RegistosHabito, dia: string): boolean {
  const regra = regraEm(h, dia);
  if (!regra) return false;
  const valor = r[dia] ?? 0;
  if (regra.registo === 'limite') return valor <= regra.meta;
  return valor >= (regra.registo === 'feito' ? 1 : regra.meta);
}

/** Dias cumpridos na semana que contém `dia`. */
export function feitosNaSemana(h: Habito, r: RegistosHabito, dia: string): number {
  let n = 0;
  for (let d = segunda(dia), i = 0; i < 7; d = somarDias(d, 1), i++) if (cumprido(h, r, d)) n++;
  return n;
}

const mesmaRegra = (a: Omit<Regra, 'desde'>, b: Omit<Regra, 'desde'>): boolean =>
  a.registo === b.registo && a.meta === b.meta && a.unidade === b.unidade && JSON.stringify(a.frequencia) === JSON.stringify(b.frequencia);

/** Aplica uma regra de hoje em diante, sem mexer no passado. */
export function alterarRegra(h: Habito, nova: Omit<Regra, 'desde'>, hoje: string): Habito {
  const anteriores = h.regras.filter((r) => r.desde < hoje);
  const ultima = anteriores.at(-1);
  if (ultima && mesmaRegra(ultima, nova)) return { ...h, regras: anteriores };
  return { ...h, regras: [...anteriores, { ...nova, desde: ultima ? hoje : h.inicio }] };
}

export function mudarInicio(h: Habito, inicio: string): Habito {
  const emVigor = h.regras.findLast((r) => r.desde <= inicio) ?? h.regras[0];
  const seguintes = h.regras.slice(h.regras.indexOf(emVigor) + 1);
  return { ...h, inicio, regras: [{ ...emVigor, desde: inicio }, ...seguintes] };
}
