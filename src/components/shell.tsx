'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MODO_LOCAL } from '@/lib/data';
import { EntrarGate } from './entrar-gate';

const NAV = [
  { href: '/', label: 'Dashboard', icon: '◎' },
  { href: '/financas', label: 'Finanças pessoais', icon: '€' },
  { href: '/saude', label: 'Saúde e hábitos', icon: '↻' },
  { href: '/desenvolvimento', label: 'Desenvolvimento profissional', icon: '▮' },
  { href: '/formacao', label: 'Formação e aprendizagem', icon: '✎' },
  { href: '/planeador', label: 'Planeador', icon: '▦' },
  { href: '/viagens', label: 'Viagens e experiências', icon: '✈' },
  { href: '/projetos', label: 'Hobbies e projetos', icon: '⚒' },
  { href: '/estatisticas', label: 'Estatísticas e relatórios', icon: '≡' },
  { href: '/definicoes', label: 'Definições', icon: '⚙' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === '/entrar') return <main className="min-h-screen p-4">{children}</main>;
  return (
    <div className="mx-auto grid min-h-screen max-w-[1400px] grid-cols-1 gap-4 p-3 md:grid-cols-[220px_minmax(0,1fr)] md:p-4">
      <aside className="glass sticky top-4 flex h-fit flex-col gap-1 p-3 md:h-[calc(100vh-2rem)] bg-[#19181d]">
        <div className="flex items-center gap-3 px-2 pb-4 pt-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f8bd6] font-bold text-white">M</div>
          <div>
            <div className="font-semibold">Metas 2027</div>
            <div className="text-xs text-[var(--muted)]">Gestão pessoal</div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
          {NAV.map((item) => {
            const ativo = item.href === '/' ? path === '/' : path.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={ativo ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all ${
                  ativo
                    ? 'bg-white/[0.06] text-white shadow-[inset_3px_0_0_#1f8bd6]'
                    : 'text-[var(--muted)] hover:bg-white/[0.04] hover:text-[var(--ink)]'
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                <span className="leading-tight">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto hidden px-2 pt-4 text-xs text-[var(--muted)] md:block">
          {MODO_LOCAL ? 'Modo local de demonstração' : 'Dados protegidos na sua conta'}
        </div>
      </aside>
      <main className="min-w-0">
        {MODO_LOCAL && (
          <div className="glass mb-4 px-4 py-2 text-sm text-[var(--muted)]">
            <strong className="text-[var(--ink)]">Modo local de demonstração.</strong> Os dados ficam só neste navegador. Para dados protegidos na sua conta, configure o Supabase (ver README).
          </div>
        )}
        <EntrarGate>{children}</EntrarGate>
      </main>
    </div>
  );
}
