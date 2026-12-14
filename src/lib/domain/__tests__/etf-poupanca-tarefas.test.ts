import { describe, expect, it } from 'vitest';
import type { Account, AccountSnapshot, Etf, EtfCotacao, EtfOperacao, Movimento, PlanoPoupanca, Tarefa } from '../../types';
import { aplicadoEmEtf, carteira, isinValido, posicaoEtf } from '../etf';
import { estadoPlano, evolucaoPatrimonio, fluxoConta, mesesEntre, patrimonioTotal } from '../poupanca';
import { atrasadas, ocorreEm, ocorrencias } from '../tarefas';
import { csv } from '../exportar';

const etf = (id: string, arquivado: string | null = null): Etf =>
  ({ id, nome: `ETF ${id}`, ticker: id.toUpperCase(), isin: '', arquivado_em: arquivado, created_at: '' });
let n = 0;
const op = (etf_id: string, data: string, tipo: 'compra' | 'venda', unidades: number, preco: number, comissao = 0, substitui_id: string | null = null): EtfOperacao =>
  ({ id: `o${++n}`, etf_id, data, tipo, unidades, preco, comissao, substitui_id, created_at: `${data}T00:00:0${n % 10}` });
const cot = (etf_id: string, data: string, preco: number): EtfCotacao =>
  ({ id: `c${++n}`, etf_id, data, preco, substitui_id: null, created_at: data });

describe('ETF: posição pelo custo médio', () => {
  it('compras somam unidades e custo (com comissão); valoriza pela última cotação', () => {
    const ops = [op('a', '2027-01-05', 'compra', 10, 100, 2), op('a', '2027-02-05', 'compra', 5, 110, 1)];
    const p = posicaoEtf(etf('a'), ops, [cot('a', '2027-02-28', 120), cot('a', '2027-01-31', 105)], '2027-03-01');
    expect(p.unidades).toBe(15);
    expect(p.investido).toBe(1553);
    expect(p.custoMedio).toBeCloseTo(103.5333, 4);
    expect(p.preco).toBe(120);
    expect(p.valor).toBe(1800);
    expect(p.ganho).toBe(247);
    expect(p.ganhoPct).toBeCloseTo(15.9, 1);
    expect(p.semCotacao).toBe(false);
  });

  it('venda retira custo médio e regista mais-valia realizada', () => {
    const ops = [op('a', '2027-01-05', 'compra', 10, 100), op('a', '2027-03-01', 'venda', 4, 130, 1)];
    const p = posicaoEtf(etf('a'), ops, [], '2027-03-31');
    expect(p.unidades).toBe(6);
    expect(p.investido).toBe(600);
    expect(p.realizado).toBe(119); // 4×130 − 1 − 4×100
    expect(p.semCotacao).toBe(true);
    expect(p.valor).toBe(600); // sem cotação, valoriza ao custo
  });

  it('venda superior às unidades é limitada e assinalada', () => {
    const p = posicaoEtf(etf('a'), [op('a', '2027-01-05', 'compra', 2, 50), op('a', '2027-01-06', 'venda', 3, 60)], [], '2027-02-01');
    expect(p.unidades).toBe(0);
    expect(p.investido).toBe(0);
    expect(p.avisoVendaExcessiva).toBe(true);
  });

  it('correção com substitui_id substitui; unidades 0 anula', () => {
    const o1 = op('a', '2027-01-05', 'compra', 10, 100);
    const o2 = op('a', '2027-01-06', 'compra', 5, 100);
    const corr = op('a', '2027-01-05', 'compra', 8, 100, 0, o1.id);
    const anul = op('a', '2027-01-06', 'compra', 0, 0, 0, o2.id);
    const p = posicaoEtf(etf('a'), [o1, o2, corr, anul], [], '2027-02-01');
    expect(p.unidades).toBe(8);
  });

  it('respeita a data de referência', () => {
    const ops = [op('a', '2027-01-05', 'compra', 10, 100), op('a', '2027-05-05', 'compra', 10, 100)];
    expect(posicaoEtf(etf('a'), ops, [], '2027-03-01').unidades).toBe(10);
  });

  it('carteira soma posições e aplicado no mês líquido de vendas', () => {
    const ops = [op('a', '2027-01-05', 'compra', 10, 30, 1), op('b', '2027-01-10', 'compra', 2, 100), op('b', '2027-01-20', 'venda', 1, 110, 1)];
    const c = carteira([etf('a'), etf('b')], ops, [cot('a', '2027-01-31', 33)], '2027-01-31');
    expect(c.investido).toBe(301 + 100);
    expect(c.valor).toBe(330 + 100);
    expect(aplicadoEmEtf(ops, '2027-01-01', '2027-01-31')).toBe(301 + 200 - 109);
  });

  it('valida ISIN com dígito de controlo', () => {
    expect(isinValido('IE00B4L5Y983')).toBe(true); // iShares Core MSCI World
    expect(isinValido('IE00B4L5Y984')).toBe(false);
    expect(isinValido('US0378331005')).toBe(true);
    expect(isinValido('')).toBe(true);
    expect(isinValido('ABC')).toBe(false);
  });
});

const contas: Account[] = [
  { id: 'c1', nome: 'Ordem', tipo: 'conta', natureza: 'ativo', arquivada_em: null, created_at: '' },
  { id: 'c2', nome: 'Depósito', tipo: 'deposito_prazo', natureza: 'ativo', arquivada_em: null, created_at: '' },
];
const snap = (id: string, conta: string, data: string, valor: number): AccountSnapshot =>
  ({ id, account_id: conta, data_referencia: data, valor, substitui_id: null, created_at: data });
const mov = (data: string, tipo: Movimento['tipo'], valor: number, conta_id: string, conta_destino_id: string | null = null): Movimento =>
  ({ id: `m${++n}`, data, tipo, categoria: 'Outros', descricao: '', valor, conta_id, conta_destino_id, substitui_id: null, created_at: data });

describe('património e planos', () => {
  it('património total inclui a carteira de ETF e evolui por mês', () => {
    const f = {
      accounts: contas,
      snapshots: [snap('s1', 'c1', '2027-01-31', 1000), snap('s2', 'c1', '2027-02-28', 1200)],
      etfs: [etf('a')],
      etfOperacoes: [op('a', '2027-02-10', 'compra', 10, 30)],
      etfCotacoes: [cot('a', '2027-02-28', 32)],
    };
    expect(patrimonioTotal(f, '2027-02-28').liquido).toBe(1520);
    const ev = evolucaoPatrimonio(f, mesesEntre('2027-01-01', '2027-03-15'), '2027-03-15');
    expect(ev.map((e) => e.valor)).toEqual([1000, 1520, 1520]);
    expect(mesesEntre('2026-11-05', '2027-02-01')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
  });

  it('fluxo de uma conta: transferências e movimentos diretos', () => {
    const m = [mov('2027-01-05', 'transferencia', 550, 'c1', 'c2'), mov('2027-01-20', 'transferencia', 50, 'c2', 'c1'), mov('2027-01-25', 'receita', 3, 'c2'), mov('2027-01-26', 'despesa', 10, 'c1')];
    expect(fluxoConta(m, 'c2', '2027-01-01', '2027-01-31')).toBe(503);
  });

  it('plano por conta: real vs previsto até ao mês corrente', () => {
    const plano: PlanoPoupanca = { id: 'p', nome: 'Depósito', origem: 'conta', conta_id: 'c2', mensal: 550, alvo_anual: 17000, ano: 2027, arquivado_em: null, created_at: '' };
    const m = [mov('2027-01-05', 'transferencia', 550, 'c1', 'c2'), mov('2027-02-05', 'transferencia', 500, 'c1', 'c2'), mov('2027-04-05', 'transferencia', 550, 'c1', 'c2')];
    const e = estadoPlano(plano, m, [], '2027-03-10');
    expect(e.acumulado).toBe(1050); // abril ainda não conta
    expect(e.previstoAteHoje).toBe(1650);
    expect(e.desvio).toBe(-600);
    expect(e.alvo).toBe(17000);
    expect(e.porMes).toHaveLength(12);
  });

  it('plano criado a meio do ano só prevê a partir do mês de criação', () => {
    const plano: PlanoPoupanca = { id: 'p', nome: 'D', origem: 'conta', conta_id: 'c2', mensal: 550, alvo_anual: null, ano: 2027, arquivado_em: null, created_at: '2027-11-20T10:00:00Z' };
    const e = estadoPlano(plano, [mov('2027-12-02', 'transferencia', 550, 'c1', 'c2')], [], '2027-12-14');
    expect(e.previstoAteHoje).toBe(1100);
    expect(e.desvio).toBe(-550);
  });

  it('plano de ETF usa compras; sem alvo anual usa 12 × mensal', () => {
    const plano: PlanoPoupanca = { id: 'p', nome: 'ETF', origem: 'etf', conta_id: null, mensal: 300, alvo_anual: null, ano: 2027, arquivado_em: null, created_at: '' };
    const e = estadoPlano(plano, [], [op('a', '2027-01-10', 'compra', 10, 30)], '2027-01-31');
    expect(e.acumulado).toBe(300);
    expect(e.alvo).toBe(3600);
    expect(e.desvio).toBe(0);
  });
});

const tarefa = (id: string, data: string, recorrencia: Tarefa['recorrencia'] = 'nenhuma', extra: Partial<Tarefa> = {}): Tarefa =>
  ({ id, titulo: id, data, hora: null, prioridade: 'media', modulo: null, recorrencia, nota: '', arquivada_em: null, created_at: '', ...extra });

describe('planeador', () => {
  it('recorrências diária, semanal e mensal (fim de mês)', () => {
    expect(ocorreEm(tarefa('d', '2027-01-01', 'diaria'), '2027-01-05')).toBe(true);
    expect(ocorreEm(tarefa('d', '2027-01-01', 'diaria'), '2026-12-31')).toBe(false);
    expect(ocorreEm(tarefa('s', '2027-01-04', 'semanal'), '2027-01-18')).toBe(true);
    expect(ocorreEm(tarefa('s', '2027-01-04', 'semanal'), '2027-01-19')).toBe(false);
    expect(ocorreEm(tarefa('m', '2027-01-31', 'mensal'), '2027-02-28')).toBe(true);
    expect(ocorreEm(tarefa('m', '2027-01-31', 'mensal'), '2027-03-31')).toBe(true);
    expect(ocorreEm(tarefa('m', '2027-01-15', 'mensal'), '2027-02-15')).toBe(true);
  });

  it('ocorrências com estado de conclusão, ordenadas, sem arquivadas', () => {
    const t = [
      tarefa('a', '2027-01-04', 'diaria', { hora: '09:00' }),
      tarefa('b', '2027-01-05', 'nenhuma', { prioridade: 'alta' }),
      tarefa('x', '2027-01-05', 'nenhuma', { arquivada_em: '2027-01-01' }),
    ];
    const o = ocorrencias(t, [{ id: 'f', tarefa_id: 'a', data: '2027-01-05', created_at: '' }], '2027-01-05', '2027-01-06');
    expect(o.map((x) => `${x.tarefa.id}${x.data.slice(8)}${x.feita ? '✓' : ''}`)).toEqual(['b05', 'a05✓', 'a06']);
  });

  it('atrasadas: só tarefas únicas por concluir', () => {
    const t = [tarefa('a', '2027-01-01'), tarefa('b', '2027-01-02'), tarefa('r', '2027-01-01', 'diaria')];
    const a = atrasadas(t, [{ id: 'f', tarefa_id: 'b', data: '2027-01-02', created_at: '' }], '2027-01-10');
    expect(a.map((x) => x.tarefa.id)).toEqual(['a']);
  });
});

describe('exportação CSV', () => {
  it('usa ; e vírgula decimal, escapa aspas e começa com BOM', () => {
    const s = csv(['Nome', 'Valor'], [['A "x"; b', 12.5], ['B', null]]);
    expect(s.startsWith('﻿')).toBe(true);
    expect(s).toContain('"A ""x""; b";12,5');
    expect(s.trim().split('\r\n')).toHaveLength(3);
  });
});
