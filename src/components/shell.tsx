'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MODO_LOCAL } from '@/lib/data';
import { EntrarGate } from './entrar-gate';
import {
  IconeAviao,
  IconeCalendario,
  IconeCoracao,
  IconeDefinicoes,
  IconeEstrela,
  IconeEuro,
  IconeFechar,
  IconeGrafico,
  IconeInicio,
  IconeLivro,
  IconeMais,
  IconePasta,
  IconeSeta,
} from './icones';

type Item = { href: string; label: string; curto: string; Icone: (p: { className?: string; tamanho?: number }) => React.ReactElement };

const NAV: Item[] = [
  { href: '/', label: 'Dashboard', curto: 'Início', Icone: IconeInicio },
  { href: '/financas', label: 'Finanças pessoais', curto: 'Finanças', Icone: IconeEuro },
  { href: '/saude', label: 'Saúde e hábitos', curto: 'Saúde', Icone: IconeCoracao },
  { href: '/planeador', label: 'Planeador', curto: 'Planeador', Icone: IconeCalendario },
  { href: '/desenvolvimento', label: 'Desenvolvimento profissional', curto: 'Carreira', Icone: IconePasta },
  { href: '/formacao', label: 'Formação e aprendizagem', curto: 'Formação', Icone: IconeLivro },
  { href: '/viagens', label: 'Viagens e experiências', curto: 'Viagens', Icone: IconeAviao },
  { href: '/projetos', label: 'Hobbies e projetos', curto: 'Projetos', Icone: IconeEstrela },
  { href: '/estatisticas', label: 'Estatísticas e relatórios', curto: 'Estatísticas', Icone: IconeGrafico },
  { href: '/definicoes', label: 'Definições', curto: 'Definições', Icone: IconeDefinicoes },
];

/** No iPhone, a barra inferior mostra os 4 primeiros; os restantes ficam em "Mais". */
const PRINCIPAIS = NAV.slice(0, 4);
const RESTANTES = NAV.slice(4);

const estaAtivo = (href: string, path: string) => (href === '/' ? path === '/' : path.startsWith(href));

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [maisAberto, setMaisAberto] = useState(false);

  useEffect(() => setMaisAberto(false), [path]);

  if (path === '/entrar') return <main className="min-h-screen p-4">{children}</main>;

  const maisAtivo = RESTANTES.some((i) => estaAtivo(i.href, path));

  return (
    <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 md:grid-cols-[248px_minmax(0,1fr)] md:gap-6 md:p-5 print:block print:p-0">
      {/* Barra lateral: iPad e computador */}
      <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] flex-col rounded-[28px] bg-[#19191b] p-3 md:flex">
        <div className="flex items-center gap-3 px-3 pb-5 pt-3">
          <div className="grid h-9 w-9 place-items-center rounded-[11px] bg-[var(--azul)] text-[15px] font-bold text-white">M</div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">Metas 2027</div>
            <div className="text-xs text-[var(--muted)]">Gestão pessoal</div>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5 overflow-y-auto">
          {NAV.map(({ href, label, Icone }) => {
            const ativo = estaAtivo(href, path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2 text-[15px] transition-colors ${
                  ativo ? 'bg-[var(--surface-2)] font-medium text-white' : 'text-[var(--muted)] hover:bg-white/[0.04] hover:text-[var(--ink)]'
                }`}
              >
                <Icone tamanho={20} className={ativo ? 'text-[var(--azul)]' : 'opacity-70'} />
                <span className="leading-tight">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-3 pt-4 text-xs text-[var(--muted-2)]">
          {MODO_LOCAL ? 'Modo local: dados só neste navegador' : 'Dados protegidos na sua conta'}
        </div>
      </aside>

      <main className="min-w-0 px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-4 md:px-0 md:pb-10 md:pt-1">
        {MODO_LOCAL && (
          <div data-banner-local className="mb-4 rounded-[16px] bg-[var(--laranja-fundo)] px-4 py-2.5 text-[13px] text-[var(--laranja)]">
            <strong className="font-semibold">Modo local.</strong> Os dados ficam só neste navegador.
          </div>
        )}
        <EntrarGate>{children}</EntrarGate>
      </main>

      {/* Barra de separadores: iPhone */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.06] bg-[#1c1c1e]/85 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Navegação principal"
      >
        <div className="mx-auto flex max-w-lg">
          {PRINCIPAIS.map(({ href, curto, Icone }) => {
            const ativo = estaAtivo(href, path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={ativo ? 'page' : undefined}
                className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${ativo ? 'text-[var(--azul)]' : 'text-[var(--muted)]'}`}
              >
                <Icone tamanho={24} />
                {curto}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMaisAberto(true)}
            className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${maisAtivo ? 'text-[var(--azul)]' : 'text-[var(--muted)]'}`}
          >
            <IconeMais tamanho={24} />
            Mais
          </button>
        </div>
      </nav>

      {/* Folha "Mais": iPhone */}
      {maisAberto && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mais módulos">
          <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/60" onClick={() => setMaisAberto(false)} />
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-[#1c1c1e] px-4 pt-3"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="titulo-cartao">Mais</h2>
              <button type="button" onClick={() => setMaisAberto(false)} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface)] text-[var(--muted)]" aria-label="Fechar">
                <IconeFechar tamanho={18} />
              </button>
            </div>
            <ul className="overflow-hidden rounded-[20px] bg-[var(--card)]">
              {RESTANTES.map(({ href, label, Icone }, i) => (
                <li key={href} className={i > 0 ? 'border-t border-white/[0.06]' : ''}>
                  <Link href={href} className="flex min-h-[52px] items-center gap-3 px-4 text-[16px]">
                    <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[var(--surface-2)] text-[var(--azul)]">
                      <Icone tamanho={18} />
                    </span>
                    <span className="flex-1">{label}</span>
                    <IconeSeta tamanho={16} className="text-[var(--muted-2)]" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
