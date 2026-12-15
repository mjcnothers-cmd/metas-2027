// Exportação de tarefas para calendários: ficheiro iCalendar (.ics, Apple/Google/Outlook) e ligação do Google Calendar.
import type { Tarefa } from '../types';
import { addDays, parseISO } from './dates';

const DOMINIO = 'metas-2027';
const FUSO = 'Europe/Lisbon';

const compacta = (iso: string) => iso.replace(/-/g, '');
const horaCompacta = (h: string) => `${h.replace(':', '')}00`;

/** Hora de fim: +1 hora (limitada a 23:59). */
function horaFim(h: string): string {
  const [hh, mm] = h.split(':').map(Number);
  const fim = Math.min(hh * 60 + mm + 60, 23 * 60 + 59);
  return `${String(Math.floor(fim / 60)).padStart(2, '0')}:${String(fim % 60).padStart(2, '0')}`;
}

/** Regra de repetição. Mensal no dia 31 passa a "último dia do mês", como na aplicação. */
export function regraRepeticao(t: Tarefa): string | null {
  switch (t.recorrencia) {
    case 'nenhuma':
      return null;
    case 'diaria':
      return 'FREQ=DAILY';
    case 'semanal':
      return 'FREQ=WEEKLY';
    case 'mensal':
      return parseISO(t.data).getUTCDate() === 31 ? 'FREQ=MONTHLY;BYMONTHDAY=-1' : 'FREQ=MONTHLY';
  }
}

const PRIORIDADE = { alta: 'Prioridade alta', media: 'Prioridade média', baixa: 'Prioridade baixa' } as const;
const descricao = (t: Tarefa) => [t.nota, PRIORIDADE[t.prioridade]].filter(Boolean).join('\n\n');

/** Escapa texto conforme RFC 5545. */
const escapar = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Dobra linhas com mais de 75 octetos (RFC 5545, 3.1). */
function dobrar(linha: string): string {
  const enc = new TextEncoder();
  if (enc.encode(linha).length <= 75) return linha;
  const partes: string[] = [];
  let atual = '';
  let limite = 75;
  for (const c of linha) {
    if (enc.encode(atual + c).length > limite) {
      partes.push(atual);
      atual = '';
      limite = 74; // as linhas seguintes começam com um espaço
    }
    atual += c;
  }
  partes.push(atual);
  return partes.join('\r\n ');
}

function evento(t: Tarefa, carimbo: string): string[] {
  const linhas = ['BEGIN:VEVENT', `UID:${t.id}@${DOMINIO}`, `DTSTAMP:${carimbo}`, `SUMMARY:${escapar(t.titulo)}`];
  if (t.hora) {
    linhas.push(`DTSTART;TZID=${FUSO}:${compacta(t.data)}T${horaCompacta(t.hora)}`, `DTEND;TZID=${FUSO}:${compacta(t.data)}T${horaCompacta(horaFim(t.hora))}`);
  } else {
    linhas.push(`DTSTART;VALUE=DATE:${compacta(t.data)}`, `DTEND;VALUE=DATE:${compacta(addDays(t.data, 1))}`);
  }
  const regra = regraRepeticao(t);
  if (regra) linhas.push(`RRULE:${regra}`);
  const d = descricao(t);
  if (d) linhas.push(`DESCRIPTION:${escapar(d)}`);
  // alerta: 15 minutos antes; tarefas sem hora avisam às 9h do próprio dia
  linhas.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(t.titulo)}`, `TRIGGER:${t.hora ? '-PT15M' : 'PT9H'}`, 'END:VALARM', 'END:VEVENT');
  return linhas;
}

const FUSO_LISBOA = [
  'BEGIN:VTIMEZONE',
  `TZID:${FUSO}`,
  'BEGIN:STANDARD',
  'DTSTART:19701025T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0000',
  'TZNAME:WET',
  'END:STANDARD',
  'BEGIN:DAYLIGHT',
  'DTSTART:19700329T010000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'TZOFFSETFROM:+0000',
  'TZOFFSETTO:+0100',
  'TZNAME:WEST',
  'END:DAYLIGHT',
  'END:VTIMEZONE',
];

/** Ficheiro .ics com as tarefas ativas. `agora` em ISO (UTC). */
export function icsTarefas(tarefas: Tarefa[], agora: string): string {
  const carimbo = agora.replace(/[-:]/g, '').replace(/\.\d+/, '').slice(0, 15) + 'Z';
  const ativas = tarefas.filter((t) => !t.arquivada_em);
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Metas 2027//Planeador//PT`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...(ativas.some((t) => t.hora) ? FUSO_LISBOA : []),
    ...ativas.flatMap((t) => evento(t, carimbo)),
    'END:VCALENDAR',
  ];
  return linhas.map(dobrar).join('\r\n') + '\r\n';
}

/** Ligação que abre o Google Calendar com o evento preenchido (o utilizador confirma lá). */
export function linkGoogle(t: Tarefa): string {
  const datas = t.hora
    ? `${compacta(t.data)}T${horaCompacta(t.hora)}/${compacta(t.data)}T${horaCompacta(horaFim(t.hora))}`
    : `${compacta(t.data)}/${compacta(addDays(t.data, 1))}`;
  const p = new URLSearchParams({ action: 'TEMPLATE', text: t.titulo, dates: datas, ctz: FUSO });
  const d = descricao(t);
  if (d) p.set('details', d);
  const regra = regraRepeticao(t);
  if (regra) p.set('recur', `RRULE:${regra}`);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
