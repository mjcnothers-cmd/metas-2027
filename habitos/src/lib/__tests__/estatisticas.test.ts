import { expect, test } from 'vitest';
import { comparar, sequencia, taxa } from '@/lib/estatisticas';
import { alterarRegra } from '@/lib/regras';
import { dias, habito } from './fabrica';

const HOJE = '2027-04-22'; // quinta-feira
const atual = (h: Parameters<typeof sequencia>[0], r: Record<string, number>, hoje = HOJE) => sequencia(h, r, hoje).atual;
const semanal = (vezes: number, inicio = '2027-04-05') => habito({ frequencia: { tipo: 'semanal', vezes } }, { inicio });

test('hoje por cumprir não quebra; uma falha volta a zero', () => {
  expect(atual(habito(), dias([19, 20, 21]))).toBe(3);
  expect(atual(habito(), dias([19, 20, 21, 22]))).toBe(4);
  expect(atual(habito(), dias([19, 21]))).toBe(1);
  expect(atual(habito(), dias([19, 20]))).toBe(0);
  expect(sequencia(habito(), dias([5, 6, 7, 8, 21]), HOJE).melhor).toBe(4);
});
test('registar o dia em falta repõe a sequência', () => {
  expect(atual(habito(), dias([19, 20, 21]))).toBe(3);
});
test('dias fixos ignoram os dias não previstos', () => {
  expect(atual(habito({ frequencia: { tipo: 'dias', dias: [1, 3, 5] } }), dias([16, 19, 21]))).toBe(3);
});
test('limite: dia fechado sem registos conta, hoje só conta depois de fechar', () => {
  const h = habito({ registo: 'limite', meta: 2 }, { inicio: '2027-04-19' });
  expect(atual(h, {})).toBe(3);
  expect(atual(h, dias([22], 2))).toBe(3);
  expect(atual(h, dias([22], 3))).toBe(0);
});
test('semanal conta semanas', () => {
  expect(sequencia(semanal(3), dias([5, 6, 7, 12, 14, 18, 20]), HOJE)).toEqual({ atual: 2, melhor: 2, unidade: 'semana' });
  expect(atual(semanal(3), dias([5, 6, 7, 12]))).toBe(0);
  expect(atual(semanal(3), dias([5, 6, 7, 12, 14, 18, 19, 20, 21]))).toBe(3);
});
test('semana de início incompleta não conta como falha', () => {
  expect(atual(semanal(3, '2027-04-10'), dias([10, 12, 13, 14]))).toBe(1);
});
test('mudar só a meta mantém a sequência; mudar o tipo de frequência recomeça', () => {
  const h = habito({ registo: 'contador', meta: 5 });
  const r = dias([19, 20, 21], 5);
  expect(atual(alterarRegra(h, { registo: 'contador', meta: 8, unidade: 'vezes', frequencia: { tipo: 'diaria' } }, HOJE), r)).toBe(3);
  expect(atual(alterarRegra(h, { registo: 'contador', meta: 5, unidade: 'vezes', frequencia: { tipo: 'semanal', vezes: 5 } }, HOJE), r)).toBe(0);
});
test('taxa diária e semanal', () => {
  expect(taxa(habito(), dias([19, 21]), '2027-04-19', '2027-04-21')).toEqual({ cumprido: 2, previsto: 3 });
  const t = taxa(semanal(7), dias([19, 20, 21]), '2027-04-19', '2027-04-21');
  expect(t.previsto).toBeCloseTo(3);
  expect(t.cumprido).toBeCloseTo(3);
  const meia = taxa(semanal(2), dias([12]), '2027-04-12', '2027-04-18');
  expect(meia.cumprido / meia.previsto).toBeCloseTo(0.5);
});
test('comparar usa os mesmos dias do período anterior', () => {
  const c = comparar([habito()], { h: dias([12, 14, 18, 19, 20, 21]) }, 'semana', HOJE);
  expect(c.atual).toBe(100);
  expect(c.anterior).toBe(67);
  expect(c.diferenca).toBe(33);
  expect(comparar([habito()], { h: dias([12]) }, 'semana', '2027-04-19').atual).toBeNull();
  expect(comparar([], {}, 'semana', HOJE).atual).toBeNull();
});
test('no mês, o período anterior acaba no último dia existente', () => {
  const h = habito({}, { inicio: '2027-02-01' });
  const fev = Object.fromEntries(Array.from({ length: 28 }, (_, i) => [`2027-02-${String(i + 1).padStart(2, '0')}`, 1]));
  expect(comparar([h], { h: fev }, 'mes', '2027-03-31').anterior).toBe(100);
});
test('o tempo em arquivo não conta: nem falha, nem dia cumprido', () => {
  const pausas = [{ de: '2027-04-11', ate: '2027-04-22' }];
  const h = habito({}, { pausas });
  const r = dias([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(atual(h, r)).toBe(10);
  expect(taxa(h, r, '2027-04-01', '2027-04-21')).toEqual({ cumprido: 10, previsto: 10 });
  expect(atual(habito({ registo: 'limite', meta: 2 }, { pausas }), {})).toBe(10);
  const s = habito({ frequencia: { tipo: 'semanal', vezes: 2 } }, { inicio: '2027-03-29', pausas: [{ de: '2027-04-07', ate: '2027-04-20' }] });
  expect(atual(s, dias([1, 2, 20, 21]))).toBe(2);
});
test('semanal arquivado a meio da semana só conta os dias ativos', () => {
  const t = taxa(habito({ frequencia: { tipo: 'semanal', vezes: 2 } }, { inicio: '2027-04-12', arquivadoEm: '2027-04-15' }), dias([12]), '2027-04-12', '2027-04-18');
  expect(t.cumprido / t.previsto).toBeCloseTo(1);
});
test('mudar o tipo de frequência não apaga a melhor sequência', () => {
  const h = alterarRegra(habito(), { registo: 'feito', meta: 1, unidade: 'vezes', frequencia: { tipo: 'dias', dias: [1, 2, 3, 4, 5, 6] } }, '2027-04-21');
  expect(sequencia(h, dias(Array.from({ length: 20 }, (_, i) => i + 1)), '2027-04-21')).toEqual({ atual: 0, melhor: 20, unidade: 'dia' });
});
