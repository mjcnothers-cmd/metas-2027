import { describe, expect, it } from 'vitest';
import type { Tarefa } from '../../types';
import { icsTarefas, linkGoogle, regraRepeticao } from '../calendario';

const tarefa = (extra: Partial<Tarefa> = {}): Tarefa => ({
  id: 't1', titulo: 'Pagar seguro, carro; anual', data: '2027-01-31', hora: null, prioridade: 'alta',
  modulo: null, recorrencia: 'nenhuma', nota: '', arquivada_em: null, created_at: '', ...extra,
});

describe('calendário', () => {
  it('tarefa sem hora: dia inteiro, alerta às 9h, texto escapado, CRLF', () => {
    const s = icsTarefas([tarefa()], '2026-12-15T10:20:30.123Z');
    expect(s).toContain('BEGIN:VCALENDAR\r\n');
    expect(s).toContain('DTSTAMP:20261215T102030Z');
    expect(s).toContain('DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201');
    expect(s).toContain('SUMMARY:Pagar seguro\\, carro\\; anual');
    expect(s).toContain('TRIGGER:PT9H');
    expect(s).toContain('UID:t1@metas-2027');
    expect(s).not.toContain('VTIMEZONE');
    expect(s.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('tarefa com hora: fuso de Lisboa, 1 hora, alerta 15 min, repetição semanal', () => {
    const s = icsTarefas([tarefa({ hora: '09:30', recorrencia: 'semanal' })], '2026-12-15T10:00:00Z');
    expect(s).toContain('TZID:Europe/Lisbon');
    expect(s).toContain('DTSTART;TZID=Europe/Lisbon:20270131T093000');
    expect(s).toContain('DTEND;TZID=Europe/Lisbon:20270131T103000');
    expect(s).toContain('RRULE:FREQ=WEEKLY');
    expect(s).toContain('TRIGGER:-PT15M');
  });

  it('mensal no dia 31 usa o último dia do mês; arquivadas ficam de fora', () => {
    expect(regraRepeticao(tarefa({ recorrencia: 'mensal' }))).toBe('FREQ=MONTHLY;BYMONTHDAY=-1');
    expect(regraRepeticao(tarefa({ recorrencia: 'mensal', data: '2027-01-15' }))).toBe('FREQ=MONTHLY');
    expect(icsTarefas([tarefa({ arquivada_em: '2027-01-01' })], '2026-12-15T10:00:00Z')).not.toContain('VEVENT');
  });

  it('linhas longas são dobradas a 75 octetos', () => {
    const s = icsTarefas([tarefa({ nota: 'á'.repeat(200) })], '2026-12-15T10:00:00Z');
    for (const l of s.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });

  it('ligação do Google Calendar', () => {
    const u = new URL(linkGoogle(tarefa({ hora: '23:30', recorrencia: 'diaria', nota: 'Ver apólice' })));
    expect(u.host).toBe('calendar.google.com');
    expect(u.searchParams.get('dates')).toBe('20270131T233000/20270131T235900');
    expect(u.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
    expect(u.searchParams.get('details')).toBe('Ver apólice\n\nPrioridade alta');
    expect(new URL(linkGoogle(tarefa())).searchParams.get('dates')).toBe('20270131/20270201');
  });
});
