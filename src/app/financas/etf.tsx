'use client';

import { useMemo, useState } from 'react';
import { repo } from '@/lib/data';
import type { Etf, EtfOperacao, EtfOperacaoTipo } from '@/lib/types';
import { carteira, isinValido, operacoesEfetivas, posicaoEtf, ultimaCotacao } from '@/lib/domain/etf';
import type { PosicaoEtf } from '@/lib/domain/etf';
import { registosEfetivos } from '@/lib/domain/goals';
import { evolucaoPatrimonio, mesesEntre } from '@/lib/domain/poupanca';
import { Cartao, Folha, GraficoLinha, Metrica, Segmentado, Vazio } from '@/components/ui';
import { IconeTendencia } from '@/components/icones';
import { BotaoTopo, Formulario, Rotulo, dataLonga, eur, fmt, nomeMes, num, pct } from '@/components/formularios';
import type { Contexto } from './financas-client';

type Folhas =
  | { tipo: 'novo' }
  | { tipo: 'editar'; etf: Etf }
  | { tipo: 'operacao'; etfId: string | null; operacao: EtfOperacaoTipo; corrige?: EtfOperacao }
  | { tipo: 'cotacao'; etf: Etf }
  | { tipo: 'detalhe'; etfId: string };

export function SeparadorEtf({ ctx }: { ctx: Contexto }) {
  const { dados, hoje, executar, ocupado } = ctx;
  const [folha, setFolha] = useState<Folhas | null>(null);
  const [verArquivados, setVerArquivados] = useState(false);

  const c = useMemo(() => carteira(dados.etfs, dados.etfOperacoes, dados.etfCotacoes, hoje), [dados, hoje]);
  const ativos = c.posicoes.filter((p) => !p.etf.arquivado_em);
  const arquivados = dados.etfs.filter((e) => e.arquivado_em);

  // evolução do valor da carteira desde a primeira operação (só ETF, sem contas)
  const evolucao = useMemo(() => {
    const ops = operacoesEfetivas(dados.etfOperacoes);
    if (ops.length === 0) return [];
    const meses = mesesEntre(ops[0].data, hoje).slice(-12);
    const f = { accounts: [], snapshots: [], etfs: dados.etfs, etfOperacoes: dados.etfOperacoes, etfCotacoes: dados.etfCotacoes };
    return evolucaoPatrimonio(f, meses, hoje).map((p) => ({ rotulo: nomeMes(p.mes), valor: p.valor }));
  }, [dados, hoje]);

  const fechar = () => setFolha(null);
  const guardar = (chave: string, acao: () => Promise<void>) =>
    executar(chave, acao).then((ok) => {
      if (ok) fechar();
    });

  return (
    <div className="flex flex-col gap-4">
      {dados.etfs.length === 0 ? (
        <Cartao>
          <Vazio icone={<IconeTendencia tamanho={36} />} texto="Ainda não registou ETF. Adicione cada ETF (nome, ticker e ISIN) e depois registe as compras e vendas.">
            <button type="button" className="btn mt-3" onClick={() => setFolha({ tipo: 'novo' })}>
              Adicionar ETF
            </button>
          </Vazio>
        </Cartao>
      ) : (
        <>
          <Cartao
            titulo="Carteira de ETF"
            subtitulo={c.posicoes.some((p) => p.semCotacao) ? 'Há ETF sem cotação: são valorizados ao custo médio' : 'Valorizada pela última cotação registada'}
            acao={<BotaoTopo onClick={() => setFolha({ tipo: 'operacao', etfId: ativos[0]?.etf.id ?? null, operacao: 'compra' })}>Registar</BotaoTopo>}
          >
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metrica valor={eur(c.valor, true)} rotulo="Valor atual" tom="azul" />
              <Metrica valor={eur(c.investido, true)} rotulo="Investido" detalhe="custo das unidades atuais" />
              <Metrica valor={`${c.ganho >= 0 ? '+' : ''}${eur(c.ganho, true)}`} rotulo="Ganho / perda" detalhe={pct(c.ganhoPct)} tom={c.ganho >= 0 ? 'verde' : 'laranja'} />
              <Metrica valor={eur(c.realizado, true)} rotulo="Realizado" detalhe="em vendas" tom="roxo" />
            </div>
          </Cartao>

          {evolucao.length > 1 && (
            <Cartao titulo="Evolução" subtitulo="Valor da carteira no fim de cada mês">
              <GraficoLinha pontos={evolucao} tom="azul" />
            </Cartao>
          )}

          <Cartao titulo="Os meus ETF" acao={<button type="button" className="btn-ghost !min-h-[36px] !px-3 !py-1.5 text-[15px] text-[var(--azul)]" onClick={() => setFolha({ tipo: 'novo' })}>+ ETF</button>}>
            {ativos.length === 0 ? (
              <p className="subtitulo">Todos os ETF estão arquivados.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {ativos.map((p) => (
                  <LinhaEtf key={p.etf.id} p={p} total={c.valor} onAbrir={() => setFolha({ tipo: 'detalhe', etfId: p.etf.id })} />
                ))}
              </ul>
            )}
            {arquivados.length > 0 && (
              <div className="mt-4">
                <button type="button" className="text-[14px] text-[var(--muted)]" onClick={() => setVerArquivados((v) => !v)}>
                  {verArquivados ? 'Ocultar' : 'Ver'} arquivados ({arquivados.length})
                </button>
                {verArquivados && (
                  <ul className="mt-2 flex flex-col gap-2">
                    {arquivados.map((e) => (
                      <li key={e.id} className="bloco flex items-center justify-between gap-3 px-3.5 py-2.5 text-[var(--muted)]">
                        <span className="truncate">{e.nome}</span>
                        <button type="button" className="text-[14px] text-[var(--azul)]" onClick={() => executar(e.id, () => repo.arquivarEtf(e.id, false))}>
                          Reativar
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Cartao>
        </>
      )}

      {/* ---------- folhas ---------- */}
      <Folha aberta={folha?.tipo === 'novo' || folha?.tipo === 'editar'} titulo={folha?.tipo === 'editar' ? 'Editar ETF' : 'Novo ETF'} onFechar={fechar}>
        {(folha?.tipo === 'novo' || folha?.tipo === 'editar') && (
          <EtfForm
            inicial={folha.tipo === 'editar' ? folha.etf : undefined}
            ocupado={ocupado === 'etf'}
            onGuardar={(v) =>
              guardar('etf', () => (folha.tipo === 'editar' ? repo.atualizarEtf(folha.etf.id, v) : repo.criarEtf(v)))
            }
          />
        )}
      </Folha>

      <Folha
        aberta={folha?.tipo === 'operacao'}
        titulo={folha?.tipo === 'operacao' ? (folha.corrige ? 'Corrigir operação' : folha.operacao === 'compra' ? 'Registar compra' : 'Registar venda') : ''}
        onFechar={fechar}
      >
        {folha?.tipo === 'operacao' && (
          <OperacaoForm
            etfs={dados.etfs.filter((e) => !e.arquivado_em || e.id === folha.etfId)}
            posicoes={c.posicoes}
            etfId={folha.etfId}
            tipoInicial={folha.operacao}
            corrige={folha.corrige}
            hoje={hoje}
            ocupado={ocupado === 'op'}
            onGuardar={(o) => guardar('op', () => repo.registarOperacaoEtf(o))}
            onAnular={folha.corrige ? () => guardar('op', () => repo.registarOperacaoEtf({ etf_id: folha.corrige!.etf_id, data: folha.corrige!.data, tipo: folha.corrige!.tipo, unidades: 0, preco: 0, comissao: 0, substitui_id: folha.corrige!.id })) : undefined}
          />
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'cotacao'} titulo={folha?.tipo === 'cotacao' ? `Cotação · ${folha.etf.nome}` : ''} onFechar={fechar}>
        {folha?.tipo === 'cotacao' && (
          <CotacaoForm
            hoje={hoje}
            atual={ultimaCotacao(dados.etfCotacoes, folha.etf.id, hoje)?.preco ?? null}
            ocupado={ocupado === 'cot'}
            onGuardar={(data, preco) => guardar('cot', () => repo.registarCotacao({ etf_id: folha.etf.id, data, preco }))}
          />
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'detalhe'} titulo={folha?.tipo === 'detalhe' ? (dados.etfs.find((e) => e.id === folha.etfId)?.nome ?? '') : ''} onFechar={fechar}>
        {folha?.tipo === 'detalhe' && (
          <DetalheEtf
            ctx={ctx}
            etfId={folha.etfId}
            onAcao={(f) => setFolha(f)}
            onArquivar={(e) => guardar(e.id, () => repo.arquivarEtf(e.id, true))}
          />
        )}
      </Folha>
    </div>
  );
}

function LinhaEtf({ p, total, onAbrir }: { p: PosicaoEtf; total: number; onAbrir: () => void }) {
  const peso = total > 0 ? Math.round((p.valor / total) * 100) : 0;
  return (
    <li>
      <button type="button" onClick={onAbrir} className="bloco flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--surface-2)]">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-[var(--azul-fundo)] text-[12px] font-bold text-[var(--azul)]">
          {(p.etf.ticker || p.etf.nome).slice(0, 4)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-medium">{p.etf.nome}</div>
          <div className="etiqueta mt-0.5 truncate text-[13px]">
            {fmt(p.unidades, 4)} un. · {p.semCotacao ? 'sem cotação' : `${eur(p.preco)}`} · {peso}%
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="numero text-[16px] font-semibold">{eur(p.valor)}</div>
          <div className="numero text-[13px]" style={{ color: p.ganho > 0 ? 'var(--verde)' : p.ganho < 0 ? 'var(--vermelho)' : 'var(--muted)' }}>
            {p.ganho >= 0 ? '+' : ''}
            {eur(p.ganho)} · {pct(p.ganhoPct)}
          </div>
        </div>
      </button>
    </li>
  );
}

function DetalheEtf({ ctx, etfId, onAcao, onArquivar }: { ctx: Contexto; etfId: string; onAcao: (f: Folhas) => void; onArquivar: (e: Etf) => void }) {
  const { dados, hoje } = ctx;
  const etf = dados.etfs.find((e) => e.id === etfId);
  if (!etf) return null;
  const p = posicaoEtf(etf, dados.etfOperacoes, dados.etfCotacoes, hoje);
  const ops = operacoesEfetivas(dados.etfOperacoes).filter((o) => o.etf_id === etfId).reverse();
  const cotacoes = registosEfetivos(dados.etfCotacoes).filter((x) => x.etf_id === etfId).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5);

  return (
    <div className="flex flex-col gap-4">
      <p className="subtitulo">
        {[etf.ticker, etf.isin].filter(Boolean).join(' · ') || 'Sem ticker nem ISIN'}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <Dado rotulo="Unidades" valor={fmt(p.unidades, 6)} />
        <Dado rotulo="Custo médio" valor={eur(p.custoMedio)} />
        <Dado rotulo="Investido" valor={eur(p.investido)} />
        <Dado rotulo={p.dataPreco ? `Cotação (${dataLonga(p.dataPreco)})` : 'Cotação'} valor={p.semCotacao ? 'sem registo' : eur(p.preco)} />
        <Dado rotulo="Valor atual" valor={eur(p.valor)} />
        <Dado rotulo="Ganho / perda" valor={`${p.ganho >= 0 ? '+' : ''}${eur(p.ganho)} (${pct(p.ganhoPct)})`} cor={p.ganho > 0 ? 'var(--verde)' : p.ganho < 0 ? 'var(--vermelho)' : undefined} />
      </div>
      {p.avisoVendaExcessiva && <p className="erro">Há vendas com mais unidades do que as compradas. Corrija as operações.</p>}

      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="btn !px-2 text-[15px]" onClick={() => onAcao({ tipo: 'operacao', etfId, operacao: 'compra' })}>Comprar</button>
        <button type="button" className="btn-ghost !px-2 text-[15px]" disabled={p.unidades <= 0} onClick={() => onAcao({ tipo: 'operacao', etfId, operacao: 'venda' })}>Vender</button>
        <button type="button" className="btn-ghost !px-2 text-[15px]" onClick={() => onAcao({ tipo: 'cotacao', etf })}>Cotação</button>
      </div>

      <div>
        <h3 className="etiqueta mb-2">Operações</h3>
        {ops.length === 0 ? (
          <p className="subtitulo">Sem operações.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {ops.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  className="bloco flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[14px] hover:bg-[var(--surface-2)]"
                  onClick={() => onAcao({ tipo: 'operacao', etfId, operacao: o.tipo, corrige: o })}
                  aria-label={`Corrigir ${o.tipo} de ${dataLonga(o.data)}`}
                >
                  <span>
                    <span style={{ color: o.tipo === 'compra' ? 'var(--verde)' : 'var(--laranja)' }}>{o.tipo === 'compra' ? 'Compra' : 'Venda'}</span>
                    <span className="text-[var(--muted)]"> · {dataLonga(o.data)}</span>
                  </span>
                  <span className="numero text-right">
                    {fmt(o.unidades, 6)} × {eur(o.preco)}
                    {o.comissao > 0 && <span className="text-[var(--muted)]"> + {eur(o.comissao)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {ops.length > 0 && <p className="mt-2 text-[12px] text-[var(--muted-2)]">Toque numa operação para a corrigir ou anular. O registo original mantém-se no histórico.</p>}
      </div>

      {cotacoes.length > 0 && (
        <div>
          <h3 className="etiqueta mb-2">Últimas cotações</h3>
          <ul className="flex flex-col gap-1 text-[14px]">
            {cotacoes.map((x) => (
              <li key={x.id} className="flex justify-between text-[var(--muted)]">
                <span>{dataLonga(x.data)}</span>
                <span className="numero text-[var(--ink)]">{eur(x.preco)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={() => onAcao({ tipo: 'editar', etf })}>Editar dados</button>
        <button type="button" className="btn-ghost flex-1 text-[var(--muted)]" onClick={() => onArquivar(etf)}>Arquivar</button>
      </div>
    </div>
  );
}

function Dado({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <div className="bloco p-3">
      <div className="etiqueta text-[12px]">{rotulo}</div>
      <div className="numero mt-1 text-[16px] font-semibold" style={{ color: cor }}>
        {valor}
      </div>
    </div>
  );
}

function EtfForm({ inicial, ocupado, onGuardar }: { inicial?: Etf; ocupado: boolean; onGuardar: (v: { nome: string; ticker: string; isin: string }) => void }) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [ticker, setTicker] = useState(inicial?.ticker ?? '');
  const [isin, setIsin] = useState(inicial?.isin ?? '');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={inicial ? 'Guardar' : 'Adicionar ETF'}
      onSubmeter={() => {
        if (!nome.trim()) return setErro('Indique o nome do ETF');
        if (ticker.trim().length > 20) return setErro('O ticker tem no máximo 20 caracteres');
        if (!isinValido(isin)) return setErro('ISIN inválido (12 caracteres, ex.: IE00B4L5Y983)');
        setErro(null);
        onGuardar({ nome: nome.trim(), ticker: ticker.trim().toUpperCase(), isin: isin.trim().toUpperCase() });
      }}
    >
      <Rotulo texto="Nome">
        <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Vanguard FTSE All-World" autoFocus />
      </Rotulo>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Ticker">
          <input className="campo uppercase" value={ticker} onChange={(e) => setTicker(e.target.value)} placeholder="Ex.: VWCE" autoCapitalize="characters" />
        </Rotulo>
        <Rotulo texto="ISIN (opcional)">
          <input className="campo uppercase" value={isin} onChange={(e) => setIsin(e.target.value)} placeholder="IE00…" autoCapitalize="characters" maxLength={12} />
        </Rotulo>
      </div>
    </Formulario>
  );
}

function OperacaoForm({
  etfs,
  posicoes,
  etfId,
  tipoInicial,
  corrige,
  hoje,
  ocupado,
  onGuardar,
  onAnular,
}: {
  etfs: Etf[];
  posicoes: PosicaoEtf[];
  etfId: string | null;
  tipoInicial: EtfOperacaoTipo;
  corrige?: EtfOperacao;
  hoje: string;
  ocupado: boolean;
  onGuardar: (o: Parameters<typeof repo.registarOperacaoEtf>[0]) => void;
  onAnular?: () => void;
}) {
  const [etf, setEtf] = useState(etfId ?? etfs[0]?.id ?? '');
  const [tipo, setTipo] = useState<EtfOperacaoTipo>(tipoInicial);
  const [data, setData] = useState(corrige?.data ?? hoje);
  const [unidades, setUnidades] = useState(corrige ? String(corrige.unidades).replace('.', ',') : '');
  const [preco, setPreco] = useState(corrige ? String(corrige.preco).replace('.', ',') : '');
  const [comissao, setComissao] = useState(corrige ? String(corrige.comissao).replace('.', ',') : '');
  const [erro, setErro] = useState<string | null>(null);
  const u = num(unidades);
  const pr = num(preco);
  const co = comissao.trim() === '' ? 0 : num(comissao);
  const total = Number.isFinite(u) && Number.isFinite(pr) ? u * pr + (tipo === 'compra' ? co : -co) : null;
  const disponivel = posicoes.find((p) => p.etf.id === etf)?.unidades ?? 0;

  if (etfs.length === 0) return <p className="subtitulo">Adicione primeiro um ETF.</p>;

  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={corrige ? 'Guardar correção' : tipo === 'compra' ? 'Registar compra' : 'Registar venda'}
      onSubmeter={() => {
        if (!etf) return setErro('Escolha o ETF');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return setErro('Data inválida');
        if (data > hoje) return setErro('A data não pode ser futura');
        if (!(u > 0)) return setErro('As unidades têm de ser maiores que zero');
        if (!(pr > 0)) return setErro('O preço por unidade tem de ser maior que zero');
        if (!(co >= 0)) return setErro('A comissão não pode ser negativa');
        if (tipo === 'venda' && !corrige && u > disponivel + 1e-9) return setErro(`Só tem ${fmt(disponivel, 6)} unidades para vender`);
        setErro(null);
        onGuardar({ etf_id: corrige?.etf_id ?? etf, data, tipo, unidades: u, preco: pr, comissao: co, substitui_id: corrige?.id ?? null });
      }}
    >
      {!corrige && (
        <Segmentado
          rotulo="Tipo de operação"
          opcoes={[
            { valor: 'compra', rotulo: 'Compra' },
            { valor: 'venda', rotulo: 'Venda' },
          ]}
          valor={tipo}
          onChange={setTipo}
        />
      )}
      <Rotulo texto="ETF">
        <select className="campo" value={etf} onChange={(e) => setEtf(e.target.value)} disabled={!!corrige}>
          {etfs.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
              {e.ticker ? ` (${e.ticker})` : ''}
            </option>
          ))}
        </select>
      </Rotulo>
      <Rotulo texto="Data">
        <input className="campo" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} />
      </Rotulo>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Unidades" dica={tipo === 'venda' ? `Disponíveis: ${fmt(disponivel, 6)}` : undefined}>
          <input className="campo numero" inputMode="decimal" value={unidades} onChange={(e) => setUnidades(e.target.value)} placeholder="0" />
        </Rotulo>
        <Rotulo texto="Preço por unidade (€)">
          <input className="campo numero" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" />
        </Rotulo>
      </div>
      <Rotulo texto="Comissão (€)">
        <input className="campo numero" inputMode="decimal" value={comissao} onChange={(e) => setComissao(e.target.value)} placeholder="0,00" />
      </Rotulo>
      {total !== null && total > 0 && (
        <p className="subtitulo">
          {tipo === 'compra' ? 'Total pago' : 'Total recebido'}: <span className="numero text-[var(--ink)]">{eur(total)}</span>
        </p>
      )}
      {onAnular && (
        <button type="button" className="btn-ghost w-full text-[var(--vermelho)]" disabled={ocupado} onClick={onAnular}>
          Anular esta operação
        </button>
      )}
    </Formulario>
  );
}

function CotacaoForm({ hoje, atual, ocupado, onGuardar }: { hoje: string; atual: number | null; ocupado: boolean; onGuardar: (data: string, preco: number) => void }) {
  const [data, setData] = useState(hoje);
  const [preco, setPreco] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Guardar cotação"
      onSubmeter={() => {
        const p = num(preco);
        if (!(p > 0)) return setErro('A cotação tem de ser maior que zero');
        if (data > hoje) return setErro('A data não pode ser futura');
        setErro(null);
        onGuardar(data, p);
      }}
    >
      {atual !== null && <p className="subtitulo">Última cotação registada: {eur(atual)}</p>}
      <Rotulo texto="Data">
        <input className="campo" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} />
      </Rotulo>
      <Rotulo texto="Preço por unidade (€)" dica="Consulte a cotação de fecho na sua corretora.">
        <input className="campo numero text-[20px]" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" autoFocus />
      </Rotulo>
    </Formulario>
  );
}

