'use client';

import type { ReactNode } from 'react';

export function Campo({ rotulo, children, id }: { rotulo: string; children: ReactNode; id?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="etiqueta">{rotulo}</label>
      {children}
    </div>
  );
}

export function Erro({ texto }: { texto: string | null }) {
  return texto ? <p className="erro" role="alert">{texto}</p> : null;
}
