import { expect, test } from 'vitest';
import { alterarRegra, cumprido, feitosNaSemana, mudarInicio, previstoEm, regraEm, reporHabito } from '@/lib/regras';
import { dias, habito } from './fabrica';

const HOJE = '2027-04-22';

test('cumprimento por tipo de registo', () => {
  const contador = habito({ registo: 'contador', meta: 5 });
  expect(cumprido(contador, dias([20], 4), '2027-04-20')).toBe(false);
  expect(cumprido(contador, dias([20], 5), '2027-04-20')).toBe(true);
  const limite = habito({ registo: 'limite', meta: 2 });
  expect(cumprido(limite, {}, '2027-04-20')).toBe(true);
  expect(cumprido(limite, dias([20], 3), '2027-04-20')).toBe(false);
});
test('previsto respeita dias fixos, início e arquivo', () => {
  const h = habito({ frequencia: { tipo: 'dias', dias: [1, 3, 5] } }, { arquivadoEm: '2027-04-21' });
  expect(previstoEm(h, '2027-04-19')).toBe(true);
  expect(previstoEm(h, '2027-04-20')).toBe(false);
  expect(previstoEm(h, '2027-04-21')).toBe(false);
  expect(previstoEm(h, '2027-03-31')).toBe(false);
});
test('mudar a meta não altera o passado', () => {
  const h = alterarRegra(habito({ registo: 'contador', meta: 5 }), { registo: 'contador', meta: 8, unidade: 'copos', frequencia: { tipo: 'diaria' } }, HOJE);
  expect(cumprido(h, dias([21], 5), '2027-04-21')).toBe(true);
  expect(cumprido(h, dias([22], 5), HOJE)).toBe(false);
});
test('guardar sem mudar a regra não cria uma nova; duas mudanças no mesmo dia ficam numa só', () => {
  const h = habito();
  const { desde: _d, ...igual } = h.regras[0];
  void _d;
  expect(alterarRegra(h, igual, HOJE).regras).toHaveLength(1);
  const um = alterarRegra(h, { ...igual, meta: 2 }, HOJE);
  expect(alterarRegra(um, { ...igual, meta: 3 }, HOJE).regras).toHaveLength(2);
  expect(alterarRegra(um, igual, HOJE).regras).toHaveLength(1);
});
test('mudar o início estende ou corta as regras', () => {
  const h = alterarRegra(habito({ meta: 1 }), { registo: 'contador', meta: 4, unidade: 'x', frequencia: { tipo: 'diaria' } }, '2027-04-10');
  expect(regraEm(mudarInicio(h, '2027-03-01'), '2027-03-01')?.meta).toBe(1);
  const cortado = mudarInicio(h, '2027-04-15');
  expect(regraEm(cortado, '2027-04-15')?.meta).toBe(4);
  expect(cortado.regras).toHaveLength(1);
  expect(regraEm(cortado, '2027-04-14')).toBeNull();
});
test('feitos na semana conta de segunda a domingo', () => {
  expect(feitosNaSemana(habito({ frequencia: { tipo: 'semanal', vezes: 3 } }), dias([18, 19, 21, 26]), HOJE)).toBe(2);
});
test('repor um hábito guarda o intervalo em arquivo', () => {
  const h = habito({}, { arquivadoEm: '2027-04-11' });
  expect(reporHabito(h, HOJE)).toMatchObject({ arquivadoEm: null, pausas: [{ de: '2027-04-11', ate: HOJE }] });
  expect(reporHabito(habito({}, { arquivadoEm: HOJE }), HOJE).pausas).toEqual([]);
  expect(previstoEm(reporHabito(h, HOJE), '2027-04-15')).toBe(false);
  expect(previstoEm(reporHabito(h, HOJE), HOJE)).toBe(true);
});
