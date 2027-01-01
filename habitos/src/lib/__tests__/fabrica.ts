import type { Habito, Regra } from '@/lib/tipos';

export const habito = (regra: Partial<Regra> = {}, h: Partial<Habito> = {}): Habito => {
  const inicio = h.inicio ?? '2027-04-01';
  return {
    id: 'h', nome: 'Teste', icone: 'agua', cor: 'azul', periodo: 'qualquer', arquivadoEm: null, pausas: [], ordem: 0, inicio,
    regras: [{ desde: inicio, registo: 'feito', meta: 1, unidade: 'vezes', frequencia: { tipo: 'diaria' }, ...regra }],
    ...h,
  };
};
/** Dias de abril de 2027 com um valor. */
export const dias = (ds: number[], valor = 1) => Object.fromEntries(ds.map((d) => [`2027-04-${String(d).padStart(2, '0')}`, valor]));
