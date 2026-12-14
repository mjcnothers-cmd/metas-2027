'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useDados } from '@/components/use-dados';
import { repo } from '@/lib/data';
import type { Frequencia, Goal, GoalTipo } from '@/lib/types';
import { hojeISO } from '@/lib/hoje';
import { NovoObjetivoSchema, RegistoSchema } from '@/lib/validacao';
import { periodoAtivo } from '@/lib/domain/goals';
import {
  estadoJanela,
  melhorSequencia,
  registosPositivosDoDia,
  sequenciaAtual,
  taxaCumprimento,
  totaisPorDia,
  textoSequencia,
  unidadeSequencia,
} from '@/lib/domain/habitos';
import type { EstadoJanela } from '@/lib/domain/habitos';
import { Anel, CalendarioAtividade, Cartao, Folha, Metrica, Segmentado, Vazio } from '@/components/ui';
import { IconeChama, IconeCheck, IconeCoracao, IconeTendencia } from '@/components/icones';

const MODULO = 'saude';
const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
const fmt = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 2 });

/** Quantas janelas entram na taxa de cumprimento, conforme a frequência. */
const JANELAS_TAXA: Record<Frequencia, number> = { diaria: 30, semanal: 8, mensal: 6, anual: 3, unica: 1 };
const TEXTO_TAXA: Record<Frequencia, string> = {
  diaria: 'últimos 30 dias',
  semanal: 'últimas 8 semanas',
  mensal: 'últimos 6 meses',
  anual: 'últimos 3 anos',
  unica: 'período',
};
const POR: Record<Frequencia, string> = { diaria: 'hoje', semanal: 'esta semana', mensal: 'este mês', anual: 'este ano', unica: 'no total' };
const ALVO_TEXTO: Record<Frequencia, string> = { diaria: 'por dia', semanal: 'por semana', mensal: 'por mês', anual: 'por ano', unica: 'no total' };

interface Habito {
  goal: Goal;
  estado: EstadoJanela | null;
  hojeFeito: number;
  seq: number;
  melhor: number;
  taxa: { cumpridas: number; total: number; percentagem: number | null };
  calendario: Map<string, number>;
}

export function HabitosClient() {
  const { dados, erro, recarregar } = useDados();
  const [vista, setVista] = useState<'hoje' | 'historico'>('hoje');
  const [novoAberto, setNovoAberto] = useState(false);
  const [registarEm, setRegistarEm] = useState<Goal | null>(null);
  const [aGuardar, setAGuardar] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // A data só é lida no navegador, depois de os dados carregarem.
  const hoje = dados ? hojeISO() : '';

  const habitos: Habito[] = useMemo(() => {
    if (!dados || !hoje) return [];
    return dados.goals
      .filter((g) => g.modulo === MODULO && !g.arquivado_em)
      .map((g) => {
        const periods = dados.periods.filter((p) => p.goal_id === g.id);
        const entries = dados.entries.filter((e) => e.goal_id === g.id);
        const totais = totaisPorDia(g.id, entries);
        const estado = estadoJanela(g, periods, totais, hoje, hoje);
        const freq = estado?.frequencia ?? periodoAtivo(periods, g.id, hoje)?.frequencia ?? 'diaria';
        // calendário: cheio quando o dia cumpre o alvo diário; mais claro quando há registo parcial
        const calendario = new Map<string, number>();
        for (const [dia, total] of totais) {
          if (total <= 0) continue;
          const p = periodoAtivo(periods, g.id, dia);
          const cumpreDia = p && p.frequencia === 'diaria' ? total >= p.alvo : true;
          calendario.set(dia, cumpreDia ? 3 : 1);
        }
        return {
          goal: g,
          estado,
          hojeFeito: totais.get(hoje) ?? 0,
          seq: sequenciaAtual(g, periods, entries, hoje),
          melhor: melhorSequencia(g, periods, entries, hoje),
          taxa: taxaCumprimento(g, periods, entries, hoje, JANELAS_TAXA[freq]),
          calendario,
        };
      });
  }, [dados, hoje]);

  const executar = useCallback(
    async (chave: string, acao: () => Promise<void>) => {
      setAGuardar(chave);
      setAviso(null);
      try {
        await acao();
        await recarregar();
      } catch (e) {
        setAviso(e instanceof Error ? e.message : 'Não foi possível guardar.');
      } finally {
        setAGuardar(null);
      }
    },
    [recarregar],
  );

  /** Hábito de "feito / não feito": marca hoje, ou desfaz corrigindo os registos de hoje para 0. */
  const alternar = (h: Habito) =>
    executar(h.goal.id, async () => {
      const positivos = registosPositivosDoDia(h.goal.id, dados?.entries ?? [], hoje);
      if (positivos.length > 0) {
        for (const r of positivos) await repo.registar({ goal_id: h.goal.id, data: hoje, valor: 0, nota: 'Desfeito', substitui_id: r.id });
      } else {
        await repo.registar({ goal_id: h.goal.id, data: hoje, valor: 1, nota: '' });
      }
    });

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const data = new Date(`${hoje}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
  const feitosHoje = habitos.filter((h) => h.hojeFeito > 0).length;
  const cumpridosJanela = habitos.filter((h) => h.estado?.cumprida).length;
  const comTaxa = habitos.filter((h) => h.taxa.percentagem !== null);
  const taxaMedia = comTaxa.length ? Math.round(comTaxa.reduce((s, h) => s + (h.taxa.percentagem ?? 0), 0) / comTaxa.length) : null;
  const maiorSeq = habitos.reduce<Habito | null>((m, h) => (!m || h.seq > m.seq ? h : m), null);

  return (
    <div>
      <header className="mb-5">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">{data}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h1 className="titulo-ecra">Hábitos</h1>
          <button type="button" className="btn shrink-0 !min-h-[40px] !rounded-full !px-4 !py-2 text-[15px]" onClick={() => setNovoAberto(true)}>
            Novo hábito
          </button>
        </div>
      </header>

      {aviso && (
        <p className="erro mb-4 rounded-[14px] bg-[rgba(242,103,95,0.12)] px-4 py-2.5" role="alert">
          {aviso}
        </p>
      )}

      {habitos.length === 0 ? (
        <Cartao>
          <Vazio icone={<IconeCoracao tamanho={36} />} texto="Ainda não tem hábitos. Crie o primeiro: por exemplo, beber água todos os dias ou treinar 3 vezes por semana.">
            <button type="button" className="btn mt-3" onClick={() => setNovoAberto(true)}>
              Criar hábito
            </button>
          </Vazio>
        </Cartao>
      ) : (
        <>
          <div className="mb-5">
            <Segmentado
              rotulo="Vista"
              opcoes={[
                { valor: 'hoje', rotulo: 'Hoje' },
                { valor: 'historico', rotulo: 'Histórico' },
              ]}
              valor={vista}
              onChange={setVista}
            />
          </div>

          {vista === 'hoje' ? (
            <div className="flex flex-col gap-4">
              <Cartao titulo="Resumo" subtitulo="Os seus hábitos de saúde">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Metrica valor={`${feitosHoje}/${habitos.length}`} rotulo="Hoje" detalhe="com registo" tom="verde" icone={<IconeCheck tamanho={34} />} />
                  <Metrica valor={`${cumpridosJanela}`} rotulo="Cumpridos" detalhe="na janela atual" icone={<IconeCoracao tamanho={34} />} />
                  <Metrica
                    valor={maiorSeq ? String(maiorSeq.seq) : '0'}
                    rotulo="Maior sequência"
                    detalhe={maiorSeq && maiorSeq.seq > 0 ? `${unidadeSequencia(maiorSeq.estado?.frequencia, maiorSeq.seq)} · ${maiorSeq.goal.titulo}` : 'ainda sem sequência'}
                    tom="laranja"
                    icone={<IconeChama tamanho={34} />}
                  />
                  <Metrica valor={taxaMedia === null ? '—' : `${taxaMedia}%`} rotulo="Cumprimento" detalhe="média recente" tom="azul" icone={<IconeTendencia tamanho={34} />} />
                </div>
              </Cartao>

              <Cartao titulo="Hoje" subtitulo="Toque para registar">
                <ul className="flex flex-col gap-2">
                  {habitos.map((h) => (
                    <LinhaHoje
                      key={h.goal.id}
                      h={h}
                      ocupado={aGuardar === h.goal.id}
                      onAlternar={() => alternar(h)}
                      onRegistar={() => setRegistarEm(h.goal)}
                    />
                  ))}
                </ul>
              </Cartao>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {habitos.map((h) => (
                <CartaoHistorico key={h.goal.id} h={h} hoje={hoje} />
              ))}
            </div>
          )}

          <p className="subtitulo mt-6 text-center">
            Para mudar a meta, arquivar ou corrigir registos, use{' '}
            <Link href="/definicoes/objetivos" className="text-[var(--azul)]">
              Definições › Objetivos
            </Link>
            .
          </p>
        </>
      )}

      <Folha aberta={novoAberto} titulo="Novo hábito" onFechar={() => setNovoAberto(false)}>
        <NovoHabitoForm
          hoje={hoje}
          onGuardar={(o) =>
            executar('novo', async () => {
              await repo.criarObjetivo(o);
              setNovoAberto(false);
            })
          }
          ocupado={aGuardar === 'novo'}
        />
      </Folha>

      <Folha aberta={!!registarEm} titulo={registarEm ? registarEm.titulo : ''} onFechar={() => setRegistarEm(null)}>
        {registarEm && (
          <RegistarForm
            goal={registarEm}
            habito={habitos.find((h) => h.goal.id === registarEm.id)}
            ocupado={aGuardar === registarEm.id}
            onRegistar={(valor) =>
              executar(registarEm.id, async () => {
                await repo.registar({ goal_id: registarEm.id, data: hoje, valor, nota: '' });
                setRegistarEm(null);
              })
            }
            onDesfazer={() =>
              executar(registarEm.id, async () => {
                const positivos = registosPositivosDoDia(registarEm.id, dados.entries, hoje);
                const ultimo = positivos.sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
                if (ultimo) await repo.registar({ goal_id: registarEm.id, data: hoje, valor: 0, nota: 'Desfeito', substitui_id: ultimo.id });
                setRegistarEm(null);
              })
            }
          />
        )}
      </Folha>
    </div>
  );
}

/* ---------- Linha da vista "Hoje" ---------- */
function LinhaHoje({ h, ocupado, onAlternar, onRegistar }: { h: Habito; ocupado: boolean; onAlternar: () => void; onRegistar: () => void }) {
  const e = h.estado;
  const pct = e && e.alvo > 0 ? (e.realizado / e.alvo) * 100 : 0;
  const simNao = h.goal.tipo === 'sim_nao';
  const feito = h.hojeFeito > 0;
  const freq = e?.frequencia ?? 'diaria';
  const tom = e?.cumprida ? 'verde' : 'azul';
  const resumo = e
    ? simNao && freq === 'diaria'
      ? feito
        ? 'Feito hoje'
        : 'Por fazer hoje'
      : `${fmt(e.realizado)} de ${fmt(e.alvo)}${h.goal.unidade && !simNao ? ` ${h.goal.unidade}` : simNao ? ' vezes' : ''} ${POR[freq]}`
    : 'Sem meta ativa';

  return (
    <li className="bloco flex items-center gap-3.5 px-3.5 py-3">
      <Anel percentagem={pct} tamanho={44} espessura={5} tom={tom}>
        {e?.cumprida ? <IconeCheck tamanho={18} className="text-[var(--verde)]" /> : <span className="numero text-[11px] font-semibold">{Math.round(pct)}%</span>}
      </Anel>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[16px] font-medium">{h.goal.titulo}</div>
        <div className="etiqueta mt-0.5 flex items-center gap-2 truncate text-[13px]">
          <span className="truncate">{resumo}</span>
          {h.seq > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[var(--laranja)]">
              <IconeChama tamanho={13} />
              {h.seq}
            </span>
          )}
        </div>
      </div>
      {simNao ? (
        <button
          type="button"
          onClick={onAlternar}
          disabled={ocupado || !e}
          aria-pressed={feito}
          aria-label={feito ? `Desfazer ${h.goal.titulo} hoje` : `Marcar ${h.goal.titulo} como feito hoje`}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-all active:scale-95 disabled:opacity-40"
          style={feito ? { background: 'var(--verde)', color: '#0e2a1a' } : { boxShadow: 'inset 0 0 0 2px var(--surface-2)', color: 'var(--muted)' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5.5 12.5 4.2 4 8.8-9" />
          </svg>
        </button>
      ) : (
        <button
          type="button"
          onClick={onRegistar}
          disabled={ocupado || !e}
          aria-label={`Registar ${h.goal.titulo}`}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--azul-fundo)] text-[var(--azul)] transition-all active:scale-95 disabled:opacity-40"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      )}
    </li>
  );
}

/* ---------- Cartão da vista "Histórico" ---------- */
function CartaoHistorico({ h, hoje }: { h: Habito; hoje: string }) {
  const freq = h.estado?.frequencia ?? 'diaria';
  const alvo = h.estado ? `${fmt(h.estado.alvo)}${h.goal.tipo === 'numerico' && h.goal.unidade ? ` ${h.goal.unidade}` : h.goal.tipo === 'sim_nao' && h.estado.alvo !== 1 ? ' vezes' : h.goal.tipo === 'sim_nao' ? ' vez' : ''} ${ALVO_TEXTO[freq]}` : 'sem meta ativa';
  return (
    <Cartao titulo={h.goal.titulo} subtitulo={`Meta: ${alvo}`}>
      <CalendarioAtividade contagens={h.calendario} hoje={hoje} inicio={h.goal.data_inicio} tom={h.estado?.cumprida ? 'verde' : 'azul'} />
      <div className="mt-5 grid grid-cols-3 gap-2.5">
        <Indicador valor={String(h.seq)} rotulo={textoSequencia(freq, h.seq)} cor="var(--laranja)" />
        <Indicador valor={String(h.melhor)} rotulo="melhor sequência" />
        <Indicador
          valor={h.taxa.percentagem === null ? '—' : `${h.taxa.percentagem}%`}
          rotulo={h.taxa.total > 0 ? `${h.taxa.cumpridas}/${h.taxa.total} · ${TEXTO_TAXA[freq]}` : TEXTO_TAXA[freq]}
          cor="var(--azul)"
        />
      </div>
    </Cartao>
  );
}

function Indicador({ valor, rotulo, cor = 'var(--ink)' }: { valor: string; rotulo: string; cor?: string }) {
  return (
    <div className="bloco p-3">
      <div className="numero text-[22px] font-semibold leading-none" style={{ color: cor }}>
        {valor}
      </div>
      <div className="etiqueta mt-1.5 leading-tight">{rotulo}</div>
    </div>
  );
}

/* ---------- Registar quantidade ---------- */
function RegistarForm({
  goal,
  habito,
  ocupado,
  onRegistar,
  onDesfazer,
}: {
  goal: Goal;
  habito?: Habito;
  ocupado: boolean;
  onRegistar: (valor: number) => void;
  onDesfazer: () => void;
}) {
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const e = habito?.estado;
  const unidade = goal.unidade || 'unidades';

  function guardar(v: number) {
    const r = RegistoSchema.safeParse({ data: '2000-01-01', valor: v, nota: '' });
    if (!r.success) return setErro(r.error.issues[0].message);
    if (v === 0) return setErro('Indique um valor maior que zero');
    setErro(null);
    onRegistar(v);
  }

  return (
    <div className="flex flex-col gap-4">
      {e && (
        <p className="subtitulo">
          {fmt(e.realizado)} de {fmt(e.alvo)} {unidade} {POR[e.frequencia]}
          {habito && habito.hojeFeito > 0 ? ` · ${fmt(habito.hojeFeito)} hoje` : ''}
        </p>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="etiqueta">Quantidade ({unidade})</span>
        <input
          className="campo numero text-[20px]"
          inputMode="decimal"
          autoFocus
          value={valor}
          onChange={(ev) => setValor(ev.target.value)}
          onKeyDown={(ev) => ev.key === 'Enter' && guardar(num(valor))}
          placeholder="0"
        />
      </label>
      {erro && <p className="erro">{erro}</p>}
      <button type="button" className="btn w-full" disabled={ocupado} onClick={() => guardar(num(valor))}>
        Registar hoje
      </button>
      {habito && habito.hojeFeito > 0 && (
        <button type="button" className="btn-ghost w-full text-[var(--vermelho)]" disabled={ocupado} onClick={onDesfazer}>
          Desfazer o último registo de hoje
        </button>
      )}
    </div>
  );
}

/* ---------- Novo hábito ---------- */
function NovoHabitoForm({
  hoje,
  ocupado,
  onGuardar,
}: {
  hoje: string;
  ocupado: boolean;
  onGuardar: (o: Parameters<typeof repo.criarObjetivo>[0]) => void;
}) {
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<GoalTipo>('sim_nao');
  const [unidade, setUnidade] = useState('');
  const [frequencia, setFrequencia] = useState<'diaria' | 'semanal' | 'mensal'>('diaria');
  const [alvo, setAlvo] = useState('');
  const [inicio, setInicio] = useState(hoje);
  const [erro, setErro] = useState<string | null>(null);

  const alvoFixo = tipo === 'sim_nao' && frequencia === 'diaria';
  const rotuloAlvo =
    tipo === 'sim_nao'
      ? frequencia === 'semanal'
        ? 'Vezes por semana'
        : 'Vezes por mês'
      : `Quantidade ${ALVO_TEXTO[frequencia]}${unidade ? ` (${unidade})` : ''}`;

  function guardar() {
    const r = NovoObjetivoSchema.safeParse({
      modulo: MODULO,
      titulo,
      tipo,
      unidade: tipo === 'sim_nao' ? '' : unidade,
      data_inicio: inicio,
      data_fim: null,
      frequencia,
      alvo: alvoFixo ? 1 : num(alvo),
    });
    if (!r.success) return setErro(r.error.issues[0].message);
    if (r.data.alvo <= 0) return setErro('O alvo tem de ser maior que zero');
    setErro(null);
    onGuardar(r.data);
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="etiqueta">Nome</span>
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Beber 2 litros de água" autoFocus />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="etiqueta">Como regista</span>
        <Segmentado
          rotulo="Tipo de registo"
          opcoes={[
            { valor: 'sim_nao', rotulo: 'Feito / não feito' },
            { valor: 'numerico', rotulo: 'Quantidade' },
          ]}
          valor={tipo}
          onChange={setTipo}
        />
      </div>

      {tipo === 'numerico' && (
        <label className="flex flex-col gap-1.5">
          <span className="etiqueta">Unidade</span>
          <input className="campo" value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder="Ex.: copos, km, minutos" />
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <span className="etiqueta">Frequência</span>
        <Segmentado
          rotulo="Frequência"
          opcoes={[
            { valor: 'diaria', rotulo: 'Diária' },
            { valor: 'semanal', rotulo: 'Semanal' },
            { valor: 'mensal', rotulo: 'Mensal' },
          ]}
          valor={frequencia}
          onChange={setFrequencia}
        />
      </div>

      {alvoFixo ? (
        <p className="subtitulo">Meta: uma vez por dia.</p>
      ) : (
        <label className="flex flex-col gap-1.5">
          <span className="etiqueta">{rotuloAlvo}</span>
          <input className="campo numero" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder={tipo === 'sim_nao' ? '3' : '0'} />
        </label>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="etiqueta">Começa em</span>
        <input className="campo" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
      </label>

      {erro && <p className="erro">{erro}</p>}
      <button type="button" className="btn w-full" disabled={ocupado} onClick={guardar}>
        Criar hábito
      </button>
    </div>
  );
}
