'use client';

import { useEffect, useState } from 'react';
import type { Habito } from '@/lib/tipos';
import { Barra, type Separador } from './barra';
import { Definicoes } from './definicoes';
import { Estatisticas } from './estatisticas';
import { Formulario } from './formulario';
import { Habitos } from './habitos';
import { Hoje } from './hoje';
import { Simbolo } from './icones';
import { useEstado } from './use-estado';

export function App() {
  const acoes = useEstado();
  const [separador, setSeparador] = useState<Separador>('hoje');
  const [formulario, setFormulario] = useState<{ habito?: Habito } | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_HTML && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);

  const ir = (s: Separador) => {
    setSeparador(s);
    window.scrollTo(0, 0);
  };
  const criar = () => setFormulario({});
  const editar = (habito: Habito) => setFormulario({ habito });

  return (
    <div className="mx-auto min-h-dvh max-w-[430px] pb-[calc(110px+env(safe-area-inset-bottom))] bg-[var(--lista)]">
      <div className={`h-[env(safe-area-inset-top)] ${separador === 'hoje' ? 'bg-[var(--fundo)]' : ''}`} />
      {acoes.erro && (
        <div role="alert" className="sticky top-[env(safe-area-inset-top)] z-30 flex items-center gap-2 bg-[var(--vermelho)] py-1 pl-4 pr-1 text-[14px] font-medium text-[#1a1a1a]">
          <span className="flex-1">{acoes.erro}</span>
          <button type="button" aria-label="Fechar aviso" onClick={acoes.limparErro} className="grid h-11 w-11 place-items-center"><Simbolo nome="fechar" tamanho={18} /></button>
        </div>
      )}
      <main>
        {separador === 'hoje' && <Hoje acoes={acoes} ir={ir} criar={criar} editar={editar} />}
        {separador === 'habitos' && <Habitos acoes={acoes} criar={criar} editar={editar} />}
        {separador === 'estatisticas' && <Estatisticas acoes={acoes} />}
        {separador === 'definicoes' && <Definicoes acoes={acoes} />}
      </main>
      <Barra ativo={separador} mudar={ir} criar={criar} />
      {formulario && <Formulario habito={formulario.habito} hoje={acoes.hoje} aoGuardar={acoes.guardarHabito} aoFechar={() => setFormulario(null)} />}
    </div>
  );
}
