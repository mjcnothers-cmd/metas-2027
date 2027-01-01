import { maior, menor, segunda, somarDias } from './datas';
import { cumprido, feitosNaSemana, previstoEm, regraEm } from './regras';
import type { Habito, Registos, RegistosHabito } from './tipos';

export interface Sequencia {
  atual: number;
  melhor: number;
  unidade: 'dia' | 'semana';
}

/** Dia em que começou o tipo de frequência atual. Mudar de tipo recomeça a sequência. */
function inicioDaFrequencia(h: Habito): string {
  let i = h.regras.length - 1;
  while (i > 0 && h.regras[i - 1].frequencia.tipo === h.regras[i].frequencia.tipo) i--;
  return maior(h.regras[i].desde, h.inicio);
}

export function sequencia(h: Habito, r: RegistosHabito, hoje: string): Sequencia {
  const inicio = inicioDaFrequencia(h);
  let atual = 0;
  let melhor = 0;
  const conta = (ok: boolean) => {
    atual = ok ? atual + 1 : 0;
    melhor = Math.max(melhor, atual);
  };

  if (h.regras.at(-1)?.frequencia.tipo === 'semanal') {
    for (let s = segunda(inicio); s <= hoje; s = somarDias(s, 7)) {
      const regra = regraEm(h, menor(somarDias(s, 6), hoje));
      const ok = regra?.frequencia.tipo === 'semanal' && feitosNaSemana(h, r, s) >= regra.frequencia.vezes;
      // A semana em curso e a de início, se incompletas, não contam como falha.
      if (ok || (s !== segunda(hoje) && s >= inicio)) conta(ok);
    }
    return { atual, melhor, unidade: 'semana' };
  }

  for (let d = inicio; d <= hoje; d = somarDias(d, 1)) {
    if (!previstoEm(h, d)) continue;
    const ok = cumprido(h, r, d);
    if (d === hoje) {
      const limite = regraEm(h, d)?.registo === 'limite';
      // Hoje ainda está em aberto: um limite só pode falhar, o resto só pode somar.
      if (limite === ok) continue;
    }
    conta(ok);
  }
  return { atual, melhor, unidade: 'dia' };
}

/** Cumprido e previsto entre dois dias (inclusive). Nos semanais, o previsto é proporcional aos dias. */
export function taxa(h: Habito, r: RegistosHabito, de: string, ate: string): { cumprido: number; previsto: number } {
  let feito = 0;
  let previsto = 0;
  for (let d = maior(de, h.inicio); d <= ate; d = somarDias(d, 1)) {
    if (!previstoEm(h, d)) continue;
    const f = regraEm(h, d)!.frequencia;
    if (f.tipo !== 'semanal') {
      previsto += 1;
      if (cumprido(h, r, d)) feito += 1;
      continue;
    }
    const fim = menor(somarDias(segunda(d), 6), ate);
    let dias = 0;
    for (let x = maior(segunda(d), h.inicio); x <= fim; x = somarDias(x, 1)) dias++;
    const porDia = f.vezes / 7;
    previsto += porDia;
    feito += porDia * Math.min(1, feitosNaSemana(h, r, d, fim) / (porDia * dias));
  }
  return { cumprido: feito, previsto };
}

/** Percentagem global de vários hábitos. Nula se nada estava previsto. */
export function percentagem(hs: Habito[], regs: Registos, de: string, ate: string): number | null {
  let feito = 0;
  let previsto = 0;
  for (const h of hs) {
    const t = taxa(h, regs[h.id] ?? {}, de, ate);
    feito += t.cumprido;
    previsto += t.previsto;
  }
  return previsto > 0 ? Math.round((feito / previsto) * 100) : null;
}

export interface Comparacao {
  atual: number | null;
  anterior: number | null;
  diferenca: number | null;
}

/** Semana ou mês em curso, até ontem, face aos mesmos dias do período anterior. */
export function comparar(hs: Habito[], regs: Registos, periodo: 'semana' | 'mes', hoje: string): Comparacao {
  const ontem = somarDias(hoje, -1);
  const de = periodo === 'semana' ? segunda(hoje) : `${hoje.slice(0, 7)}-01`;
  if (ontem < de) return { atual: null, anterior: null, diferenca: null };

  let deAnt = somarDias(de, -7);
  let ateAnt = somarDias(ontem, -7);
  if (periodo === 'mes') {
    const fimAnt = somarDias(de, -1);
    deAnt = `${fimAnt.slice(0, 7)}-01`;
    ateAnt = menor(`${fimAnt.slice(0, 7)}-${ontem.slice(8)}`, fimAnt);
  }
  const atual = percentagem(hs, regs, de, ontem);
  const anterior = percentagem(hs, regs, deAnt, ateAnt);
  return { atual, anterior, diferenca: atual !== null && anterior !== null ? atual - anterior : null };
}
