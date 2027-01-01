'use client';

import { useState } from 'react';
import { formatar } from '@/lib/datas';
import { sequencia } from '@/lib/estatisticas';
import { regraEm } from '@/lib/regras';
import type { Habito, RegistosHabito } from '@/lib/tipos';
import { Folha } from './folha';
import { Simbolo } from './icones';
import { lerNumero, numero, textoFrequencia, textoSequencia } from './texto';

interface Props {
  habito: Habito;
  registos: RegistosHabito;
  dia: string;
  hoje: string;
  registar: (valor: number) => boolean;
  editar: () => void;
  aoFechar: () => void;
}

export function FolhaHabito({ habito: h, registos, dia, hoje, registar, editar, aoFechar }: Props) {
  const valor = registos[dia] ?? 0;
  const [texto, setTexto] = useState(numero(valor).replace(/\s/g, ''));
  const regra = regraEm(h, dia);
  if (!regra) return null;
  const seq = sequencia(h, registos, hoje);
  const invalido = lerNumero(texto) === null;
  const por = (n: number) => {
    const v = Math.max(0, Math.round(n * 100) / 100);
    if (registar(v)) setTexto(String(v).replace('.', ','));
  };

  return (
    <Folha titulo={h.nome} aoFechar={aoFechar}>
      <p className="text-[14px] text-[var(--suave)]">
        {formatar(dia, { weekday: 'long', day: 'numeric', month: 'long' })} · {textoFrequencia(regra.frequencia)}
      </p>
      {dia > hoje ? (
        <p className="my-6 text-center text-[15px]">Só pode registar a partir do próprio dia.</p>
      ) : regra.registo === 'feito' ? (
        <button type="button" className={`${valor ? 'botao-sec' : 'botao'} my-5 w-full`} onClick={() => por(valor ? 0 : 1)}>
          {valor ? 'Desmarcar' : 'Marcar como feito'}
        </button>
      ) : (
        <div className="my-5">
          <div className="flex items-center justify-center gap-4">
            <button type="button" aria-label="Retirar 1" disabled={valor === 0} onClick={() => por(valor - 1)} className="grid h-14 w-14 place-items-center rounded-full bg-[var(--acao)] disabled:opacity-40"><Simbolo nome="menos" /></button>
            <input
              aria-label={`Valor em ${regra.unidade}`}
              aria-invalid={invalido}
              inputMode="decimal"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              onBlur={() => { const n = lerNumero(texto); if (n === null) setTexto(String(valor).replace('.', ',')); else if (n !== valor) por(n); }}
              className="h-14 w-28 rounded-[14px] bg-[var(--fundo)] text-center text-[26px] font-bold"
            />
            <button type="button" aria-label="Somar 1" onClick={() => por(valor + 1)} className="grid h-14 w-14 place-items-center rounded-full bg-[var(--azul)] text-white"><Simbolo nome="mais" /></button>
          </div>
          <p className="mt-3 text-center text-[14px] text-[var(--suave)]">
            {regra.registo === 'limite' ? 'Limite' : 'Meta'}: {numero(regra.meta)} {regra.unidade}
          </p>
        </div>
      )}
      <dl className="mb-4 grid grid-cols-2 gap-3 text-center">
        {([['Sequência atual', seq.atual], ['Melhor sequência', seq.melhor]] as const).map(([rotulo, n]) => (
          <div key={rotulo} className="rounded-[13px] bg-[var(--cartao)] py-3">
            <dt className="text-[13px] text-[var(--suave)]">{rotulo}</dt>
            <dd className="mt-1 text-[16px] font-semibold">{textoSequencia(seq, n)}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="botao-sec w-full" onClick={editar}>Editar hábito</button>
    </Folha>
  );
}
