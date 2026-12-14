// Finanças: património líquido, totais de movimentos e simulador de poupança.
import type { Account, AccountSnapshot, Movimento } from '../types';
import { registosEfetivos } from './goals';

export interface LinhaPatrimonio {
  conta: Account;
  valor: number;
  data: string | null;   // data do último saldo válido
}

/** Património líquido = ativos − passivos, com o último saldo válido até à data de referência. */
export function patrimonio(accounts: Account[], snapshots: AccountSnapshot[], ate: string) {
  const efetivos = registosEfetivos(snapshots).filter((s) => s.data_referencia <= ate);
  const linhas: LinhaPatrimonio[] = accounts
    .filter((c) => !c.arquivada_em)
    .map((conta) => {
      const ult = efetivos
        .filter((s) => s.account_id === conta.id)
        .sort((a, b) => b.data_referencia.localeCompare(a.data_referencia) || b.created_at.localeCompare(a.created_at))[0];
      return { conta, valor: ult?.valor ?? 0, data: ult?.data_referencia ?? null };
    });
  const ativos = linhas.filter((l) => l.conta.natureza === 'ativo').reduce((s, l) => s + l.valor, 0);
  const passivos = linhas.filter((l) => l.conta.natureza === 'passivo').reduce((s, l) => s + l.valor, 0);
  return { ativos, passivos, liquido: ativos - passivos, linhas };
}

/** Receitas e despesas de um intervalo. Transferências entre contas próprias ficam de fora. */
export function totais(movimentos: Movimento[], inicio: string, fim: string) {
  const efetivos = registosEfetivos(movimentos).filter((m) => m.data >= inicio && m.data <= fim);
  const receitas = efetivos.filter((m) => m.tipo === 'receita').reduce((s, m) => s + m.valor, 0);
  const despesas = efetivos.filter((m) => m.tipo === 'despesa').reduce((s, m) => s + m.valor, 0);
  const transferido = efetivos.filter((m) => m.tipo === 'transferencia').reduce((s, m) => s + m.valor, 0);
  return { receitas, despesas, saldoPoupanca: receitas - despesas, transferido };
}

/** Simulador: capital final com contribuições mensais e juro composto mensal. */
export function simularPoupanca(opts: { inicial: number; mensal: number; taxaAnual: number; meses: number }) {
  const r = opts.taxaAnual / 100 / 12;
  let saldo = opts.inicial;
  const serie: { mes: number; saldo: number; contribuido: number }[] = [];
  let contribuido = opts.inicial;
  for (let m = 1; m <= opts.meses; m++) {
    saldo = saldo * (1 + r) + opts.mensal;
    contribuido += opts.mensal;
    serie.push({ mes: m, saldo: Math.round(saldo * 100) / 100, contribuido: Math.round(contribuido * 100) / 100 });
  }
  return { final: Math.round(saldo * 100) / 100, contribuido: Math.round(contribuido * 100) / 100, serie };
}
