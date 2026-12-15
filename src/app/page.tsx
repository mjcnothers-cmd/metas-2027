'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useDados } from '@/components/use-dados';
import { PainelDia } from '@/components/painel-dia';
import { CartaoExecucaoAno } from './objetivos/objetivos-ano-client';
import { MODULOS, FREQUENCIAS } from '@/lib/types';
import type { Goal } from '@/lib/types';
import { progresso, proximosDoPrazo, registosEfetivos, sequencia, periodoAtivo } from '@/lib/domain/goals';
import { addDays, diffDays, startOfWeek } from '@/lib/domain/dates';
import { hojeISO } from '@/lib/hoje';
import { Anel, CalendarioAtividade, Cartao, GraficoBarras, GraficoLinha, Metrica, Segmentado, Vazio } from '@/components/ui';
import type { Tom } from '@/components/ui';
import { IconeAlvo, IconeCalendario, IconeChama, IconeCheck, IconeGrafico, IconeRelogio, IconeTendencia } from '@/components/icones';

const CURTO: Record<string, string> = {
  saude: 'Saúde',
  financas: 'Finanças',
  formacao: 'Formação',
  viagens: 'Viagens',
  projetos: 'Projetos',
};
const TOM_MODULO: Record<string, Tom> = {
  saude: 'verde',
  financas: 'azul',
  formacao: 'laranja',
  viagens: 'azul',
  projetos: 'roxo',
};

const diaCurto = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }).replace('.', '');
const freqTexto = (f?: string) => FREQUENCIAS.find((x) => x.value === f)?.label.split(' ')[0].toLowerCase() ?? '';
const fmt = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 2 });

export default function Dashboard() {
  const { dados, erro, recarregar } = useDados();
  const [filtro, setFiltro] = useState<string>('todos');
  // A data só é lida no navegador, depois de os dados carregarem (nunca durante a pré-renderização).
  const hoje = dados ? hojeISO() : '';

  const vista = useMemo(() => {
    if (!dados || !hoje) return null;
    const ativos = dados.goals.filter((g) => !g.arquivado_em);
    const modulosPresentes = MODULOS.filter((m) => ativos.some((g) => g.modulo === m.key));
    const goals = filtro === 'todos' ? ativos : ativos.filter((g) => g.modulo === filtro);
    const ids = new Set(goals.map((g) => g.id));
    const entries = registosEfetivos(dados.entries).filter((e) => ids.has(e.goal_id));

    const linhas = goals.map((g) => {
      const p = progresso(g, dados.periods.filter((x) => x.goal_id === g.id), dados.entries.filter((e) => e.goal_id === g.id), hoje);
      const periodo = periodoAtivo(dados.periods, g.id, hoje);
      return { goal: g, p, freq: periodo?.frequencia };
    });
    const comPeriodo = linhas.filter((l) => !l.p.semPeriodo);
    const media = comPeriodo.length ? Math.round(comPeriodo.reduce((s, l) => s + l.p.percentagem, 0) / comPeriodo.length) : null;
    const concluidos = linhas.filter((l) => l.p.cumprido).length;
    const proximos = proximosDoPrazo(goals, dados.periods, hoje, 60);

    // atividade
    const contagens = new Map<string, number>();
    for (const e of entries) contagens.set(e.data, (contagens.get(e.data) ?? 0) + 1);
    const diasPositivos = new Set(entries.filter((e) => e.valor > 0).map((e) => e.data));
    const seq = sequencia(diasPositivos, hoje);
    const inicio90 = addDays(hoje, -89);
    const dias90 = [...contagens.keys()].filter((d) => d >= inicio90 && d <= hoje).length;

    // evolução: registos por dia nos últimos 30 dias, suavizados com média móvel de 7 dias
    const porDia = (d: string) => contagens.get(d) ?? 0;
    const evolucao = Array.from({ length: 30 }, (_, i) => {
      const d = addDays(hoje, i - 29);
      const janela7 = Array.from({ length: 7 }, (_, k) => porDia(addDays(d, -k)));
      return { rotulo: diaCurto(d), valor: janela7.reduce((s, v) => s + v, 0) / 7 };
    });
    const total30 = Array.from({ length: 30 }, (_, i) => porDia(addDays(hoje, i - 29))).reduce((s, v) => s + v, 0);

    // registos por semana: últimas 8 semanas
    const semanaAtual = startOfWeek(hoje);
    const semanas = Array.from({ length: 8 }, (_, i) => {
      const ini = addDays(semanaAtual, (i - 7) * 7);
      const fim = addDays(ini, 6);
      const valor = entries.filter((e) => e.data >= ini && e.data <= fim).length;
      return { rotulo: i === 7 ? 'Esta' : diaCurto(ini), valor };
    });

    return { ativos, modulosPresentes, goals, linhas, media, concluidos, proximos, contagens, seq, dias90, evolucao, total30, semanas };
  }, [dados, filtro, hoje]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados || !vista) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const data = new Date(`${hoje}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });

  const cabecalho = (
    <header className="mb-5">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">{data}</p>
      <h1 className="titulo-ecra mt-1">Dashboard</h1>
    </header>
  );

  if (vista.ativos.length === 0) {
    return (
      <div>
        {cabecalho}
        <div className="mb-4">
          <PainelDia dados={dados} hoje={hoje} recarregar={recarregar} />
        </div>
        <Cartao>
          <Vazio icone={<IconeAlvo tamanho={36} />} texto="Ainda não há objetivos. Comece por criar os seus objetivos para 2027.">
            <Link href="/definicoes/objetivos" className="btn mt-3 inline-flex items-center">
              Criar objetivos
            </Link>
          </Vazio>
        </Cartao>
      </div>
    );
  }

  const opcoes = [{ valor: 'todos', rotulo: 'Todos' }, ...vista.modulosPresentes.map((m) => ({ valor: m.key, rotulo: CURTO[m.key] ?? m.nome }))];
  const nomeFiltro = filtro === 'todos' ? 'todas as áreas' : (MODULOS.find((m) => m.key === filtro)?.nome ?? '').toLowerCase();

  return (
    <div>
      {cabecalho}

      {opcoes.length > 2 && (
        <div className="mb-5">
          <Segmentado rotulo="Filtrar por área" opcoes={opcoes} valor={filtro} onChange={setFiltro} />
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Resumo */}
        <Cartao titulo="Resumo" subtitulo={`Janela atual de cada objetivo, em ${nomeFiltro}`}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metrica valor={String(vista.goals.length)} rotulo="Objetivos" detalhe="ativos" icone={<IconeAlvo tamanho={34} />} />
            <Metrica valor={String(vista.concluidos)} rotulo="Concluídos" detalhe="nesta janela" tom="verde" icone={<IconeCheck tamanho={34} />} />
            <Metrica valor={vista.media === null ? '—' : `${vista.media}%`} rotulo="Progresso médio" detalhe="janela atual" tom="azul" icone={<IconeTendencia tamanho={34} />} />
            <Metrica valor={String(vista.proximos.length)} rotulo="Prazos" detalhe="próximos 60 dias" tom="laranja" icone={<IconeRelogio tamanho={34} />} />
          </div>
        </Cartao>

        <CartaoExecucaoAno dados={dados} hoje={hoje} />

        <PainelDia dados={dados} hoje={hoje} recarregar={recarregar} />

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Atividade */}
          <Cartao titulo="Atividade" subtitulo="Dias com registos">
            <CalendarioAtividade contagens={vista.contagens} hoje={hoje} />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="bloco flex items-center gap-3 p-3.5">
                <span className="text-[var(--laranja)] opacity-80"><IconeChama tamanho={22} /></span>
                <div>
                  <div className="numero text-[22px] font-semibold leading-none">{vista.seq}</div>
                  <div className="etiqueta mt-1">{vista.seq === 1 ? 'dia seguido' : 'dias seguidos'}</div>
                </div>
              </div>
              <div className="bloco flex items-center gap-3 p-3.5">
                <span className="text-[var(--azul)] opacity-80"><IconeCalendario tamanho={22} /></span>
                <div>
                  <div className="numero text-[22px] font-semibold leading-none">
                    {vista.dias90}
                    <span className="text-[15px] font-medium text-[var(--muted)]">/90</span>
                  </div>
                  <div className="etiqueta mt-1">dias ativos</div>
                </div>
              </div>
            </div>
          </Cartao>

          {/* Evolução */}
          <Cartao
            titulo="Evolução"
            subtitulo="Registos por dia (média de 7 dias), últimos 30 dias"
            acao={vista.total30 > 0 ? <span className="tag">{vista.total30} registos</span> : undefined}
            className="flex flex-col"
          >
            {vista.total30 > 0 ? (
              <GraficoLinha pontos={vista.evolucao} tom="azul" decimais={1} className="flex-1" />
            ) : (
              <Vazio icone={<IconeGrafico tamanho={32} />} texto="Ainda não há registos nos últimos 30 dias." />
            )}
          </Cartao>

          {/* Objetivos */}
          <Cartao titulo="Objetivos" subtitulo="Progresso na janela atual">
            <ul className="flex flex-col gap-2">
              {vista.linhas.map(({ goal, p, freq }) => (
                <LinhaObjetivo key={goal.id} goal={goal} percentagem={p.percentagem} realizado={p.realizado} alvo={p.alvo} semPeriodo={p.semPeriodo} cumprido={p.cumprido} freq={freq} />
              ))}
            </ul>
          </Cartao>

          <div className="flex flex-col gap-4">
            {/* Registos por semana */}
            <Cartao titulo="Por semana" subtitulo="Registos nas últimas 8 semanas">
              {vista.semanas.some((s) => s.valor > 0) ? (
                <GraficoBarras pontos={vista.semanas} tom="roxo" />
              ) : (
                <Vazio icone={<IconeGrafico tamanho={32} />} texto="Sem registos nas últimas 8 semanas." />
              )}
            </Cartao>

            {/* Próximos prazos */}
            <Cartao titulo="Próximos prazos" subtitulo="Nos próximos 60 dias">
              {vista.proximos.length === 0 ? (
                <Vazio icone={<IconeRelogio tamanho={30} />} texto="Nenhum prazo nos próximos 60 dias." />
              ) : (
                <ul className="flex flex-col gap-2">
                  {vista.proximos.map((g) => {
                    const faltam = g.data_fim ? diffDays(hoje, g.data_fim) : null;
                    return (
                      <li key={g.id} className="bloco flex items-center justify-between gap-3 px-4 py-3">
                        <span className="truncate text-[15px]">{g.titulo}</span>
                        <span className="tag shrink-0" style={{ background: 'var(--laranja-fundo)', color: 'var(--laranja)' }}>
                          {faltam === null ? '—' : faltam === 0 ? 'hoje' : `${faltam} ${faltam === 1 ? 'dia' : 'dias'}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Cartao>
          </div>
        </div>
      </div>
    </div>
  );
}

function LinhaObjetivo({
  goal,
  percentagem,
  realizado,
  alvo,
  semPeriodo,
  cumprido,
  freq,
}: {
  goal: Goal;
  percentagem: number;
  realizado: number;
  alvo: number;
  semPeriodo: boolean;
  cumprido: boolean;
  freq?: string;
}) {
  const tom: Tom = cumprido ? 'verde' : TOM_MODULO[goal.modulo] ?? 'azul';
  return (
    <li className="bloco flex items-center gap-3.5 px-3.5 py-3">
      <Anel percentagem={semPeriodo ? 0 : percentagem} tamanho={46} espessura={5} tom={tom}>
        <span className="numero text-[11px] font-semibold">{semPeriodo ? '—' : `${Math.round(percentagem)}%`}</span>
      </Anel>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">{goal.titulo}</div>
        <div className="etiqueta mt-0.5 truncate">
          {CURTO[goal.modulo] ?? goal.modulo}
          {freq ? ` · ${freqTexto(freq)}` : ''}
        </div>
      </div>
      <div className="numero shrink-0 text-right text-[14px] text-[var(--muted)]">
        {semPeriodo ? 'sem período' : `${fmt(realizado)}/${fmt(alvo)}`}
        {!semPeriodo && goal.unidade && <div className="text-[11px] text-[var(--muted-2)]">{goal.unidade}</div>}
      </div>
    </li>
  );
}
