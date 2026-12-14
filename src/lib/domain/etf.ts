// Carteira de ETF: unidades, custo médio, valor atual, mais/menos-valias e contribuições.
import type { Etf, EtfCotacao, EtfOperacao } from '../types';
import { registosEfetivos } from './goals';

const r2 = (n: number) => Math.round(n * 100) / 100;
const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

export interface PosicaoEtf {
  etf: Etf;
  unidades: number;
  /** Custo de aquisição das unidades em carteira (inclui comissões de compra). */
  investido: number;
  custoMedio: number;
  /** Cotação usada para valorizar: última até à data; sem cotação usa o custo médio. */
  preco: number;
  dataPreco: string | null;
  semCotacao: boolean;
  valor: number;
  ganho: number;
  ganhoPct: number | null;
  /** Mais/menos-valias já realizadas em vendas (líquidas de comissões). */
  realizado: number;
  /** Vendas com mais unidades do que as existentes (corrigidas para o máximo disponível). */
  avisoVendaExcessiva: boolean;
}

/** Operações válidas (sem as substituídas nem as anuladas), por ordem cronológica. */
export function operacoesEfetivas(ops: EtfOperacao[]): EtfOperacao[] {
  return registosEfetivos(ops)
    .filter((o) => o.unidades > 0)
    .sort((a, b) => a.data.localeCompare(b.data) || a.created_at.localeCompare(b.created_at));
}

export function ultimaCotacao(cotacoes: EtfCotacao[], etfId: string, ate: string): EtfCotacao | null {
  return (
    registosEfetivos(cotacoes)
      .filter((c) => c.etf_id === etfId && c.data <= ate)
      .sort((a, b) => b.data.localeCompare(a.data) || b.created_at.localeCompare(a.created_at))[0] ?? null
  );
}

/** Posição de um ETF numa data, pelo método do custo médio ponderado. */
export function posicaoEtf(etf: Etf, ops: EtfOperacao[], cotacoes: EtfCotacao[], ate: string): PosicaoEtf {
  let unidades = 0;
  let investido = 0;
  let realizado = 0;
  let aviso = false;
  for (const o of operacoesEfetivas(ops).filter((x) => x.etf_id === etf.id && x.data <= ate)) {
    if (o.tipo === 'compra') {
      unidades += o.unidades;
      investido += o.unidades * o.preco + o.comissao;
    } else {
      let u = o.unidades;
      if (u > unidades + 1e-9) {
        aviso = true;
        u = unidades;
      }
      const cm = unidades > 0 ? investido / unidades : 0;
      realizado += u * o.preco - o.comissao - u * cm;
      investido -= u * cm;
      unidades -= u;
    }
    unidades = r6(unidades);
    if (unidades === 0) investido = 0;
  }
  const custoMedio = unidades > 0 ? investido / unidades : 0;
  const cot = ultimaCotacao(cotacoes, etf.id, ate);
  const preco = cot?.preco ?? custoMedio;
  const valor = unidades * preco;
  const ganho = valor - investido;
  return {
    etf,
    unidades,
    investido: r2(investido),
    custoMedio: Math.round(custoMedio * 10000) / 10000,
    preco,
    dataPreco: cot?.data ?? null,
    semCotacao: !cot && unidades > 0,
    valor: r2(valor),
    ganho: r2(ganho),
    ganhoPct: investido > 0 ? Math.round((ganho / investido) * 10000) / 100 : null,
    realizado: r2(realizado),
    avisoVendaExcessiva: aviso,
  };
}

/** Totais da carteira (ETF arquivados só contam se ainda tiverem unidades). */
export function carteira(etfs: Etf[], ops: EtfOperacao[], cotacoes: EtfCotacao[], ate: string) {
  const posicoes = etfs
    .map((e) => posicaoEtf(e, ops, cotacoes, ate))
    .filter((p) => !p.etf.arquivado_em || p.unidades > 0);
  const investido = r2(posicoes.reduce((s, p) => s + p.investido, 0));
  const valor = r2(posicoes.reduce((s, p) => s + p.valor, 0));
  const ganho = r2(valor - investido);
  return {
    posicoes,
    investido,
    valor,
    ganho,
    ganhoPct: investido > 0 ? Math.round((ganho / investido) * 10000) / 100 : null,
    realizado: r2(posicoes.reduce((s, p) => s + p.realizado, 0)),
  };
}

/** Dinheiro líquido aplicado em ETF num intervalo: compras (com comissão) menos vendas (líquidas de comissão). */
export function aplicadoEmEtf(ops: EtfOperacao[], inicio: string, fim: string): number {
  return r2(
    operacoesEfetivas(ops)
      .filter((o) => o.data >= inicio && o.data <= fim)
      .reduce((s, o) => s + (o.tipo === 'compra' ? o.unidades * o.preco + o.comissao : -(o.unidades * o.preco - o.comissao)), 0),
  );
}

const ISIN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

/** Valida o ISIN (formato e dígito de controlo, norma ISO 6166). Vazio é aceite. */
export function isinValido(isin: string): boolean {
  const s = isin.trim().toUpperCase();
  if (s === '') return true;
  if (!ISIN.test(s)) return false;
  const digitos = s
    .slice(0, 11)
    .split('')
    .map((c) => (/[0-9]/.test(c) ? c : String(c.charCodeAt(0) - 55)))
    .join('');
  let soma = 0;
  let dobrar = true;
  for (let i = digitos.length - 1; i >= 0; i--) {
    let d = Number(digitos[i]);
    if (dobrar) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    soma += d;
    dobrar = !dobrar;
  }
  return (10 - (soma % 10)) % 10 === Number(s[11]);
}
