'use client';

import { useState } from 'react';
import { formatar, menor } from '@/lib/datas';
import { previstoEm } from '@/lib/regras';
import type { Habito, Periodo } from '@/lib/tipos';
import { AvisoInstalar } from './aviso-instalar';
import type { Separador } from './barra';
import { Cartao } from './cartao';
import { FaixaDias } from './faixa-dias';
import { FolhaHabito } from './folha-habito';
import { Simbolo } from './icones';
import { Paisagem } from './paisagem';
import { porOrdem, type Acoes } from './use-estado';

const PERIODOS: [Periodo, string][] = [['noite', 'Noite'], ['qualquer', 'Todo o dia'], ['manha', 'Manhã'], ['tarde', 'Tarde']];

export function Hoje({ acoes, ir, criar, editar }: { acoes: Acoes; ir: (s: Separador) => void; criar: () => void; editar: (h: Habito) => void }) {
  const { estado, hoje, registar } = acoes;
  // Nulo = acompanhar o dia de hoje, mesmo depois da meia-noite.
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('qualquer');
  const [aberto, setAberto] = useState<string | null>(null);

  const dia = escolhido ?? hoje;
  const doDia = porOrdem(estado.habitos).filter((h) => previstoEm(h, dia));
  const visiveis = periodo === 'qualquer' ? doDia : doDia.filter((h) => h.periodo === periodo);
  const desde = estado.habitos.reduce((m, h) => menor(m, h.inicio), hoje);
  const detalhe = estado.habitos.find((h) => h.id === aberto);

  return (
    <>
      <div className="bg-[var(--fundo)]">
        <header className="flex h-[52px] items-center justify-between px-2">
          <button type="button" aria-label="Hábitos" onClick={() => ir('habitos')} className="grid h-11 w-11 place-items-center"><Simbolo nome="lista" /></button>
          <h1 className="text-[18px] font-bold">{dia === hoje ? 'Hoje' : formatar(dia, { day: 'numeric', month: 'long' })}</h1>
          <button type="button" aria-label="Definições" onClick={() => ir('definicoes')} className="grid h-11 w-11 place-items-center"><Simbolo nome="definicoes" /></button>
        </header>
        <FaixaDias hoje={hoje} desde={desde} dia={dia} escolher={(d) => setEscolhido(d === hoje ? null : d)} />
        <div className="pt-5"><Paisagem /></div>
      </div>

      <div className="flex justify-center gap-1 pb-6 pt-3" role="group" aria-label="Período do dia">
        {PERIODOS.map(([id, rotulo]) => (
          <button key={id} type="button" aria-pressed={periodo === id} onClick={() => setPeriodo(id)} className="group grid h-11 place-items-center">
            <span className="rounded-full px-[15px] py-[6px] text-[14.5px] text-[#8f8f8f] group-aria-pressed:bg-[#383838] group-aria-pressed:text-[var(--texto)]">{rotulo}</span>
          </button>
        ))}
      </div>

      {visiveis.length > 0 ? (
        <ul className="flex flex-col gap-3 px-[14px]">
          {visiveis.map((h) => (
            <Cartao key={h.id} habito={h} registos={estado.registos[h.id] ?? {}} dia={dia} hoje={hoje} registar={(v) => registar(h.id, dia, v)} abrir={() => setAberto(h.id)} />
          ))}
        </ul>
      ) : (
        <div className="px-[14px] pb-4 text-center text-[var(--suave)]">
          {estado.habitos.length === 0 ? (
            <>
              <AvisoInstalar />
              <p className="mb-4">Ainda não tem hábitos.</p>
              <button type="button" className="botao" onClick={criar}>Criar hábito</button>
            </>
          ) : (
            <p>{doDia.length ? 'Sem hábitos neste período.' : 'Sem hábitos previstos para este dia.'}</p>
          )}
        </div>
      )}

      {detalhe && (
        <FolhaHabito
          key={`${detalhe.id}-${dia}`}
          habito={detalhe}
          registos={estado.registos[detalhe.id] ?? {}}
          dia={dia}
          hoje={hoje}
          registar={(v) => registar(detalhe.id, dia, v)}
          editar={() => { setAberto(null); editar(detalhe); }}
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}
