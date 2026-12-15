'use client';

import { useMemo, useState } from 'react';
import type { Dados } from '@/lib/data/repo';
import { MODULOS } from '@/lib/types';
import { eventosDoAno, feriados } from '@/lib/domain/calendario-anual';
import type { Evento, TipoEvento } from '@/lib/domain/calendario-anual';
import { Cartao, Folha } from '@/components/ui';

const COR: Record<TipoEvento, string> = { feriado: 'var(--vermelho)', tarefa: 'var(--azul)', prazo: 'var(--laranja)', item: 'var(--verde)' };
const LEGENDA: [TipoEvento, string][] = [
  ['tarefa', 'Tarefas'],
  ['prazo', 'Prazos de objetivos'],
  ['item', 'Viagens, cursos e projetos'],
  ['feriado', 'Feriados nacionais'],
];
const INICIAIS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const nomeModulo = (k?: string | null) => MODULOS.find((m) => m.key === k)?.nome ?? null;

export function CalendarioAno({
  dados,
  hoje,
  ocupado,
  onAlternar,
}: {
  dados: Dados;
  hoje: string;
  ocupado: string | null;
  onAlternar: (tarefaId: string, data: string, feita: boolean) => void;
}) {
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [dia, setDia] = useState<string | null>(null);
  const eventos = useMemo(() => eventosDoAno(ano, dados), [ano, dados]);
  const nFeriados = useMemo(() => feriados(ano).size, [ano]);
  const marcados = [...eventos.values()].filter((l) => l.some((e) => e.tipo !== 'feriado' && !e.diaria)).length;

  return (
    <>
      <Cartao
        titulo={String(ano)}
        subtitulo={`${marcados} ${marcados === 1 ? 'dia' : 'dias'} com eventos · ${nFeriados} feriados`}
        acao={
          <div className="flex gap-1.5">
            <BotaoAno rotulo="Ano anterior" onClick={() => setAno((a) => a - 1)} seta="‹" />
            {ano !== Number(hoje.slice(0, 4)) && (
              <button type="button" className="btn-ghost !min-h-[36px] !px-3 !py-1 text-[14px]" onClick={() => setAno(Number(hoje.slice(0, 4)))}>
                Hoje
              </button>
            )}
            <BotaoAno rotulo="Ano seguinte" onClick={() => setAno((a) => a + 1)} seta="›" />
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5">
          {LEGENDA.map(([t, r]) => (
            <span key={t} className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <span className="h-2 w-2 rounded-full" style={{ background: COR[t] }} />
              {r}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => (
            <Mes key={m} ano={ano} mes={m} hoje={hoje} eventos={eventos} onDia={setDia} />
          ))}
        </div>
      </Cartao>

      <Folha aberta={!!dia} titulo={dia ? new Date(`${dia}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase()) : ''} onFechar={() => setDia(null)}>
        {dia && <DetalheDia dia={dia} eventos={eventos.get(dia) ?? []} ocupado={ocupado} onAlternar={onAlternar} />}
      </Folha>
    </>
  );
}

function BotaoAno({ rotulo, seta, onClick }: { rotulo: string; seta: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={rotulo} onClick={onClick} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface)] text-[20px] leading-none hover:bg-[var(--surface-2)]">
      {seta}
    </button>
  );
}

function Mes({ ano, mes, hoje, eventos, onDia }: { ano: number; mes: number; hoje: string; eventos: Map<string, Evento[]>; onDia: (d: string) => void }) {
  const primeiro = new Date(Date.UTC(ano, mes, 1));
  const desvio = (primeiro.getUTCDay() + 6) % 7; // segunda = 0
  const dias = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const nome = primeiro.toLocaleDateString('pt-PT', { month: 'long', timeZone: 'UTC' });
  const mesAtual = hoje.slice(0, 7) === `${ano}-${String(mes + 1).padStart(2, '0')}`;

  return (
    <section aria-label={`${nome} ${ano}`}>
      <h3 className="mb-1.5 text-[14px] font-semibold capitalize" style={{ color: mesAtual ? 'var(--azul)' : 'var(--ink)' }}>
        {nome}
      </h3>
      <div className="grid grid-cols-7 text-center">
        {INICIAIS.map((l, i) => (
          <span key={i} className="pb-1 text-[10px] font-medium text-[var(--muted-2)]">
            {l}
          </span>
        ))}
        {Array.from({ length: desvio }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: dias }, (_, i) => {
          const iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
          const ev = eventos.get(iso) ?? [];
          const feriado = ev.find((e) => e.tipo === 'feriado');
          const tipos = (['tarefa', 'prazo', 'item'] as const).filter((t) => ev.some((e) => e.tipo === t && !e.diaria));
          const fimDeSemana = (desvio + i) % 7 >= 5;
          const eHoje = iso === hoje;
          const rotulo = [iso, feriado?.titulo, ev.filter((e) => e.tipo !== 'feriado').length ? `${ev.filter((e) => e.tipo !== 'feriado').length} eventos` : null].filter(Boolean).join(', ');
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onDia(iso)}
              aria-label={rotulo}
              title={feriado?.titulo}
              className="relative flex h-[30px] flex-col items-center justify-start rounded-[8px] pt-[3px] transition-colors hover:bg-[var(--surface)]"
            >
              <span
                className="numero grid h-[19px] min-w-[19px] place-items-center rounded-full text-[11px] leading-none"
                style={{
                  background: eHoje ? 'var(--azul)' : undefined,
                  color: eHoje ? '#fff' : feriado ? 'var(--vermelho)' : fimDeSemana ? 'var(--muted)' : 'var(--ink)',
                  fontWeight: eHoje || feriado ? 700 : 400,
                }}
              >
                {i + 1}
              </span>
              {tipos.length > 0 && (
                <span className="mt-[2px] flex gap-[2px]">
                  {tipos.map((t) => (
                    <span key={t} className="h-[4px] w-[4px] rounded-full" style={{ background: COR[t] }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DetalheDia({ dia, eventos, ocupado, onAlternar }: { dia: string; eventos: Evento[]; ocupado: string | null; onAlternar: (tarefaId: string, data: string, feita: boolean) => void }) {
  if (eventos.length === 0) return <p className="subtitulo">Nada marcado neste dia.</p>;
  const ordem: TipoEvento[] = ['feriado', 'prazo', 'item', 'tarefa'];
  const lista = [...eventos].sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo) || (a.detalhe ?? '').localeCompare(b.detalhe ?? ''));
  return (
    <ul className="flex flex-col gap-2">
      {lista.map((e, i) => {
        const sub = [e.tipo === 'feriado' ? 'Feriado nacional' : e.detalhe, nomeModulo(e.modulo)].filter(Boolean).join(' · ');
        const chave = `${e.tarefaId}|${dia}`;
        return (
          <li key={i} className="bloco flex items-center gap-3 px-3.5 py-3">
            {e.tipo === 'tarefa' && e.tarefaId ? (
              <button
                type="button"
                disabled={ocupado === chave}
                aria-pressed={!!e.feita}
                aria-label={e.feita ? `Desmarcar ${e.titulo}` : `Concluir ${e.titulo}`}
                onClick={() => onAlternar(e.tarefaId!, dia, !e.feita)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                style={e.feita ? { background: 'var(--verde)', color: '#0e2a1a' } : { boxShadow: 'inset 0 0 0 2px var(--azul)', color: 'transparent' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5.5 12.5 4.2 4 8.8-9" />
                </svg>
              </button>
            ) : (
              <span className="ml-3 mr-2.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COR[e.tipo] }} />
            )}
            <div className="min-w-0 flex-1">
              <div className={`truncate text-[15px] ${e.feita ? 'text-[var(--muted)] line-through' : ''}`}>{e.titulo}</div>
              {sub && <div className="truncate text-[12px] text-[var(--muted)]">{sub}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
