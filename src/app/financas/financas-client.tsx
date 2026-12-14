'use client';

import { useMemo, useState } from 'react';
import { useDados } from '@/components/use-dados';
import { Aviso, Cabecalho, useExecutar } from '@/components/formularios';
import { Segmentado } from '@/components/ui';
import { hojeISO } from '@/lib/hoje';
import type { Dados } from '@/lib/data/repo';
import { ResumoFinancas } from './resumo';
import { SeparadorEtf } from './etf';
import { SeparadorContas } from './contas';
import { SeparadorMovimentos } from './movimentos';
import { SeparadorPlano } from './plano';

export type Separador = 'resumo' | 'etf' | 'contas' | 'movimentos' | 'plano';

export interface Contexto {
  dados: Dados;
  hoje: string;
  ocupado: string | null;
  executar: (chave: string, acao: () => Promise<void>) => Promise<boolean>;
  irPara: (s: Separador) => void;
}

export function FinancasClient() {
  const { dados, erro, recarregar } = useDados();
  const { ocupado, aviso, executar } = useExecutar(recarregar);
  const [separador, setSeparador] = useState<Separador>('resumo');
  const hoje = dados ? hojeISO() : '';

  const ctx: Contexto | null = useMemo(
    () => (dados && hoje ? { dados, hoje, ocupado, executar, irPara: setSeparador } : null),
    [dados, hoje, ocupado, executar],
  );

  if (erro) return <p className="erro">{erro}</p>;
  if (!ctx) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  return (
    <div>
      <Cabecalho titulo="Finanças" sobre="Património, ETF e poupança" />
      <Aviso texto={aviso} />
      <div className="-mx-1 mb-5 overflow-x-auto px-1 pb-1">
        <div className="min-w-[440px]">
          <Segmentado
            rotulo="Separador"
            opcoes={[
              { valor: 'resumo', rotulo: 'Resumo' },
              { valor: 'etf', rotulo: 'ETF' },
              { valor: 'contas', rotulo: 'Contas' },
              { valor: 'movimentos', rotulo: 'Movimentos' },
              { valor: 'plano', rotulo: 'Plano' },
            ]}
            valor={separador}
            onChange={setSeparador}
          />
        </div>
      </div>
      {separador === 'resumo' && <ResumoFinancas ctx={ctx} />}
      {separador === 'etf' && <SeparadorEtf ctx={ctx} />}
      {separador === 'contas' && <SeparadorContas ctx={ctx} />}
      {separador === 'movimentos' && <SeparadorMovimentos ctx={ctx} />}
      {separador === 'plano' && <SeparadorPlano ctx={ctx} />}
    </div>
  );
}
