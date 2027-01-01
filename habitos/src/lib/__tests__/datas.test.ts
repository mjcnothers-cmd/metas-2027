import { expect, test } from 'vitest';
import { diaSemana, hojeISO, segunda, somarDias } from '@/lib/datas';

test('a mudança de hora não salta nem repete dias', () => {
  expect(somarDias('2027-03-28', 1)).toBe('2027-03-29');
  expect(somarDias('2027-10-31', 1)).toBe('2027-11-01');
  expect(somarDias('2027-01-01', -1)).toBe('2026-12-31');
});
test('a semana começa à segunda-feira', () => {
  expect(segunda('2027-04-22')).toBe('2027-04-19');
  expect(segunda('2027-04-25')).toBe('2027-04-19');
  expect(diaSemana('2027-04-25')).toBe(7);
});
test('hoje usa a hora local', () => {
  expect(hojeISO(new Date(2027, 3, 22, 0, 5))).toBe('2027-04-22');
  expect(hojeISO(new Date(2027, 3, 22, 23, 55))).toBe('2027-04-22');
});
