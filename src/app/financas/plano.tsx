'use client';

import { useMemo, useState } from 'react';
import { repo } from '@/lib/data';
import type { PlanoOrigem, PlanoPoupanca } from '@/lib/types';
import { estadoPlano } from '@/lib/domain/poupanca';
import type { EstadoPlano } from '@/lib/domain/poupanca';
import { simularPoupanca } from '@/lib/domain/finance';
import { Anel, Cartao, Folha, GraficoBarras, GraficoLinha, Segmentado, Vazio } from '@/components/ui';
import { IconeAlvo } from '@/components/icones';
import { BotaoTopo, Formulario, Rotulo, eur, eurCurto, fmt, nomeMes, num } from '@/components/formularios';
import type { Contexto } from './financas-client';

/** Metas do mapa mental, apenas como sugestão para preencher o formulário (não são dados registados). */
const SUGESTOES: { nome: string; origem: PlanoOrigem; mensal: number; alvo: number | null }[] = [
  { nome: 'Depósito a prazo', origem: 'conta', mensal: 550, alvo: 17000 },
  { nome: 'ETF', origem: 'etf', mensal: 300, alvo: 7200 },
  { nome: 'Carro', origem: 'conta', mensal: 30, alvo: null },
];

export function SeparadorPlano({ ctx }: { ctx: Contexto }) {
  const { dados, hoje, executar, ocupado } = ctx;
  const [folha, setFolha] = useState<{ edita?: PlanoPoupanca } | null>(null);
  const ano = Number(hoje.slice(0, 4));
  const planos = useMemo(
    () => dados.planos.filter((p) => !p.arquivado_em).sort((a, b) => b.ano - a.ano).map((p) => estadoPlano(p, dados.movimentos, dados.etfOperacoes, hoje)),
    [dados, hoje],
  );
  const fechar = () => setFolha(null);

  return (
    <div className="flex flex-col gap-4">
      {planos.length === 0 ? (
        <Cartao>
          <Vazio icone={<IconeAlvo tamanho={36} />} texto="Defina quanto quer poupar por mês em cada destino (depósito, ETF, carro). O progresso é calculado a partir das transferências e das compras de ETF que registar.">
            <button type="button" className="btn mt-3" onClick={() => setFolha({})}>
              Criar plano
            </button>
          </Vazio>
        </Cartao>
      ) : (
        <Cartao titulo="Planos de poupança" subtitulo="Real vs. previsto até este mês" acao={<BotaoTopo onClick={() => setFolha({})}>Novo plano</BotaoTopo>}>
          <div className="flex flex-col gap-3">
            {planos.map((e) => (
              <CartaoPlano key={e.plano.id} e={e} nomeConta={dados.accounts.find((c) => c.id === e.plano.conta_id)?.nome} onEditar={() => setFolha({ edita: e.plano })} />
            ))}
          </div>
        </Cartao>
      )}

      <Simulador />

      <Folha aberta={!!folha} titulo={folha?.edita ? 'Editar plano' : 'Novo plano'} onFechar={fechar}>
        {folha && (
          <PlanoForm
            contas={dados.accounts.filter((c) => !c.arquivada_em && c.natureza === 'ativo')}
            edita={folha.edita}
            ano={ano}
            ocupado={ocupado === 'plano'}
            onCriar={(p) => executar('plano', () => repo.criarPlano(p)).then((ok) => ok && fechar())}
            onAtualizar={(id, c) => executar('plano', () => repo.atualizarPlano(id, c)).then((ok) => ok && fechar())}
            onArquivar={(id) => executar('plano', () => repo.arquivarPlano(id, true)).then((ok) => ok && fechar())}
            irParaContas={() => ctx.irPara('contas')}
          />
        )}
      </Folha>
    </div>
  );
}

function CartaoPlano({ e, nomeConta, onEditar }: { e: EstadoPlano; nomeConta?: string; onEditar: () => void }) {
  const adiantado = e.desvio >= 0;
  return (
    <div className="bloco p-4">
      <div className="flex items-start gap-3.5">
        <Anel percentagem={e.pctAlvo} tamanho={58} espessura={6} tom={e.pctAlvo >= 100 ? 'verde' : 'azul'}>
          <span className="numero text-[12px] font-semibold">{Math.round(e.pctAlvo)}%</span>
        </Anel>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[16px] font-medium">{e.plano.nome}</div>
              <div className="etiqueta mt-0.5 truncate text-[13px]">
                {eur(e.plano.mensal, true)}/mês · {e.plano.origem === 'etf' ? 'compras de ETF' : nomeConta ?? 'conta'} · {e.plano.ano}
              </div>
            </div>
            <button type="button" className="shrink-0 text-[14px] text-[var(--azul)]" onClick={onEditar}>
              Editar
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
            <span>
              <span className="numero font-semibold">{eur(e.acumulado, true)}</span>
              <span className="text-[var(--muted)]"> de {eur(e.alvo, true)}</span>
            </span>
            <span className="numero" style={{ color: adiantado ? 'var(--verde)' : 'var(--laranja)' }}>
              {adiantado ? '+' : ''}
              {eur(e.desvio, true)} {adiantado ? 'acima do previsto' : 'abaixo do previsto'}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <GraficoBarras
          pontos={e.porMes.map((m) => ({ rotulo: nomeMes(m.mes).slice(0, 1).toUpperCase(), valor: m.real }))}
          tom="azul"
          altura={120}
          destacarUltima={false}
          formatar={eurCurto}
          referencia={e.plano.mensal}
        />
        <p className="mt-1 text-[12px] text-[var(--muted-2)]">Linha tracejada: {eur(e.plano.mensal, true)} previstos por mês.</p>
      </div>
    </div>
  );
}

function PlanoForm({
  contas,
  edita,
  ano,
  ocupado,
  onCriar,
  onAtualizar,
  onArquivar,
  irParaContas,
}: {
  contas: { id: string; nome: string }[];
  edita?: PlanoPoupanca;
  ano: number;
  ocupado: boolean;
  onCriar: (p: Parameters<typeof repo.criarPlano>[0]) => void;
  onAtualizar: (id: string, c: { nome: string; mensal: number; alvo_anual: number | null }) => void;
  onArquivar: (id: string) => void;
  irParaContas: () => void;
}) {
  const [nome, setNome] = useState(edita?.nome ?? '');
  const [origem, setOrigem] = useState<PlanoOrigem>(edita?.origem ?? 'conta');
  const [conta, setConta] = useState(edita?.conta_id ?? contas[0]?.id ?? '');
  const [mensal, setMensal] = useState(edita ? String(edita.mensal).replace('.', ',') : '');
  const [alvo, setAlvo] = useState(edita?.alvo_anual != null ? String(edita.alvo_anual).replace('.', ',') : '');
  const [anoP, setAnoP] = useState(String(edita?.ano ?? ano));
  const [erro, setErro] = useState<string | null>(null);

  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={edita ? 'Guardar' : 'Criar plano'}
      onSubmeter={() => {
        const m = num(mensal);
        const a = alvo.trim() === '' ? null : num(alvo);
        const y = Number(anoP);
        if (!nome.trim()) return setErro('Indique o nome do plano');
        if (!(m >= 0)) return setErro('Indique o valor mensal');
        if (a !== null && !(a >= 0)) return setErro('Alvo anual inválido');
        if (!edita && origem === 'conta' && !conta) return setErro('Escolha a conta onde entram as contribuições');
        if (!edita && !(y >= 2000 && y <= 2100)) return setErro('Ano inválido');
        setErro(null);
        if (edita) onAtualizar(edita.id, { nome: nome.trim(), mensal: m, alvo_anual: a });
        else onCriar({ nome: nome.trim(), origem, conta_id: origem === 'conta' ? conta : null, mensal: m, alvo_anual: a, ano: y });
      }}
    >
      {!edita && (
        <div className="flex flex-col gap-1.5">
          <span className="etiqueta">Preencher com as metas do mapa mental</span>
          <div className="flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <button
                key={s.nome}
                type="button"
                className="tag !py-1.5"
                style={{ background: 'var(--surface-2)' }}
                onClick={() => {
                  setNome(s.nome);
                  setOrigem(s.origem);
                  setMensal(String(s.mensal));
                  setAlvo(s.alvo === null ? '' : String(s.alvo));
                }}
              >
                {s.nome} · {s.mensal} €/mês
              </button>
            ))}
          </div>
        </div>
      )}
      <Rotulo texto="Nome">
        <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Depósito a prazo" />
      </Rotulo>
      {!edita && (
        <div className="flex flex-col gap-1.5">
          <span className="etiqueta">Como se mede</span>
          <Segmentado
            rotulo="Origem das contribuições"
            opcoes={[
              { valor: 'conta', rotulo: 'Entradas numa conta' },
              { valor: 'etf', rotulo: 'Compras de ETF' },
            ]}
            valor={origem}
            onChange={setOrigem}
          />
        </div>
      )}
      {!edita && origem === 'conta' && (
        contas.length === 0 ? (
          <p className="subtitulo">
            Crie primeiro a conta de destino.{' '}
            <button type="button" className="text-[var(--azul)]" onClick={irParaContas}>
              Ir para Contas
            </button>
          </p>
        ) : (
          <Rotulo texto="Conta" dica="Conta as transferências e receitas que entram nesta conta, menos as saídas.">
            <select className="campo" value={conta} onChange={(e) => setConta(e.target.value)}>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </Rotulo>
        )
      )}
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Por mês (€)">
          <input className="campo numero" inputMode="decimal" value={mensal} onChange={(e) => setMensal(e.target.value)} placeholder="0" />
        </Rotulo>
        <Rotulo texto="Alvo anual (€)" dica={!alvo.trim() && num(mensal) > 0 ? `Sem alvo: ${eur(num(mensal) * 12, true)}` : undefined}>
          <input className="campo numero" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder="opcional" />
        </Rotulo>
      </div>
      {!edita && (
        <Rotulo texto="Ano">
          <input className="campo numero" inputMode="numeric" value={anoP} onChange={(e) => setAnoP(e.target.value)} />
        </Rotulo>
      )}
      {edita && (
        <button type="button" className="btn-ghost w-full text-[var(--muted)]" disabled={ocupado} onClick={() => onArquivar(edita.id)}>
          Arquivar plano
        </button>
      )}
    </Formulario>
  );
}

function Simulador() {
  const [inicial, setInicial] = useState('0');
  const [mensal, setMensal] = useState('300');
  const [taxa, setTaxa] = useState('5');
  const [anos, setAnos] = useState('10');
  const vals = { inicial: num(inicial), mensal: num(mensal), taxaAnual: num(taxa), meses: Math.round(num(anos) * 12) };
  const valido = vals.inicial >= 0 && vals.mensal >= 0 && vals.taxaAnual > -100 && vals.taxaAnual <= 50 && vals.meses >= 1 && vals.meses <= 600;
  const r = valido ? simularPoupanca(vals) : null;
  const pontos = r
    ? r.serie.filter((s) => s.mes % 12 === 0 || s.mes === r.serie.length).map((s) => ({ rotulo: s.mes % 12 === 0 ? `${s.mes / 12}a` : `${fmt(s.mes / 12, 1)}a`, valor: s.saldo }))
    : [];

  return (
    <Cartao titulo="Simulador" subtitulo="Juro composto mensal. Valores de simulação, não são registos.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Rotulo texto="Valor inicial (€)">
          <input className="campo numero" inputMode="decimal" value={inicial} onChange={(e) => setInicial(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Por mês (€)">
          <input className="campo numero" inputMode="decimal" value={mensal} onChange={(e) => setMensal(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Rentabilidade anual (%)">
          <input className="campo numero" inputMode="decimal" value={taxa} onChange={(e) => setTaxa(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Anos">
          <input className="campo numero" inputMode="decimal" value={anos} onChange={(e) => setAnos(e.target.value)} />
        </Rotulo>
      </div>
      {r ? (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <Caixa rotulo="Valor final" valor={eur(r.final, true)} cor="var(--azul)" />
            <Caixa rotulo="Contribuído" valor={eur(r.contribuido, true)} />
            <Caixa rotulo="Rendimento" valor={eur(r.final - r.contribuido, true)} cor="var(--verde)" />
          </div>
          {pontos.length > 1 && (
            <div className="mt-4">
              <GraficoLinha pontos={pontos} tom="azul" alturaMinima={150} />
            </div>
          )}
        </>
      ) : (
        <p className="erro mt-3">Verifique os valores (anos entre 0,1 e 50; rentabilidade até 50%).</p>
      )}
    </Cartao>
  );
}

function Caixa({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <div className="bloco p-3">
      <div className="numero text-[18px] font-semibold leading-tight" style={{ color: cor }}>
        {valor}
      </div>
      <div className="etiqueta mt-1 text-[12px]">{rotulo}</div>
    </div>
  );
}
