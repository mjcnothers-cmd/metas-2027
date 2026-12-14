import Link from 'next/link';
import { DefinicoesClient } from './definicoes-client';

export const metadata = { title: 'Definições' };

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Definições</h1>
      <Link href="/definicoes/objetivos" className="glass flex items-center justify-between p-5 hover:border-[#1f8bd6]/60">
        <div>
          <div className="font-semibold">Objetivos e metas</div>
          <div className="text-sm text-[var(--muted)]">Criar, editar, arquivar e alterar metas por período</div>
        </div>
        <span aria-hidden>›</span>
      </Link>
      <DefinicoesClient />
    </div>
  );
}
