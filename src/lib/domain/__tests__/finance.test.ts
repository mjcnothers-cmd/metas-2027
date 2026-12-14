import { describe, expect, it } from 'vitest';
import type { Account, AccountSnapshot, Movimento } from '../../types';
import { patrimonio, simularPoupanca, totais } from '../finance';

const contas: Account[] = [
  { id: 'c1', nome: 'Conta à ordem', tipo: 'conta', natureza: 'ativo', arquivada_em: null, created_at: '' },
  { id: 'c2', nome: 'Depósito', tipo: 'deposito_prazo', natureza: 'ativo', arquivada_em: null, created_at: '' },
  { id: 'c3', nome: 'Crédito', tipo: 'divida', natureza: 'passivo', arquivada_em: null, created_at: '' },
];

const snap = (id: string, conta: string, data: string, valor: number, substitui: string | null = null): AccountSnapshot =>
  ({ id, account_id: conta, data_referencia: data, valor, substitui_id: substitui, created_at: data });

describe('património líquido', () => {
  it('ativos menos passivos, com o último saldo até à data', () => {
    const s = [
      snap('s1', 'c1', '2027-01-01', 1000),
      snap('s2', 'c1', '2027-02-01', 1500),
      snap('s3', 'c2', '2027-01-01', 5000),
      snap('s4', 'c3', '2027-01-01', 2000),
    ];
    const r = patrimonio(contas, s, '2027-01-31');
    expect(r.ativos).toBe(6000);
    expect(r.passivos).toBe(2000);
    expect(r.liquido).toBe(4000);
    const r2 = patrimonio(contas, s, '2027-02-15');
    expect(r2.ativos).toBe(6500);
  });
  it('conta sem saldo conta como zero e contas arquivadas ficam de fora', () => {
    const arquivada = [...contas, { id: 'c4', nome: 'Antiga', tipo: 'conta' as const, natureza: 'ativo' as const, arquivada_em: '2027-01-10', created_at: '' }];
    const r = patrimonio(arquivada, [snap('s1', 'c4', '2027-01-01', 999)], '2027-02-01');
    expect(r.linhas.find((l) => l.conta.id === 'c4')).toBeUndefined();
    expect(r.liquido).toBe(0);
  });
});

describe('movimentos', () => {
  const mov = (id: string, tipo: Movimento['tipo'], valor: number, data = '2027-02-10'): Movimento =>
    ({ id, data, tipo, categoria: 'x', descricao: '', valor, conta_id: 'c1', conta_destino_id: tipo === 'transferencia' ? 'c2' : null, substitui_id: null, created_at: '' });

  it('transferências entre contas próprias não contam como receita nem despesa', () => {
    const r = totais([mov('m1', 'receita', 1000), mov('m2', 'despesa', 300), mov('m3', 'transferencia', 550)], '2027-02-01', '2027-02-28');
    expect(r.receitas).toBe(1000);
    expect(r.despesas).toBe(300);
    expect(r.saldoPoupanca).toBe(700);
    expect(r.transferido).toBe(550);
  });
  it('filtra pelo intervalo de datas', () => {
    const r = totais([mov('m1', 'despesa', 100, '2027-03-01')], '2027-02-01', '2027-02-28');
    expect(r.despesas).toBe(0);
  });
});

describe('simulador de poupança', () => {
  it('juro composto mensal com contribuições', () => {
    const r = simularPoupanca({ inicial: 0, mensal: 100, taxaAnual: 0, meses: 12 });
    expect(r.final).toBe(1200);
    expect(r.contribuido).toBe(1200);
  });
  it('com taxa, o saldo final é superior ao contribuído', () => {
    const r = simularPoupanca({ inicial: 1000, mensal: 300, taxaAnual: 3, meses: 12 });
    expect(r.final).toBeGreaterThan(r.contribuido);
    expect(r.serie).toHaveLength(12);
  });
});
