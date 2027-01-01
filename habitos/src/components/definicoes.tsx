'use client';

import { useRef, useState } from 'react';
import { exportar, importar } from '@/lib/armazenamento';
import type { Estado } from '@/lib/tipos';
import { AvisoInstalar } from './aviso-instalar';
import { Cabecalho } from './cabecalho';
import { Folha } from './folha';
import type { Acoes } from './use-estado';

export function Definicoes({ acoes }: { acoes: Acoes }) {
  const ficheiro = useRef<HTMLInputElement>(null);
  const [aRepor, setARepor] = useState<Estado | null>(null);
  const [mensagem, setMensagem] = useState<{ texto: string; erro?: boolean } | null>(null);

  const descarregar = async () => {
    setMensagem(null);
    const f = new File([exportar(acoes.estado)], `habitos-${acoes.hoje}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f] });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        // Partilha recusada: segue para a transferência.
      }
    }
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const escolher = async (f: File | undefined) => {
    if (!f) return;
    setMensagem(null);
    try {
      setARepor(importar(await f.text()));
    } catch (e) {
      setMensagem({ texto: e instanceof Error ? e.message : 'Não foi possível ler o ficheiro.', erro: true });
    }
  };

  return (
    <div className="px-[14px]">
      <Cabecalho titulo="Definições" />
      <AvisoInstalar />
      <section className="rounded-[13px] bg-[var(--cartao)] p-4">
        <h2 className="text-[17px] font-semibold">Cópia de segurança</h2>
        <p className="mb-4 mt-2 text-[15px] leading-snug text-[var(--suave)]">
          {process.env.NEXT_PUBLIC_HTML
            ? 'Os dados estão só neste navegador. Se limpar os dados do navegador, perde-os: guarde uma cópia de vez em quando.'
            : 'Os dados estão só neste telemóvel. Se apagar a app, apaga também os dados: guarde uma cópia de vez em quando.'}
        </p>
        <button type="button" className="botao mb-2 w-full" onClick={descarregar}>Descarregar cópia</button>
        <button type="button" className="botao-sec w-full" onClick={() => ficheiro.current?.click()}>Repor a partir de cópia</button>
        <input ref={ficheiro} type="file" accept=".json,application/json" hidden onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ''; }} />
        {mensagem && <p role="status" className={`mt-3 text-[15px] ${mensagem.erro ? 'text-[var(--vermelho)]' : ''}`}>{mensagem.texto}</p>}
      </section>

      {aRepor && (
        <Folha titulo="Repor cópia?" aoFechar={() => setARepor(null)}>
          <p className="mb-5 text-[15px] text-[var(--suave)]">Isto substitui todos os dados atuais. A cópia tem {aRepor.habitos.length} {aRepor.habitos.length === 1 ? 'hábito' : 'hábitos'}.</p>
          <button type="button" className="botao mb-2 w-full" onClick={() => { if (acoes.substituir(aRepor)) setMensagem({ texto: 'Cópia reposta.' }); setARepor(null); }}>Repor</button>
          <button type="button" className="botao-sec w-full" onClick={() => setARepor(null)}>Cancelar</button>
        </Folha>
      )}
    </div>
  );
}
