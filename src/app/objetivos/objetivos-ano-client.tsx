'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useDados } from '@/components/use-dados';
import { Cabecalho, eur, fmt } from '@/components/formularios';
import { Anel, Cartao, Metrica, Vazio } from '@/components/ui';
import { IconeAlvo, IconeCheck, IconeRelogio, IconeTendencia } from '@/components/icones';
import { MODULOS } from '@/lib/types';
import type { Dados } from '@/lib/data/repo';
import { execucaoAnual, objetivosDoAno } from '@/lib/domain/execucao';
import type { EstadoExecucao } from '@/lib/domain/execucao';
import { estadoPlano } from '@/lib/domain/poupanca';
import { hojeISO } from '@/lib/hoje';

export interface LinhaExecucao {
  id: string;
  titulo: string;
  grupo: string;
  realizado: string;
  alvo: string;
  pct: number;
  esperadoPct: number;
  estado: EstadoExecucao;
}

const ESTADO: Record<EstadoExecucao, { texto: string; cor: string; fundo: string }> = {
  concluido: { texto: 'Concluído', cor: 'var(--verde)', fundo: 'var(--verde-fundo)' },
  adiantado: { texto: 'Adiantado', cor: 'var(--verde)', fundo: 'var(--verde-fundo)' },
  em_linha: { texto: 'Em linha', cor: 'var(--azul)', fundo: 'var(--azul-fundo)' },
  atrasado: { texto: 'Atrasado', cor: 'var(--laranja)', fundo: 'var(--laranja-fundo)' },
  por_iniciar: { texto: 'Por iniciar', cor: 'var(--muted)', fundo: 'var(--surface-2)' },
  sem_meta: { texto: 'Sem meta', cor: 'var(--muted)', fundo: 'var(--surface-2)' },
};

/** Ano mostrado por defeito: 2027, ou o ano atual a partir de 2027. */
export const anoObjetivos = (hoje: string) => Math.max(Number(hoje.slice(0, 4)), 2027);

/** Execução anual de todos os objetivos e planos de poupança de um ano. */
export function linhasExecucao(d: Dados, ano: number, hoje: string): LinhaExecucao[] {
  const objetivos = objetivosDoAno(d.goals, ano).map((g): LinhaExecucao => {
    const e = execucaoAnual(g, d.periods, d.entries, ano, hoje);
    const u = g.tipo === 'sim_nao' ? 'vezes' : g.unidade;
    return {
      id: g.id, titulo: g.titulo, grupo: g.modulo,
      realizado: fmt(e.realizado, 1), alvo: `${fmt(e.alvo, 1)}${u ? ` ${u}` : ''}`,
      pct: e.pct, esperadoPct: e.esperadoPct, estado: e.estado,
    };
  });
  const planos = d.planos
    .filter((p) => !p.arquivado_em && p.ano === ano)
    .map((p): LinhaExecucao => {
      const e = estadoPlano(p, d.movimentos, d.etfOperacoes, hoje);
      const pct = e.alvo > 0 ? (e.acumulado / e.alvo) * 100 : 0;
      const esperadoPct = e.alvo > 0 ? Math.min(100, (e.previstoAteHoje / e.alvo) * 100) : 0;
      const estado: EstadoExecucao =
        e.alvo <= 0 ? 'sem_meta' : e.acumulado >= e.alvo ? 'concluido' : e.previstoAteHoje <= 0 ? 'por_iniciar'
          : e.acumulado >= e.previstoAteHoje * 1.1 ? 'adiantado' : e.acumulado >= e.previstoAteHoje * 0.9 ? 'em_linha' : 'atrasado';
      return { id: p.id, titulo: `Poupança: ${p.nome}`, grupo: 'financas', realizado: eur(e.acumulado, true), alvo: eur(e.alvo, true), pct, esperadoPct, estado };
    });
  return [...objetivos, ...planos];
}

export const execucaoGlobal = (l: LinhaExecucao[]) => {
  const v = l.filter((x) => x.estado !== 'sem_meta');
  return v.length ? Math.round(v.reduce((s, x) => s + Math.min(100, x.pct), 0) / v.length) : null;
};

export function ObjetivosAnoClient() {
  const { dados, erro } = useDados();
  const hoje = dados ? hojeISO() : '';
  const [anoEscolhido, setAno] = useState<number | null>(null);
  const ano = anoEscolhido ?? (hoje ? anoObjetivos(hoje) : 2027);
  const linhas = useMemo(() => (dados && hoje ? linhasExecucao(dados, ano, hoje) : []), [dados, hoje, ano]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const global = execucaoGlobal(linhas);
  const conta = (...e: EstadoExecucao[]) => linhas.filter((l) => e.includes(l.estado)).length;
  const grupos = MODULOS.map((m) => ({ ...m, linhas: linhas.filter((l) => l.grupo === m.key) })).filter((g) => g.linhas.length > 0);
  const antesDoAno = hoje < `${ano}-01-01`;

  return (
    <div>
      <Cabecalho
        titulo={`Objetivos ${ano}`}
        sobre="Execução anual"
        acao={
          <div className="flex gap-1.5">
            <button type="button" aria-label="Ano anterior" onClick={() => setAno(ano - 1)} className="grid h-10 w-10 place-items-center rounded-full bg-[var(--card)] text-[22px] hover:bg-[var(--surface)]">‹</button>
            <button type="button" aria-label="Ano seguinte" onClick={() => setAno(ano + 1)} className="grid h-10 w-10 place-items-center rounded-full bg-[var(--card)] text-[22px] hover:bg-[var(--surface)]">›</button>
          </div>
        }
      />

      {linhas.length === 0 ? (
        <Cartao>
          <Vazio icone={<IconeAlvo tamanho={36} />} texto={`Ainda não há objetivos para ${ano}.`}>
            <Link href="/definicoes/objetivos" className="btn mt-3 inline-flex items-center">Criar objetivos</Link>
          </Vazio>
        </Cartao>
      ) : (
        <div className="flex flex-col gap-4">
          <Cartao>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <Anel percentagem={global ?? 0} tamanho={132} espessura={12} tom={global !== null && global >= 100 ? 'verde' : 'azul'}>
                <div className="text-center">
                  <div className="numero text-[30px] font-semibold leading-none">{global ?? '—'}{global !== null && '%'}</div>
                  <div className="mt-1 text-[12px] text-[var(--muted)]">execução</div>
                </div>
              </Anel>
              <div className="grid w-full flex-1 grid-cols-2 gap-2.5">
                <Metrica valor={String(linhas.length)} rotulo="Objetivos" icone={<IconeAlvo tamanho={26} />} />
                <Metrica valor={String(conta('concluido'))} rotulo="Concluídos" tom="verde" icone={<IconeCheck tamanho={26} />} />
                <Metrica valor={String(conta('em_linha', 'adiantado'))} rotulo="Em linha" tom="azul" icone={<IconeTendencia tamanho={26} />} />
                <Metrica valor={String(conta('atrasado'))} rotulo="Atrasados" tom={conta('atrasado') ? 'laranja' : 'neutro'} icone={<IconeRelogio tamanho={26} />} />
              </div>
            </div>
            <p className="subtitulo mt-4">
              {antesDoAno
                ? `O ano ainda não começou: a execução conta a partir de 1 de janeiro de ${ano}.`
                : 'Percentagem do alvo anual já cumprida. A marca na barra indica o que devia estar feito até hoje.'}
            </p>
          </Cartao>

          {grupos.map((g) => (
            <Cartao key={g.key} titulo={g.nome} subtitulo={`${g.linhas.length} ${g.linhas.length === 1 ? 'objetivo' : 'objetivos'} · média ${execucaoGlobal(g.linhas) ?? '—'}%`}>
              <ul className="flex flex-col gap-2.5">
                {g.linhas.map((l) => (
                  <LinhaObjetivo key={l.id} l={l} />
                ))}
              </ul>
            </Cartao>
          ))}

          <p className="subtitulo text-center">
            Para criar ou alterar metas, use{' '}
            <Link href="/definicoes/objetivos" className="text-[var(--azul)]">Definições › Objetivos</Link>.
          </p>
        </div>
      )}
    </div>
  );
}

function LinhaObjetivo({ l }: { l: LinhaExecucao }) {
  const e = ESTADO[l.estado];
  const largura = Math.min(100, l.pct);
  return (
    <li className="bloco px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[16px] font-medium">{l.titulo}</div>
          <div className="numero mt-0.5 truncate text-[13px] text-[var(--muted)]">
            {l.realizado} de {l.alvo}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="numero text-[20px] font-semibold leading-none" style={{ color: l.estado === 'concluido' ? 'var(--verde)' : 'var(--ink)' }}>
            {Math.round(l.pct)}%
          </div>
          <span className="tag mt-1.5 !px-2 !py-0.5 text-[11px]" style={{ color: e.cor, background: e.fundo }}>{e.texto}</span>
        </div>
      </div>
      <div className="relative mt-2.5">
        <div className="barra">
          <div style={{ width: `${largura}%`, background: e.cor === 'var(--muted)' ? 'var(--azul)' : e.cor }} />
        </div>
        {l.esperadoPct > 0 && l.esperadoPct < 100 && (
          <span
            className="absolute -top-[3px] h-[12px] w-[2px] rounded-full bg-[var(--ink)] opacity-70"
            style={{ left: `calc(${l.esperadoPct}% - 1px)` }}
            title={`Esperado até hoje: ${Math.round(l.esperadoPct)}%`}
            aria-label={`Esperado até hoje: ${Math.round(l.esperadoPct)}%`}
          />
        )}
      </div>
    </li>
  );
}

/** Cartão-resumo para o Dashboard. */
export function CartaoExecucaoAno({ dados, hoje }: { dados: Dados; hoje: string }) {
  const ano = anoObjetivos(hoje);
  const linhas = useMemo(() => linhasExecucao(dados, ano, hoje), [dados, ano, hoje]);
  if (linhas.length === 0) return null;
  const global = execucaoGlobal(linhas);
  const atrasados = linhas.filter((l) => l.estado === 'atrasado').length;
  const concluidos = linhas.filter((l) => l.estado === 'concluido').length;
  return (
    <Link href="/objetivos" className="block">
      <Cartao className="transition-colors hover:bg-[#2c2c2f]">
        <div className="flex items-center gap-4">
          <Anel percentagem={global ?? 0} tamanho={72} espessura={8} tom="azul">
            <span className="numero text-[16px] font-semibold">{global ?? '—'}{global !== null && '%'}</span>
          </Anel>
          <div className="min-w-0 flex-1">
            <h2 className="titulo-cartao">Objetivos {ano}</h2>
            <p className="subtitulo mt-0.5">
              {linhas.length} {linhas.length === 1 ? 'objetivo' : 'objetivos'} · {concluidos} {concluidos === 1 ? 'concluído' : 'concluídos'}
              {atrasados > 0 && <span className="text-[var(--laranja)]"> · {atrasados} {atrasados === 1 ? 'atrasado' : 'atrasados'}</span>}
            </p>
          </div>
          <span aria-hidden className="text-[22px] text-[var(--muted)]">›</span>
        </div>
      </Cartao>
    </Link>
  );
}
