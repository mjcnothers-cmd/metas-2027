'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Simbolo } from './icones';

/** Folha que sobe do fundo do ecrã. Montar só quando estiver aberta. */
export function Folha({ titulo, aoFechar, fixa = false, children }: { titulo: string; /** Não fecha ao tocar fora, para não perder o que foi escrito. */ fixa?: boolean; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => { if (!fixa && e.target === ref.current) aoFechar(); }}
      className="mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[24px] bg-[var(--lista)] text-[var(--texto)] backdrop:bg-black/60"
    >
      <div className="px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between bg-[var(--lista)] px-4 py-2">
          <h2 className="min-w-0 break-words text-[19px] font-semibold">{titulo}</h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="grid h-11 w-11 shrink-0 place-items-center text-[var(--suave)]"><Simbolo nome="fechar" tamanho={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
