'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { Dados } from '@/lib/data/repo';
import { repo } from '@/lib/data';
import { patrimonioTotal } from '@/lib/domain/poupanca';
import { atrasadas, ocorrencias } from '@/lib/domain/tarefas';
import { Cartao } from '@/components/ui';
import { eur, pct, useExecutar } from '@/components/formularios';

/** Cartões do Dashboard com finanças e tarefas de hoje. Só aparece o que tiver dados. */
export function PainelDia({ dados, hoje, recarregar }: { dados: Dados; hoje: string; recarregar: () => Promise<void> }) {
  const { ocupado, executar } = useExecutar(recarregar);
  const p = useMemo(() => patrimonioTotal(dados, hoje), [dados, hoje]);
  const tarefas = useMemo(() => [...atrasadas(dados.tarefas, dados.tarefasFeitas, hoje), ...ocorrencias(dados.tarefas, dados.tarefasFeitas, hoje, hoje)], [dados, hoje]);
  const temFinancas = dados.accounts.length > 0 || dados.etfs.length > 0;
  const temTarefas = dados.tarefas.some((t) => !t.arquivada_em);
  if (!temFinancas && !temTarefas) return null;
  const porFazer = tarefas.filter((o) => !o.feita);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {temFinancas && (
        <Link href="/financas" className="block">
          <Cartao titulo="Finanças" subtitulo="Património líquido" className="h-full transition-colors hover:bg-[#2c2c2f]">
            <div className="numero text-[32px] font-semibold leading-none">{eur(p.liquido, true)}</div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="bloco p-3">
                <div className="etiqueta text-[12px]">Contas</div>
                <div className="numero mt-1 text-[17px] font-semibold">{eur(p.contas.liquido, true)}</div>
              </div>
              <div className="bloco p-3">
                <div className="etiqueta text-[12px]">ETF</div>
                <div className="numero mt-1 text-[17px] font-semibold">{eur(p.etf.valor, true)}</div>
                {p.etf.investido > 0 && (
                  <div className="numero text-[12px]" style={{ color: p.etf.ganho >= 0 ? 'var(--verde)' : 'var(--vermelho)' }}>
                    {pct(p.etf.ganhoPct)}
                  </div>
                )}
              </div>
            </div>
          </Cartao>
        </Link>
      )}
      {temTarefas && (
        <Cartao
          titulo="Tarefas de hoje"
          subtitulo={porFazer.length ? `${porFazer.length} por fazer` : 'Tudo feito'}
          acao={<Link href="/planeador" className="text-[15px] text-[var(--azul)]">Planeador</Link>}
        >
          {tarefas.length === 0 ? (
            <p className="subtitulo">Nada marcado para hoje.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {tarefas.slice(0, 6).map((o) => {
                const chave = `${o.tarefa.id}|${o.data}`;
                return (
                  <li key={chave} className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={ocupado === chave}
                      aria-pressed={o.feita}
                      aria-label={o.feita ? `Desmarcar ${o.tarefa.titulo}` : `Concluir ${o.tarefa.titulo}`}
                      onClick={() => executar(chave, () => repo.marcarTarefa(o.tarefa.id, o.data, !o.feita))}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
                      style={o.feita ? { background: 'var(--verde)', color: '#0e2a1a' } : { boxShadow: 'inset 0 0 0 2px var(--surface-2)', color: 'transparent' }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m5.5 12.5 4.2 4 8.8-9" />
                      </svg>
                    </button>
                    <span className={`min-w-0 flex-1 truncate text-[15px] ${o.feita ? 'text-[var(--muted)] line-through' : ''}`}>{o.tarefa.titulo}</span>
                    <span className="shrink-0 text-[12px]" style={{ color: o.data < hoje ? 'var(--laranja)' : 'var(--muted)' }}>
                      {o.data < hoje ? 'em atraso' : o.tarefa.hora ?? ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>
      )}
    </div>
  );
}
