'use client';

import { useState } from 'react';
import type { Habito } from '@/lib/tipos';
import { Cabecalho } from './cabecalho';
import { Folha } from './folha';
import { Icone, Simbolo } from './icones';
import { numero, textoFrequencia } from './texto';
import { ativos, porOrdem, type Acoes } from './use-estado';

const resumo = (h: Habito) => {
  const r = h.regras[h.regras.length - 1];
  const meta = r.registo === 'feito' ? '' : ` · ${r.registo === 'limite' ? 'máx. ' : ''}${numero(r.meta)} ${r.unidade}`;
  return textoFrequencia(r.frequencia) + meta;
};

export function Habitos({ acoes, criar, editar }: { acoes: Acoes; criar: () => void; editar: (h: Habito) => void }) {
  const [aEliminar, setAEliminar] = useState<Habito | null>(null);
  const lista = ativos(acoes.estado.habitos);
  const arquivados = porOrdem(acoes.estado.habitos.filter((h) => h.arquivadoEm));

  return (
    <div className="px-[14px]">
      <Cabecalho titulo="Hábitos" />
      {lista.length === 0 && (
        <div className="py-6 text-center text-[var(--suave)]">
          <p className="mb-4">{arquivados.length ? 'Não tem hábitos ativos.' : 'Ainda não tem hábitos.'}</p>
          <button type="button" className="botao" onClick={criar}>Criar hábito</button>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {lista.map((h, i) => (
          <li key={h.id} className="rounded-[13px] bg-[var(--cartao)] p-3">
            <div className="flex items-center gap-3">
              <Icone nome={h.icone} cor={h.cor} />
              <div className="min-w-0 flex-1">
                <p className="break-words text-[17px]">{h.nome}</p>
                <p className="text-[13px] text-[var(--suave)]">{resumo(h)}</p>
              </div>
              <button type="button" aria-label={`Subir ${h.nome}`} disabled={i === 0} onClick={() => acoes.mover(h.id, -1)} className="grid h-11 w-11 place-items-center disabled:opacity-25"><Simbolo nome="cima" /></button>
              <button type="button" aria-label={`Descer ${h.nome}`} disabled={i === lista.length - 1} onClick={() => acoes.mover(h.id, 1)} className="grid h-11 w-11 place-items-center disabled:opacity-25"><Simbolo nome="baixo" /></button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className="botao-sec !min-h-11 text-[15px]" onClick={() => editar(h)}>Editar</button>
              <button type="button" className="botao-sec !min-h-11 text-[15px]" onClick={() => acoes.arquivar(h.id)}>Arquivar</button>
            </div>
          </li>
        ))}
      </ul>

      {arquivados.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-[15px] font-semibold text-[var(--suave)]">Arquivados</h2>
          <ul className="flex flex-col gap-3">
            {arquivados.map((h) => (
              <li key={h.id} className="rounded-[13px] bg-[var(--cartao)] p-3">
                <p className="break-words text-[17px]">{h.nome}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="botao-sec !min-h-11 text-[15px]" onClick={() => acoes.repor(h.id)}>Repor</button>
                  <button type="button" className="botao-sec !min-h-11 text-[15px] text-[var(--vermelho)]" onClick={() => setAEliminar(h)}>Eliminar</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aEliminar && (
        <Folha titulo={`Eliminar ${aEliminar.nome}?`} aoFechar={() => setAEliminar(null)}>
          <p className="mb-5 text-[15px] text-[var(--suave)]">O hábito e todos os seus registos são apagados. Não é possível desfazer.</p>
          <button type="button" className="botao-sec mb-2 w-full text-[var(--vermelho)]" onClick={() => { if (acoes.eliminar(aEliminar.id)) setAEliminar(null); }}>Eliminar</button>
          <button type="button" className="botao-sec w-full" onClick={() => setAEliminar(null)}>Cancelar</button>
        </Folha>
      )}
    </div>
  );
}
