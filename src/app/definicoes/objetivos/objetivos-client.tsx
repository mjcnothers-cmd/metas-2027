'use client';

import { useMemo, useState } from 'react';
import { useDados } from '@/components/use-dados';
import { Campo, Erro } from '@/components/campos';
import { repo } from '@/lib/data';
import { FREQUENCIAS, MODULOS, type Frequencia, type Goal, type GoalEntry, type GoalPeriod, type GoalTipo } from '@/lib/types';
import { estado, progresso, registosEfetivos } from '@/lib/domain/goals';
import { hojeISO } from '@/lib/hoje';
import { NovoObjetivoSchema, NovoPeriodoSchema, RegistoSchema } from '@/lib/validacao';

const nomeModulo = (k: string) => MODULOS.find((m) => m.key === k)?.nome ?? k;
const nomeFreq = (f: Frequencia) => FREQUENCIAS.find((x) => x.value === f)?.label ?? f;
const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));

type Mensagem = { tipo: 'ok' | 'erro'; texto: string } | null;

export function ObjetivosClient() {
  const { dados, erro: erroCarga, recarregar } = useDados();
  const [mostrarArquivados, setMostrarArquivados] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [mostrarNovo, setMostrarNovo] = useState(false);

  if (erroCarga) return <p className="erro">{erroCarga}</p>;
  if (!dados) return <p className="text-[var(--muted)]">A carregar…</p>;

  const hoje = hojeISO();
  const lista = dados.goals.filter((g) => (mostrarArquivados ? !!g.arquivado_em : !g.arquivado_em));

  async function executar(fn: () => Promise<void>, sucesso: string) {
    setMensagem(null);
    try {
      await fn();
      setMensagem({ tipo: 'ok', texto: sucesso });
      await recarregar();
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Não foi possível guardar.' });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button className={mostrarArquivados ? 'btn-ghost' : 'btn'} onClick={() => setMostrarArquivados(false)}>Ativos</button>
          <button className={mostrarArquivados ? 'btn' : 'btn-ghost'} onClick={() => setMostrarArquivados(true)}>Arquivados</button>
        </div>
        <button className="btn" onClick={() => setMostrarNovo((v) => !v)}>{mostrarNovo ? 'Fechar' : '+ Novo objetivo'}</button>
      </header>

      {mensagem && (
        <p role="status" className={mensagem.tipo === 'ok' ? 'text-[var(--ok)]' : 'erro'}>{mensagem.texto}</p>
      )}

      {mostrarNovo && (
        <NovoObjetivoForm
          onGuardar={(dadosNovos) =>
            executar(() => repo.criarObjetivo(dadosNovos), 'Objetivo criado.').then(() => setMostrarNovo(false))
          }
        />
      )}

      {lista.length === 0 && (
        <div className="glass p-6 text-[var(--muted)]">
          {mostrarArquivados ? 'Não há objetivos arquivados.' : 'Ainda não há objetivos. Crie o primeiro com "+ Novo objetivo".'}
        </div>
      )}

      {lista.map((g) => (
        <ObjetivoCartao
          key={g.id}
          goal={g}
          periods={dados.periods.filter((p) => p.goal_id === g.id)}
          entries={dados.entries.filter((e) => e.goal_id === g.id)}
          audit={dados.audit.filter((a) => a.entidade_id === g.id || dados.periods.some((p) => p.goal_id === g.id && p.id === a.entidade_id))}
          hoje={hoje}
          aberto={aberto === g.id}
          onAbrir={() => setAberto(aberto === g.id ? null : g.id)}
          onAcao={executar}
        />
      ))}
    </div>
  );
}

function NovoObjetivoForm({ onGuardar }: { onGuardar: (d: Parameters<typeof repo.criarObjetivo>[0]) => Promise<void> }) {
  const [v, setV] = useState({
    modulo: MODULOS[0].key, titulo: '', tipo: 'numerico' as GoalTipo, unidade: '',
    data_inicio: '2027-01-01', data_fim: '', frequencia: 'semanal' as Frequencia, alvo: '',
  });
  const [erro, setErro] = useState<string | null>(null);

  async function submeter(e: React.FormEvent) {
    e.preventDefault();
    const r = NovoObjetivoSchema.safeParse({
      ...v, alvo: num(v.alvo), data_fim: v.data_fim || null,
    });
    if (!r.success) return setErro(r.error.issues[0].message);
    setErro(null);
    await onGuardar(r.data);
  }

  return (
    <form onSubmit={submeter} className="glass grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
      <h2 className="text-lg font-semibold md:col-span-2">Novo objetivo</h2>
      <Campo rotulo="Título" id="n-titulo"><input id="n-titulo" className="campo" value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} /></Campo>
      <Campo rotulo="Módulo" id="n-modulo"><select id="n-modulo" className="campo" value={v.modulo} onChange={(e) => setV({ ...v, modulo: e.target.value })}>{MODULOS.map((m) => <option key={m.key} value={m.key}>{m.nome}</option>)}</select></Campo>
      <Campo rotulo="Tipo" id="n-tipo"><select id="n-tipo" className="campo" value={v.tipo} onChange={(e) => setV({ ...v, tipo: e.target.value as GoalTipo })}><option value="numerico">Numérico</option><option value="sim_nao">Sim/não</option></select></Campo>
      <Campo rotulo="Unidade (ex.: treinos, €, livros)" id="n-unidade"><input id="n-unidade" className="campo" value={v.unidade} onChange={(e) => setV({ ...v, unidade: e.target.value })} /></Campo>
      <Campo rotulo="Frequência" id="n-freq"><select id="n-freq" className="campo" value={v.frequencia} onChange={(e) => setV({ ...v, frequencia: e.target.value as Frequencia })}>{FREQUENCIAS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select></Campo>
      <Campo rotulo="Alvo por período" id="n-alvo"><input id="n-alvo" inputMode="decimal" className="campo" value={v.alvo} onChange={(e) => setV({ ...v, alvo: e.target.value })} /></Campo>
      <Campo rotulo="Data de início" id="n-inicio"><input id="n-inicio" type="date" className="campo" value={v.data_inicio} onChange={(e) => setV({ ...v, data_inicio: e.target.value })} /></Campo>
      <Campo rotulo="Data de conclusão (opcional)" id="n-fim"><input id="n-fim" type="date" className="campo" value={v.data_fim} onChange={(e) => setV({ ...v, data_fim: e.target.value })} /></Campo>
      <div className="md:col-span-2 flex flex-col gap-2">
        <Erro texto={erro} />
        <button className="btn w-fit" type="submit">Guardar objetivo</button>
      </div>
    </form>
  );
}

interface CartaoProps {
  goal: Goal;
  periods: GoalPeriod[];
  entries: GoalEntry[];
  audit: { id: number; campo: string; valor_anterior: string | null; valor_novo: string | null; alterado_em: string }[];
  hoje: string;
  aberto: boolean;
  onAbrir: () => void;
  onAcao: (fn: () => Promise<void>, sucesso: string) => Promise<void>;
}

function ObjetivoCartao({ goal, periods, entries, audit, hoje, aberto, onAbrir, onAcao }: CartaoProps) {
  const p = useMemo(() => progresso(goal, periods, entries, hoje), [goal, periods, entries, hoje]);
  const periodoAtual = periods.find((x) => x.inicio <= hoje && (x.fim === null || x.fim >= hoje));
  const efetivos = registosEfetivos(entries);

  return (
    <article className="glass flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{goal.titulo}</h2>
            {goal.arquivado_em && <span className="tag">Arquivado</span>}
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-sm text-[var(--muted)]">
            <span className="tag">{nomeModulo(goal.modulo)}</span>
            {periodoAtual ? (
              <span>{periodoAtual.alvo} {goal.unidade} · {nomeFreq(periodoAtual.frequencia).toLowerCase()}</span>
            ) : (
              <span>Sem período ativo hoje</span>
            )}
            <span>Início {goal.data_inicio}{goal.data_fim ? ` · Fim ${goal.data_fim}` : ''}</span>
          </div>
        </div>
        <span className="tag">{estado(p)}</span>
      </div>

      {!p.semPeriodo && (
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span>Esta {p.janela.inicio === p.janela.fim ? 'data' : 'janela'}: {p.realizado} de {p.alvo} {goal.unidade}</span>
            <span className="text-[var(--muted)]">{Math.round(p.percentagem)}%</span>
          </div>
          <div className="barra"><div style={{ width: `${p.percentagem}%` }} /></div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={onAbrir} aria-expanded={aberto}>{aberto ? 'Fechar detalhe' : 'Detalhe e registos'}</button>
        {!goal.arquivado_em && (
          <button className="btn-ghost" onClick={() => {
            const v = window.prompt(`Novo valor atual (${goal.unidade || 'valor'}) para registar hoje`, '');
            if (v === null) return;
            const r = RegistoSchema.safeParse({ data: hojeISO(), valor: num(v), nota: '' });
            if (!r.success) return window.alert(r.error.issues[0].message);
            onAcao(() => repo.registar({ goal_id: goal.id, ...r.data }), 'Registo guardado.');
          }}>Registar hoje</button>
        )}
        <button className="btn-ghost" onClick={() => onAcao(() => repo.arquivar(goal.id, !goal.arquivado_em), goal.arquivado_em ? 'Objetivo reativado.' : 'Objetivo arquivado. Os registos mantêm-se.')}>
          {goal.arquivado_em ? 'Reativar' : 'Arquivar'}
        </button>
        <button className="btn-ghost btn-perigo" onClick={() => {
          if (!window.confirm(`Eliminar "${goal.titulo}"? Só é possível se não tiver registos.`)) return;
          onAcao(() => repo.eliminar(goal.id), 'Objetivo eliminado.');
        }}>Eliminar</button>
      </div>

      {aberto && (
        <DetalheObjetivo goal={goal} periods={periods} entries={entries} audit={audit} onAcao={onAcao} />
      )}
      {!aberto && efetivos.length > 0 && <p className="text-xs text-[var(--muted)]">{efetivos.length} registo(s) válidos.</p>}
    </article>
  );
}

function DetalheObjetivo({ goal, periods, entries, audit, onAcao }: Pick<CartaoProps, 'goal' | 'periods' | 'entries' | 'audit' | 'onAcao'>) {
  const [editar, setEditar] = useState(false);
  const [novoPeriodo, setNovoPeriodo] = useState(false);
  const [corrigir, setCorrigir] = useState<GoalEntry | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ed, setEd] = useState({ titulo: goal.titulo, modulo: goal.modulo, unidade: goal.unidade, data_fim: goal.data_fim ?? '' });
  const [np, setNp] = useState({ inicio: hojeISO(), frequencia: 'semanal' as Frequencia, alvo: '' });
  const [reg, setReg] = useState({ data: hojeISO(), valor: '', nota: '' });
  const efetivos = registosEfetivos(entries).sort((a, b) => b.data.localeCompare(a.data));
  const periodosOrdenados = [...periods].sort((a, b) => b.inicio.localeCompare(a.inicio));

  return (
    <div className="flex flex-col gap-5 border-t border-[var(--line)] pt-4">
      <Erro texto={erro} />

      {/* Edição */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Dados do objetivo</h3>
          <button className="btn-ghost" onClick={() => setEditar((v) => !v)}>{editar ? 'Cancelar' : 'Editar'}</button>
        </div>
        {editar && (
          <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            setErro(null);
            if (!ed.titulo.trim()) return setErro('Indique um título.');
            if (ed.data_fim && ed.data_fim < goal.data_inicio) return setErro('A data de fim não pode ser anterior ao início.');
            onAcao(() => repo.atualizarObjetivo(goal.id, {
              titulo: ed.titulo.trim(), modulo: ed.modulo, unidade: ed.unidade.trim(), data_fim: ed.data_fim || null,
            }), 'Alterações guardadas.').then(() => setEditar(false));
          }}>
            <Campo rotulo="Título" id={`e-t-${goal.id}`}><input id={`e-t-${goal.id}`} className="campo" value={ed.titulo} onChange={(e) => setEd({ ...ed, titulo: e.target.value })} /></Campo>
            <Campo rotulo="Módulo" id={`e-m-${goal.id}`}><select id={`e-m-${goal.id}`} className="campo" value={ed.modulo} onChange={(e) => setEd({ ...ed, modulo: e.target.value })}>{MODULOS.map((m) => <option key={m.key} value={m.key}>{m.nome}</option>)}</select></Campo>
            <Campo rotulo="Unidade" id={`e-u-${goal.id}`}><input id={`e-u-${goal.id}`} className="campo" value={ed.unidade} onChange={(e) => setEd({ ...ed, unidade: e.target.value })} /></Campo>
            <Campo rotulo="Data de conclusão" id={`e-f-${goal.id}`}><input id={`e-f-${goal.id}`} type="date" className="campo" value={ed.data_fim} onChange={(e) => setEd({ ...ed, data_fim: e.target.value })} /></Campo>
            <button className="btn w-fit" type="submit">Guardar alterações</button>
          </form>
        )}
      </section>

      {/* Períodos (metas por período, ex.: 3 → 4 treinos por semana) */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Metas por período</h3>
          <button className="btn-ghost" onClick={() => setNovoPeriodo((v) => !v)}>{novoPeriodo ? 'Cancelar' : 'Nova meta a partir de…'}</button>
        </div>
        <ul className="flex flex-col gap-1 text-sm">
          {periodosOrdenados.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2">
              <span>{p.inicio} → {p.fim ?? 'sem fim'}</span>
              <span>{p.alvo} {goal.unidade} · {nomeFreq(p.frequencia).toLowerCase()}</span>
            </li>
          ))}
          {periods.length === 0 && <li className="text-[var(--muted)]">Sem períodos.</li>}
        </ul>
        {novoPeriodo && (
          <form className="grid grid-cols-1 gap-3 md:grid-cols-3" onSubmit={(e) => {
            e.preventDefault();
            setErro(null);
            const r = NovoPeriodoSchema.safeParse({ inicio: np.inicio, frequencia: np.frequencia, alvo: num(np.alvo) });
            if (!r.success) return setErro(r.error.issues[0].message);
            onAcao(() => repo.novoPeriodo(goal.id, r.data.inicio, r.data.frequencia, r.data.alvo), 'Nova meta registada. O período anterior foi fechado.').then(() => setNovoPeriodo(false));
          }}>
            <Campo rotulo="Começa em" id={`p-i-${goal.id}`}><input id={`p-i-${goal.id}`} type="date" className="campo" value={np.inicio} onChange={(e) => setNp({ ...np, inicio: e.target.value })} /></Campo>
            <Campo rotulo="Frequência" id={`p-f-${goal.id}`}><select id={`p-f-${goal.id}`} className="campo" value={np.frequencia} onChange={(e) => setNp({ ...np, frequencia: e.target.value as Frequencia })}>{FREQUENCIAS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select></Campo>
            <Campo rotulo={`Alvo (${goal.unidade || 'valor'})`} id={`p-a-${goal.id}`}><input id={`p-a-${goal.id}`} inputMode="decimal" className="campo" value={np.alvo} onChange={(e) => setNp({ ...np, alvo: e.target.value })} /></Campo>
            <button className="btn w-fit md:col-span-3" type="submit">Guardar nova meta</button>
          </form>
        )}
      </section>

      {/* Registos e correções */}
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Registos</h3>
        <form className="grid grid-cols-1 gap-3 md:grid-cols-4" onSubmit={(e) => {
          e.preventDefault();
          setErro(null);
          const r = RegistoSchema.safeParse({ data: reg.data, valor: num(reg.valor), nota: reg.nota });
          if (!r.success) return setErro(r.error.issues[0].message);
          onAcao(() => repo.registar({ goal_id: goal.id, ...r.data }), 'Registo guardado.').then(() => setReg({ data: hojeISO(), valor: '', nota: '' }));
        }}>
          <Campo rotulo="Data" id={`r-d-${goal.id}`}><input id={`r-d-${goal.id}`} type="date" className="campo" value={reg.data} onChange={(e) => setReg({ ...reg, data: e.target.value })} /></Campo>
          <Campo rotulo={`Valor (${goal.unidade || 'valor'})`} id={`r-v-${goal.id}`}><input id={`r-v-${goal.id}`} inputMode="decimal" className="campo" value={reg.valor} onChange={(e) => setReg({ ...reg, valor: e.target.value })} /></Campo>
          <Campo rotulo="Nota" id={`r-n-${goal.id}`}><input id={`r-n-${goal.id}`} className="campo" value={reg.nota} onChange={(e) => setReg({ ...reg, nota: e.target.value })} /></Campo>
          <button className="btn self-end" type="submit">Registar</button>
        </form>

        {corrigir && (
          <CorrecaoForm
            registo={corrigir}
            unidade={goal.unidade}
            onCancelar={() => setCorrigir(null)}
            onGuardar={(valor, nota) => onAcao(() => repo.registar({ goal_id: goal.id, data: corrigir.data, valor, nota, substitui_id: corrigir.id }), 'Correção registada. O registo original fica guardado.').then(() => setCorrigir(null))}
          />
        )}

        <ul className="flex flex-col gap-1 text-sm">
          {efetivos.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2">
              <span>{r.data} · <strong>{r.valor}</strong> {goal.unidade}{r.nota ? ` · ${r.nota}` : ''}</span>
              <button className="btn-ghost text-xs" onClick={() => setCorrigir(r)}>Corrigir</button>
            </li>
          ))}
          {efetivos.length === 0 && <li className="text-[var(--muted)]">Ainda não há registos.</li>}
        </ul>
      </section>

      {/* Histórico de alterações */}
      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">Histórico de alterações</h3>
        <ul className="flex max-h-60 flex-col gap-1 overflow-auto text-xs text-[var(--muted)]">
          {audit.length === 0 && <li>Sem alterações registadas.</li>}
          {audit.map((a) => (
            <li key={a.id}>
              {new Date(a.alterado_em).toLocaleString('pt-PT')} · {a.campo.replace(/^_/, '')}: {a.valor_anterior ?? '—'} → {a.valor_novo ?? '—'}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CorrecaoForm({ registo, unidade, onCancelar, onGuardar }: {
  registo: GoalEntry; unidade: string; onCancelar: () => void; onGuardar: (valor: number, nota: string) => Promise<void>;
}) {
  const [valor, setValor] = useState(String(registo.valor));
  const [nota, setNota] = useState(`Correção de ${registo.valor} em ${registo.data}`);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <form className="glass grid grid-cols-1 gap-3 p-4 md:grid-cols-3" onSubmit={async (e) => {
      e.preventDefault();
      const r = RegistoSchema.safeParse({ data: registo.data, valor: num(valor), nota });
      if (!r.success) return setErro(r.error.issues[0].message);
      await onGuardar(r.data.valor, r.data.nota);
    }}>
      <p className="md:col-span-3 text-sm">A corrigir o registo de {registo.data}. O valor original fica no histórico.</p>
      <Campo rotulo={`Novo valor (${unidade || 'valor'})`} id={`c-v-${registo.id}`}><input id={`c-v-${registo.id}`} inputMode="decimal" className="campo" value={valor} onChange={(e) => setValor(e.target.value)} /></Campo>
      <Campo rotulo="Motivo" id={`c-n-${registo.id}`}><input id={`c-n-${registo.id}`} className="campo" value={nota} onChange={(e) => setNota(e.target.value)} /></Campo>
      <div className="flex items-end gap-2">
        <button className="btn" type="submit">Guardar correção</button>
        <button className="btn-ghost" type="button" onClick={onCancelar}>Cancelar</button>
      </div>
      <Erro texto={erro} />
    </form>
  );
}
