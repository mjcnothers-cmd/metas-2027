import { describe, expect, it } from 'vitest';
import type { Goal, Item, Tarefa } from '../../types';
import { eventosDoAno, feriados, pascoa } from '../calendario-anual';

describe('feriados', () => {
  it('Páscoa', () => {
    expect(pascoa(2026)).toBe('2026-04-05');
    expect(pascoa(2027)).toBe('2027-03-28');
    expect(pascoa(2024)).toBe('2024-03-31');
  });
  it('13 feriados nacionais em 2027, com os móveis', () => {
    const f = feriados(2027);
    expect(f.size).toBe(13);
    expect(f.get('2027-03-26')).toBe('Sexta-feira Santa');
    expect(f.get('2027-05-27')).toBe('Corpo de Deus');
    expect(f.get('2027-04-25')).toBe('Dia da Liberdade');
    expect([...f.keys()][0]).toBe('2027-01-01');
  });
});

const tarefa = (id: string, data: string, recorrencia: Tarefa['recorrencia']): Tarefa =>
  ({ id, titulo: id, data, hora: null, prioridade: 'media', modulo: null, recorrencia, nota: '', arquivada_em: null, created_at: '' });

describe('eventos do ano', () => {
  it('junta tarefas, prazos e itens com datas', () => {
    const goals: Goal[] = [{ id: 'g', modulo: 'formacao', titulo: 'Certificação', tipo: 'numerico', unidade: '', data_inicio: '2027-01-01', data_fim: '2027-06-30', arquivado_em: null, created_at: '' }];
    const itens: Item[] = [{ id: 'i', modulo: 'viagens', titulo: 'Porto', estado: 'por_iniciar', data_inicio: '2027-12-30', data_fim: '2028-01-02', valor: null, progresso: 0, nota: '', arquivado_em: null, created_at: '' }];
    const m = eventosDoAno(2027, { tarefas: [tarefa('mensal', '2027-01-15', 'mensal'), tarefa('d', '2027-01-01', 'diaria')], tarefasFeitas: [], goals, itens });
    expect(m.get('2027-06-30')?.some((e) => e.tipo === 'prazo')).toBe(true);
    expect(m.get('2027-12-15')?.some((e) => e.titulo === 'mensal')).toBe(true);
    expect(m.get('2027-12-31')?.filter((e) => e.tipo === 'item')).toHaveLength(1);
    expect(m.get('2027-12-30')?.find((e) => e.tipo === 'item')?.detalhe).toBe('Início');
    expect(m.get('2027-03-03')?.every((e) => e.diaria)).toBe(true);
    expect(m.get('2027-01-01')?.some((e) => e.tipo === 'feriado')).toBe(true);
  });
});
