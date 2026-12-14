'use client';

import { useMemo, useState } from 'react';
import { useDados } from '@/components/use-dados';
import { Cabecalho, eur, eurCurto, nomeMes } from '@/components/formularios';
import { Anel, Cartao, GraficoBarras, GraficoLinha, Metrica, Segmentado } from '@/components/ui';
import { IconeGrafico } from '@/components/icones';
import { MODULOS } from '@/lib/types';
import type { Dados } from '@/lib/data/repo';
import { addDays, endOfMonth, startOfWeek } from '@/lib/domain/dates';
import { totais } from '@/lib/domain/finance';
import { progresso, registosEfetivos } from '@/lib/domain/goals';
import { operacoesEfetivas } from '@/lib/domain/etf';
import { evolucaoPatrimonio, mesesEntre, patrimonioTotal } from '@/lib/domain/poupanca';
import { ocorrencias } from '@/lib/domain/tarefas';
import { csv, descarregar } from '@/lib/domain/exportar';
import { hojeISO } from '@/lib/hoje';

type Periodo = '3' | '6' | '12';

export function EstatisticasClient() {
  const { dados, erro } = useDados();
  const [periodo, setPeriodo] = useState<Periodo>('6');
  const hoje = dados ? hojeISO() : '';

  const s = useMemo(() => (dados && hoje ? calcular(dados, hoje, Number(periodo)) : null), [dados, hoje, periodo]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados || !s) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const semDados = s.semFinancas && s.objetivos.length === 0 && s.tarefasSemana.every((x) => x.valor === 0);

  return (
    <div>
      <Cabecalho
        titulo="Estatísticas"
        sobre="Análise e relatórios"
        acao={
          <button type="button" className="btn-ghost no-print !min-h-[40px] !rounded-full !px-4 !py-2 text-[15px]" onClick={() => window.print()}>
            Imprimir / PDF
          </button>
        }
      />
      <div className="no-print mb-5">
        <Segmentado
          rotulo="Período"
          opcoes={[
            { valor: '3', rotulo: '3 meses' },
            { valor: '6', rotulo: '6 meses' },
            { valor: '12', rotulo: '12 meses' },
          ]}
          valor={periodo}
          onChange={setPeriodo}
        />
      </div>

      {semDados ? (
        <Cartao>
          <div className="flex flex-col items-center gap-2 py-8 text-center text-[var(--muted)]">
            <IconeGrafico tamanho={36} />
            <p>Ainda não há dados suficientes. As estatísticas aparecem à medida que regista hábitos, finanças e tarefas.</p>
          </div>
        </Cartao>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-4">
            <Metrica valor={eur(s.patrimonio, true)} rotulo="Património líquido" tom="azul" />
            <Metrica valor={eur(s.poupado, true)} rotulo="Receitas − despesas" detalhe={`${periodo} meses`} tom={s.poupado >= 0 ? 'verde' : 'laranja'} />
            <Metrica valor={eur(s.investido, true)} rotulo="Aplicado em ETF" detalhe={`${periodo} meses`} tom="roxo" />
            <Metrica valor={`${s.taxaTarefas ?? '—'}${s.taxaTarefas === null ? '' : '%'}`} rotulo="Tarefas concluídas" detalhe="últimas 8 semanas" />
          </div>

          {!s.semFinancas && (
            <>
              <Cartao titulo="Património" subtitulo="Fim de cada mês">
                <GraficoLinha pontos={s.patrimonioMes} tom="azul" />
              </Cartao>
              <Cartao titulo="Receitas e despesas" subtitulo="Por mês">
                <div className="flex flex-col gap-3">
                  <div>
                    <div className="etiqueta mb-1 text-[12px]">Receitas</div>
                    <GraficoBarras pontos={s.receitas} tom="verde" altura={110} destacarUltima={false} formatar={eurCurto} />
                  </div>
                  <div>
                    <div className="etiqueta mb-1 text-[12px]">Despesas</div>
                    <GraficoBarras pontos={s.despesas} tom="laranja" altura={110} destacarUltima={false} formatar={eurCurto} />
                  </div>
                </div>
              </Cartao>
            </>
          )}

          {s.objetivos.length > 0 && (
            <Cartao titulo="Objetivos por área" subtitulo="Progresso médio na janela atual">
              <div className="grid grid-cols-3 gap-4">
                {s.objetivos.map((o) => (
                  <div key={o.modulo} className="flex flex-col items-center gap-2 text-center">
                    <Anel percentagem={o.media} tamanho={70} espessura={7} tom={o.media >= 100 ? 'verde' : 'azul'}>
                      <span className="numero text-[13px] font-semibold">{Math.round(o.media)}%</span>
                    </Anel>
                    <div className="text-[13px] leading-tight">{o.nome}</div>
                    <div className="text-[12px] text-[var(--muted)]">{o.n} {o.n === 1 ? 'objetivo' : 'objetivos'}</div>
                  </div>
                ))}
              </div>
            </Cartao>
          )}

          <Cartao titulo="Registos de objetivos e hábitos" subtitulo="Dias com registo por semana">
            <GraficoBarras pontos={s.registosSemana} tom="roxo" altura={140} />
          </Cartao>

          <Cartao titulo="Tarefas" subtitulo="Concluídas por semana">
            <GraficoBarras pontos={s.tarefasSemana} tom="azul" altura={140} />
          </Cartao>
        </div>
      )}

      <Cartao titulo="Exportar dados" subtitulo="CSV para Excel (separador ;)" className="no-print mt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXPORTACOES.map((e) => (
            <button key={e.nome} type="button" className="btn-ghost text-[15px]" onClick={() => descarregar(`${e.ficheiro}-${hoje}.csv`, e.gerar(dados))}>
              {e.nome}
            </button>
          ))}
        </div>
      </Cartao>
    </div>
  );
}

function calcular(d: Dados, hoje: string, meses: number) {
  const listaMeses = mesesEntre(addDays(`${hoje.slice(0, 7)}-01`, -31 * (meses - 1)), hoje).slice(-meses);
  const inicio = `${listaMeses[0]}-01`;
  const semFinancas = d.snapshots.length === 0 && d.movimentos.length === 0 && d.etfOperacoes.length === 0;
  const porMes = listaMeses.map((m) => ({ m, t: totais(d.movimentos, `${m}-01`, endOfMonth(`${m}-01`)) }));

  const objetivos = MODULOS.map((mod) => {
    const gs = d.goals.filter((g) => g.modulo === mod.key && !g.arquivado_em);
    const ps = gs.map((g) => progresso(g, d.periods, d.entries, hoje)).filter((p) => !p.semPeriodo);
    return { modulo: mod.key, nome: mod.nome.split(' ')[0], n: ps.length, media: ps.length ? ps.reduce((s, p) => s + p.percentagem, 0) / ps.length : 0 };
  }).filter((o) => o.n > 0);

  const semanas = Array.from({ length: 8 }, (_, i) => startOfWeek(addDays(hoje, -7 * (7 - i))));
  const entradas = registosEfetivos(d.entries).filter((e) => e.valor > 0);
  const registosSemana = semanas.map((ini) => {
    const fim = addDays(ini, 6);
    const dias = new Set(entradas.filter((e) => e.data >= ini && e.data <= fim).map((e) => e.data));
    return { rotulo: `${Number(ini.slice(8))}/${Number(ini.slice(5, 7))}`, valor: dias.size };
  });
  const ocs = ocorrencias(d.tarefas, d.tarefasFeitas, semanas[0], hoje);
  const tarefasSemana = semanas.map((ini) => {
    const fim = addDays(ini, 6);
    return { rotulo: `${Number(ini.slice(8))}/${Number(ini.slice(5, 7))}`, valor: ocs.filter((o) => o.feita && o.data >= ini && o.data <= fim).length };
  });

  return {
    semFinancas,
    patrimonio: patrimonioTotal(d, hoje).liquido,
    patrimonioMes: evolucaoPatrimonio(d, listaMeses, hoje).map((x) => ({ rotulo: nomeMes(x.mes), valor: x.valor })),
    receitas: porMes.map(({ m, t }) => ({ rotulo: nomeMes(m), valor: Math.round(t.receitas) })),
    despesas: porMes.map(({ m, t }) => ({ rotulo: nomeMes(m), valor: Math.round(t.despesas) })),
    poupado: porMes.reduce((s, x) => s + x.t.saldoPoupanca, 0),
    investido: operacoesEfetivas(d.etfOperacoes)
      .filter((o) => o.data >= inicio && o.data <= hoje)
      .reduce((s, o) => s + (o.tipo === 'compra' ? o.unidades * o.preco + o.comissao : -(o.unidades * o.preco - o.comissao)), 0),
    objetivos,
    registosSemana,
    tarefasSemana,
    taxaTarefas: ocs.length ? Math.round((ocs.filter((o) => o.feita).length / ocs.length) * 100) : null,
  };
}

const nomeDe = (d: Dados, id: string | null, lista: 'accounts' | 'etfs' | 'goals') =>
  (d[lista] as { id: string; nome?: string; titulo?: string }[]).find((x) => x.id === id)?.[lista === 'goals' ? 'titulo' : 'nome'] ?? '';

const EXPORTACOES: { nome: string; ficheiro: string; gerar: (d: Dados) => string }[] = [
  {
    nome: 'Movimentos',
    ficheiro: 'movimentos',
    gerar: (d) =>
      csv(
        ['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Conta', 'Conta destino'],
        registosEfetivos(d.movimentos).map((m) => [m.data, m.tipo, m.categoria, m.descricao, m.valor, nomeDe(d, m.conta_id, 'accounts'), nomeDe(d, m.conta_destino_id, 'accounts')]),
      ),
  },
  {
    nome: 'Saldos',
    ficheiro: 'saldos',
    gerar: (d) => csv(['Data', 'Conta', 'Valor'], registosEfetivos(d.snapshots).map((s) => [s.data_referencia, nomeDe(d, s.account_id, 'accounts'), s.valor])),
  },
  {
    nome: 'Operações ETF',
    ficheiro: 'etf-operacoes',
    gerar: (d) =>
      csv(
        ['Data', 'ETF', 'Ticker', 'ISIN', 'Tipo', 'Unidades', 'Preço', 'Comissão', 'Total'],
        operacoesEfetivas(d.etfOperacoes).map((o) => {
          const e = d.etfs.find((x) => x.id === o.etf_id);
          return [o.data, e?.nome, e?.ticker, e?.isin, o.tipo, o.unidades, o.preco, o.comissao, Math.round((o.unidades * o.preco + (o.tipo === 'compra' ? o.comissao : -o.comissao)) * 100) / 100];
        }),
      ),
  },
  {
    nome: 'Cotações ETF',
    ficheiro: 'etf-cotacoes',
    gerar: (d) => csv(['Data', 'ETF', 'Preço'], registosEfetivos(d.etfCotacoes).map((c) => [c.data, nomeDe(d, c.etf_id, 'etfs'), c.preco])),
  },
  {
    nome: 'Registos',
    ficheiro: 'registos-objetivos',
    gerar: (d) =>
      csv(
        ['Data', 'Objetivo', 'Área', 'Valor', 'Unidade', 'Nota'],
        registosEfetivos(d.entries).map((e) => {
          const g = d.goals.find((x) => x.id === e.goal_id);
          return [e.data, g?.titulo, MODULOS.find((m) => m.key === g?.modulo)?.nome, e.valor, g?.unidade, e.nota];
        }),
      ),
  },
  {
    nome: 'Tarefas',
    ficheiro: 'tarefas',
    gerar: (d) =>
      csv(
        ['Data', 'Hora', 'Tarefa', 'Prioridade', 'Repetição', 'Área', 'Concluída em'],
        d.tarefas.filter((t) => !t.arquivada_em).map((t) => [t.data, t.hora, t.titulo, t.prioridade, t.recorrencia, MODULOS.find((m) => m.key === t.modulo)?.nome, d.tarefasFeitas.filter((f) => f.tarefa_id === t.id).map((f) => f.data).sort().join(', ')]),
      ),
  },
];
