import { expect, test } from 'vitest';
import { exportar, gravar, importar, ler } from '@/lib/armazenamento';
import type { Estado } from '@/lib/tipos';
import { dias, habito } from './fabrica';

const memoria = (ini: Record<string, string> = {}) => {
  const m = new Map(Object.entries(ini));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
};
const e: Estado = { versao: 1, habitos: [habito()], registos: { h: dias([1, 2]) } };

test('grava e lê; vazio não avisa', () => {
  const s = memoria();
  expect(ler(s)).toEqual({ estado: { versao: 1, habitos: [], registos: {} }, aviso: null, protegido: false });
  gravar(s, e);
  expect(ler(s)).toEqual({ estado: e, aviso: null, protegido: false });
});
test('dados ilegíveis: avisa e preserva o original', () => {
  const s = memoria({ 'habitos-v1': '{estragado' });
  const r = ler(s);
  expect(r.estado.habitos).toEqual([]);
  expect(r.aviso).toMatch(/não foi possível ler/i);
  expect(s.getItem('habitos-v1-corrompido')).toBe('{estragado');
});
test('sem espaço, a gravação falha com mensagem', () => {
  const s = { getItem: () => null, setItem: () => { throw new DOMException('x', 'QuotaExceededError'); } } as unknown as Storage;
  expect(() => gravar(s, e)).toThrow('Sem espaço para guardar. O registo não foi feito.');
});
test('cópia de segurança: ida e volta, e recusa de ficheiros inválidos', () => {
  expect(importar(exportar(e))).toEqual(e);
  const erro = 'Este ficheiro não é uma cópia de segurança válida.';
  expect(() => importar('{}')).toThrow(erro);
  expect(() => importar('não é json')).toThrow(erro);
  const limiteSemanal = { ...e, habitos: [habito({ registo: 'limite', frequencia: { tipo: 'semanal', vezes: 2 } })] };
  expect(() => importar(JSON.stringify(limiteSemanal))).toThrow(erro);
  expect(() => importar(JSON.stringify({ ...e, registos: { h: { '2027-02-31': 1 } } }))).toThrow(erro);
});
test('se nem a cópia dos dados ilegíveis couber, protege o original', () => {
  const s = { getItem: () => '{estragado', setItem: () => { throw new Error(); } } as unknown as Storage;
  expect(ler(s).protegido).toBe(true);
  expect(ler(memoria({ 'habitos-v1': '{estragado' })).protegido).toBe(false);
});
test('recusa datas de início absurdas', () => {
  expect(() => importar(JSON.stringify({ ...e, habitos: [habito({}, { inicio: '0202-04-01' })] }))).toThrow();
});
