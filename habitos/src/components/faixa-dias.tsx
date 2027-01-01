'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { diaSemana, formatar, menor, somarDias } from '@/lib/datas';
import { DIAS } from './texto';

/** Dias desde o início do hábito mais antigo (no mínimo 7) até amanhã. */
export function FaixaDias({ hoje, desde, dia, escolher }: { hoje: string; desde: string; dia: string; escolher: (d: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const lista = useMemo(() => {
    const ds: string[] = [];
    for (let d = menor(desde, somarDias(hoje, -7)); d <= somarDias(hoje, 1); d = somarDias(d, 1)) ds.push(d);
    return ds;
  }, [desde, hoje]);

  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [hoje, lista.length]);

  return (
    <div ref={ref} className="sem-barra flex overflow-x-auto" role="group" aria-label="Escolher dia">
      {lista.map((d) => {
        const ativo = d === dia;
        return (
          <button
            key={d}
            type="button"
            aria-pressed={ativo}
            aria-label={formatar(d, { weekday: 'long', day: 'numeric', month: 'long' })}
            onClick={() => escolher(d)}
            className={`flex h-[62px] shrink-0 basis-[11.111%] flex-col items-center justify-center gap-[7px] rounded-full ${ativo ? 'bg-[var(--cartao)] font-bold text-white' : 'text-[#e4e4e4]'}`}
          >
            <span className={`text-[11px] uppercase ${ativo ? '' : d === hoje ? 'text-[var(--azul)]' : 'text-[#808080]'}`}>{DIAS[diaSemana(d) - 1]}</span>
            <span className="text-[13px]">{Number(d.slice(8))}</span>
          </button>
        );
      })}
    </div>
  );
}
