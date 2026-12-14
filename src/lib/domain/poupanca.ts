// Património com ETF, evolução mensal e acompanhamento dos planos de poupança.
import type { Account, AccountSnapshot, Etf, EtfCotacao, EtfOperacao, Movimento, PlanoPoupanca } from '../types';
import { endOfMonth } from './dates';
import { aplicadoEmEtf, carteira } from './etf';
import { patrimonio } from './finance';
import { registosEfetivos } from './goals';

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface FontesPatrimonio {
  accounts: Account[];
  snapshots: AccountSnapshot[];
  etfs: Etf[];
  etfOperacoes: EtfOperacao[];
  etfCotacoes: EtfCotacao[];
}

/** Património líquido total = contas (ativos − passivos) + valor da carteira de ETF. */
export function patrimonioTotal(f: FontesPatrimonio, ate: string) {
  const contas = patrimonio(f.accounts, f.snapshots, ate);
  const etf = carteira(f.etfs, f.etfOperacoes, f.etfCotacoes, ate);
  return {
    contas,
    etf,
    ativos: r2(contas.ativos + etf.valor),
    passivos: r2(contas.passivos),
    liquido: r2(contas.liquido + etf.valor),
  };
}

/** Meses YYYY-MM de `inicio` a `fim` (inclusive). */
export function mesesEntre(inicio: string, fim: string): string[] {
  const out: string[] = [];
  let [y, m] = inicio.slice(0, 7).split('-').map(Number);
  const [yf, mf] = fim.slice(0, 7).split('-').map(Number);
  while (y < yf || (y === yf && m <= mf)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

/** Património líquido no fim de cada mês (o mês corrente é avaliado até hoje). */
export function evolucaoPatrimonio(f: FontesPatrimonio, meses: string[], hoje: string) {
  return meses.map((mes) => {
    const fim = endOfMonth(`${mes}-01`);
    const ate = fim > hoje ? hoje : fim;
    return { mes, valor: patrimonioTotal(f, ate).liquido };
  });
}

/** Primeira data com algum dado financeiro (saldo, movimento ou operação de ETF), ou null. */
export function inicioDosDados(snapshots: AccountSnapshot[], movimentos: Movimento[], ops: EtfOperacao[]): string | null {
  const datas = [
    ...registosEfetivos(snapshots).map((s) => s.data_referencia),
    ...registosEfetivos(movimentos).map((m) => m.data),
    ...registosEfetivos(ops).map((o) => o.data),
  ].sort();
  return datas[0] ?? null;
}

/** Entradas líquidas numa conta: receitas e transferências recebidas, menos despesas e transferências enviadas. */
export function fluxoConta(movimentos: Movimento[], contaId: string, inicio: string, fim: string): number {
  return r2(
    registosEfetivos(movimentos)
      .filter((m) => m.data >= inicio && m.data <= fim)
      .reduce((s, m) => {
        if (m.tipo === 'transferencia') {
          if (m.conta_destino_id === contaId) return s + m.valor;
          if (m.conta_id === contaId) return s - m.valor;
          return s;
        }
        if (m.conta_id !== contaId) return s;
        return s + (m.tipo === 'receita' ? m.valor : -m.valor);
      }, 0),
  );
}

export interface EstadoPlano {
  plano: PlanoPoupanca;
  porMes: { mes: string; real: number; previsto: number }[];
  acumulado: number;
  /** Previsto até ao mês corrente (inclusive). */
  previstoAteHoje: number;
  alvo: number;
  pctAlvo: number;
  desvio: number;
}

/** Contribuições reais de um plano por mês do seu ano, comparadas com o valor mensal previsto. */
export function estadoPlano(
  plano: PlanoPoupanca,
  movimentos: Movimento[],
  ops: EtfOperacao[],
  hoje: string,
): EstadoPlano {
  const meses = mesesEntre(`${plano.ano}-01-01`, `${plano.ano}-12-31`);
  const mesAtual = hoje.slice(0, 7);
  const porMes = meses.map((mes) => {
    const ini = `${mes}-01`;
    const fim = endOfMonth(ini);
    const real = plano.origem === 'etf' ? aplicadoEmEtf(ops, ini, fim) : fluxoConta(movimentos, plano.conta_id ?? '', ini, fim);
    return { mes, real: mes > mesAtual ? 0 : real, previsto: plano.mensal };
  });
  const acumulado = r2(porMes.reduce((s, m) => s + m.real, 0));
  // o previsto conta a partir do mês de criação do plano, se for no próprio ano
  const criado = plano.created_at ? plano.created_at.slice(0, 7) : '';
  const primeiro = criado > meses[0] ? criado : meses[0];
  const decorridos = meses.filter((m) => m >= primeiro && m <= mesAtual).length;
  const previstoAteHoje = r2(plano.mensal * decorridos);
  const alvo = plano.alvo_anual ?? r2(plano.mensal * 12);
  return {
    plano,
    porMes,
    acumulado,
    previstoAteHoje,
    alvo,
    pctAlvo: alvo > 0 ? Math.min(100, Math.round((acumulado / alvo) * 1000) / 10) : 0,
    desvio: r2(acumulado - previstoAteHoje),
  };
}
