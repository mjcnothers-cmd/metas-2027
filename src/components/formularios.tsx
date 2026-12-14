'use client';

import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';

/** Converte texto com vírgula ou ponto decimal; vazio dá NaN. */
export const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(/\s/g, '').replace(',', '.')));

const fEur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const fEur0 = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export const eur = (n: number, inteiro = false) => (inteiro ? fEur0 : fEur).format(n);
export const eurCurto = (n: number) =>
  Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} mil €` : `${Math.round(n)} €`;
export const fmt = (n: number, casas = 2) => n.toLocaleString('pt-PT', { maximumFractionDigits: casas });
export const pct = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : ''}${n.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}%`);
export const dataCurta = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
export const dataLonga = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });
export const nomeMes = (mes: string, formato: 'short' | 'long' = 'short') =>
  new Date(`${mes}-15T12:00:00`).toLocaleDateString('pt-PT', { month: formato }).replace('.', '');

/** Executa uma ação, recarrega os dados e guarda o erro para mostrar. */
export function useExecutar(recarregar: () => Promise<void>) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const executar = useCallback(
    async (chave: string, acao: () => Promise<void>) => {
      setOcupado(chave);
      setAviso(null);
      try {
        await acao();
        await recarregar();
        return true;
      } catch (e) {
        setAviso(e instanceof Error ? e.message : 'Não foi possível guardar.');
        return false;
      } finally {
        setOcupado(null);
      }
    },
    [recarregar],
  );
  return { ocupado, aviso, setAviso, executar };
}

export function Aviso({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p className="erro mb-4 rounded-[14px] bg-[rgba(242,103,95,0.12)] px-4 py-2.5" role="alert">
      {texto}
    </p>
  );
}

export function Cabecalho({ titulo, sobre, acao }: { titulo: string; sobre?: string; acao?: ReactNode }) {
  return (
    <header className="mb-5">
      {sobre && <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">{sobre}</p>}
      <div className="mt-1 flex items-center justify-between gap-3">
        <h1 className="titulo-ecra">{titulo}</h1>
        {acao}
      </div>
    </header>
  );
}

export function BotaoTopo({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="btn shrink-0 !min-h-[40px] !rounded-full !px-4 !py-2 text-[15px]" onClick={onClick}>
      {children}
    </button>
  );
}

export function Rotulo({ texto, children, dica }: { texto: string; children: ReactNode; dica?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="etiqueta">{texto}</span>
      {children}
      {dica && <span className="text-[12px] text-[var(--muted-2)]">{dica}</span>}
    </label>
  );
}

export function Formulario({ children, erro, ocupado, textoBotao, onSubmeter }: {
  children: ReactNode;
  erro: string | null;
  ocupado: boolean;
  textoBotao: string;
  onSubmeter: () => void;
}) {
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmeter();
      }}
      noValidate
    >
      {children}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button type="submit" className="btn w-full" disabled={ocupado}>
        {ocupado ? 'A guardar…' : textoBotao}
      </button>
    </form>
  );
}

/** Linha de lista com toque (abre detalhe). */
export function Linha({ children, onClick, rotulo }: { children: ReactNode; onClick?: () => void; rotulo?: string }) {
  if (!onClick) return <li className="bloco flex items-center gap-3 px-3.5 py-3">{children}</li>;
  return (
    <li>
      <button type="button" onClick={onClick} aria-label={rotulo} className="bloco flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--surface-2)]">
        {children}
      </button>
    </li>
  );
}

export function Valor({ valor, tom }: { valor: number; tom?: 'auto' }) {
  const cor = tom === 'auto' ? (valor > 0 ? 'var(--verde)' : valor < 0 ? 'var(--vermelho)' : 'var(--muted)') : undefined;
  return (
    <span className="numero" style={{ color: cor }}>
      {tom === 'auto' && valor > 0 ? '+' : ''}
      {eur(valor)}
    </span>
  );
}
