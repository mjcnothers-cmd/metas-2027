import { describe, expect, it } from 'vitest';
import type { FeriasPeriodo } from '../../types';
import { diasDeFerias, diasUteis, resumoFerias } from '../ferias';

const p = (id: string, inicio: string, fim: string): FeriasPeriodo => ({ id, inicio, fim, nota: '', created_at: '' });

describe('férias', () => {
  it('dias úteis excluem fins de semana e feriados nacionais', () => {
    // 2027-08-09 (seg) a 2027-08-20 (sex): 10 dias úteis; 15 de agosto é domingo
    expect(diasUteis('2027-08-09', '2027-08-20')).toBe(10);
    // semana da Páscoa 2027: 22 a 26 de março, sexta 26 é feriado
    expect(diasUteis('2027-03-22', '2027-03-28')).toBe(4);
    // período entre anos limitado ao ano
    expect(diasUteis('2026-12-28', '2027-01-08', 2027)).toBe(5); // 1 jan é feriado
  });

  it('saldo: direito por defeito 22, gozados até hoje, marcados no futuro', () => {
    const r = resumoFerias(2027, [p('a', '2027-08-09', '2027-08-20'), p('b', '2027-03-22', '2027-03-26')], [], '2027-08-13');
    expect(r.direito).toBe(22);
    expect(r.definido).toBe(false);
    expect(r.gozados).toBe(4 + 5); // março + 9 a 13 de agosto
    expect(r.marcados).toBe(5);
    expect(r.disponiveis).toBe(22 - 14);
    expect(r.periodos.map((x) => x.dias)).toEqual([4, 10]);
  });

  it('direito configurado e dias transitados', () => {
    const r = resumoFerias(2027, [], [{ id: 'x', ano: 2027, direito: 24, transitados: 3, created_at: '' }], '2027-01-01');
    expect(r.total).toBe(27);
    expect(r.disponiveis).toBe(27);
  });

  it('dias marcados no calendário incluem fins de semana', () => {
    expect(diasDeFerias([p('a', '2027-08-13', '2027-08-16')], 2027).size).toBe(4);
  });
});
