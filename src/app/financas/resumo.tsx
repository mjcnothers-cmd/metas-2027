'use client';

import { useMemo } from 'react';
import { totais } from '@/lib/domain/finance';
import { endOfMonth, startOfMonth } from '@/lib/domain/dates';
import { estadoPlano, evolucaoPatrimonio, inicioDosDados, mesesEntre, patrimonioTotal } from '@/lib/domain/poupanca';
import { Anel, Cartao, GraficoLinha, Metrica, Vazio } from '@/components/ui';
import { IconeEuro, IconeTendencia } from '@/components/icones';
import { eur, nomeMes, pct } from '@/components/formularios';
import type { Contexto } from './financas-client';

export function ResumoFinancas({ ctx }: { ctx: Contexto }) {
  const { dados, hoje, irPara } = ctx;
  const p = useMemo(() => patrimonioTotal(dados, hoje), [dados, hoje]);
  const inicio = useMemo(() => inicioDosDados(dados.snapshots, dados.movimentos, dados.etfOperacoes), [dados]);
  const evolucao = useMemo(() => {
    if (!inicio) return [];
    return evolucaoPatrimonio(dados, mesesEntre(inicio, hoje).slice(-12), hoje).map((x) => ({ rotulo: nomeMes(x.mes), valor: x.valor }));
  }, [dados, inicio, hoje]);
  const mes = totais(dados.movimentos, startOfMonth(hoje), endOfMonth(hoje));
  const planos = dados.planos.filter((x) => !x.arquivado_em && x.ano === Number(hoje.slice(0, 4))).map((x) => estadoPlano(x, dados.movimentos, dados.etfOperacoes, hoje));

  if (!inicio && dados.accounts.length === 0 && dados.etfs.length === 0) {
    return (
      <Cartao>
        <Vazio icone={<IconeEuro tamanho={36} />} texto="Ainda não há dados financeiros. Comece por adicionar os seus ETF ou as suas contas.">
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn" onClick={() => irPara('etf')}>Adicionar ETF</button>
            <button type="button" className="btn-ghost" onClick={() => irPara('contas')}>Criar conta</button>
          </div>
        </Vazio>
      </Cartao>
    );
  }

  const variacao = evolucao.length > 1 ? evolucao[evolucao.length - 1].valor - evolucao[evolucao.length - 2].valor : null;

  return (
    <div className="flex flex-col gap-4">
      <Cartao titulo="Património líquido" subtitulo="Contas + ETF − dívidas">
        <div className="numero text-[40px] font-semibold leading-none tracking-tight">{eur(p.liquido)}</div>
        {variacao !== null && (
          <p className="numero mt-2 text-[14px]" style={{ color: variacao >= 0 ? 'var(--verde)' : 'var(--vermelho)' }}>
            {variacao >= 0 ? '+' : ''}
            {eur(variacao)} face ao fim do mês anterior
          </p>
        )}
        {evolucao.length > 1 && (
          <div className="mt-4">
            <GraficoLinha pontos={evolucao} tom="azul" />
          </div>
        )}
      </Cartao>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metrica valor={eur(p.contas.ativos, true)} rotulo="Contas" detalhe={p.passivos > 0 ? `dívidas ${eur(p.passivos, true)}` : 'ativos'} tom="neutro" icone={<IconeEuro tamanho={30} />} />
        <Metrica valor={eur(p.etf.valor, true)} rotulo="ETF" detalhe={`${p.etf.ganho >= 0 ? '+' : ''}${eur(p.etf.ganho, true)} · ${pct(p.etf.ganhoPct)}`} tom={p.etf.ganho >= 0 ? 'verde' : 'laranja'} icone={<IconeTendencia tamanho={30} />} />
        <Metrica valor={eur(mes.receitas, true)} rotulo="Receitas" detalhe="este mês" tom="azul" />
        <Metrica valor={eur(mes.despesas, true)} rotulo="Despesas" detalhe="este mês" tom="laranja" />
      </div>

      {p.etf.posicoes.length > 0 && (
        <Cartao titulo="ETF" acao={<button type="button" className="text-[15px] text-[var(--azul)]" onClick={() => irPara('etf')}>Ver tudo</button>}>
          <ul className="flex flex-col gap-2.5">
            {p.etf.posicoes.filter((x) => x.unidades > 0).map((x) => (
              <li key={x.etf.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{x.etf.nome}</span>
                <span className="numero shrink-0 text-right">
                  {eur(x.valor)}{' '}
                  <span className="text-[13px]" style={{ color: x.ganho >= 0 ? 'var(--verde)' : 'var(--vermelho)' }}>
                    {pct(x.ganhoPct)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {planos.length > 0 && (
        <Cartao titulo="Poupança deste ano" acao={<button type="button" className="text-[15px] text-[var(--azul)]" onClick={() => irPara('plano')}>Planos</button>}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {planos.map((e) => (
              <div key={e.plano.id} className="flex flex-col items-center gap-2 text-center">
                <Anel percentagem={e.pctAlvo} tamanho={76} espessura={7} tom={e.desvio >= 0 ? 'verde' : 'azul'}>
                  <span className="numero text-[14px] font-semibold">{Math.round(e.pctAlvo)}%</span>
                </Anel>
                <div className="text-[14px] font-medium">{e.plano.nome}</div>
                <div className="numero text-[12px] text-[var(--muted)]">
                  {eur(e.acumulado, true)} / {eur(e.alvo, true)}
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      )}
    </div>
  );
}
