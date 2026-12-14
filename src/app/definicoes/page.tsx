import Link from 'next/link';
import { DefinicoesClient } from './definicoes-client';
import { DadosClient } from './dados-client';

export const metadata = { title: 'Definições' };

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="titulo-ecra">Definições</h1>
      <Link href="/definicoes/objetivos" className="cartao flex min-h-14 items-center justify-between p-5 transition-colors hover:bg-[var(--surface)]">
        <div>
          <div className="font-semibold">Objetivos e metas</div>
          <div className="text-sm text-[var(--muted)]">Criar, editar, arquivar e alterar metas por período</div>
        </div>
        <span aria-hidden>›</span>
      </Link>
      <DefinicoesClient />
      <DadosClient />
    </div>
  );
}
