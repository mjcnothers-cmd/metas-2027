'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useDados } from '@/components/use-dados';
import { Aviso, BotaoTopo, Cabecalho, Formulario, Rotulo, dataLonga, eur, fmt, num, useExecutar } from '@/components/formularios';
import { Anel, Cartao, Folha, Metrica, Segmentado, Vazio } from '@/components/ui';
import { IconePasta } from '@/components/icones';
import { repo } from '@/lib/data';
import type { NovoItem, NovoObjetivo } from '@/lib/data/repo';
import { FREQUENCIAS } from '@/lib/types';
import type { Frequencia, Goal, Item, ItemEstado } from '@/lib/types';
import { progresso } from '@/lib/domain/goals';
import { NovoObjetivoSchema } from '@/lib/validacao';
import { hojeISO } from '@/lib/hoje';

export interface ConfigModulo {
  modulo: string;
  titulo: string;
  sobre: string;
  /** Nome de cada item (singular/plural), ex.: "curso"/"cursos". */
  item: string;
  itens: string;
  exemploItem: string;
  /** Rótulo do valor (custo, orçamento…) ou null para ocultar. */
  rotuloValor: string | null;
  exemploObjetivo: string;
}

const ESTADOS: { valor: ItemEstado; rotulo: string }[] = [
  { valor: 'por_iniciar', rotulo: 'Por iniciar' },
  { valor: 'em_curso', rotulo: 'Em curso' },
  { valor: 'concluido', rotulo: 'Concluído' },
];
const COR_ESTADO: Record<ItemEstado, string> = { por_iniciar: 'var(--muted)', em_curso: 'var(--azul)', concluido: 'var(--verde)' };
const POR: Record<Frequencia, string> = { diaria: 'hoje', semanal: 'esta semana', mensal: 'este mês', anual: 'este ano', unica: 'no total' };

type FolhaModulo = { tipo: 'item'; edita?: Item } | { tipo: 'objetivo' } | { tipo: 'registar'; goal: Goal };

export function ModuloClient({ config }: { config: ConfigModulo }) {
  const { dados, erro, recarregar } = useDados();
  const { ocupado, aviso, executar } = useExecutar(recarregar);
  const [folha, setFolha] = useState<FolhaModulo | null>(null);
  const [filtro, setFiltro] = useState<'ativos' | 'concluido' | 'todos'>('ativos');
  const hoje = dados ? hojeISO() : '';

  const objetivos = useMemo(() => {
    if (!dados || !hoje) return [];
    return dados.goals
      .filter((g) => g.modulo === config.modulo && !g.arquivado_em)
      .map((g) => ({ goal: g, p: progresso(g, dados.periods, dados.entries, hoje), freq: dados.periods.filter((x) => x.goal_id === g.id).sort((a, b) => b.inicio.localeCompare(a.inicio))[0]?.frequencia ?? 'unica' }));
  }, [dados, hoje, config.modulo]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const todos = dados.itens.filter((i) => i.modulo === config.modulo && !i.arquivado_em);
  const itens = todos
    .filter((i) => (filtro === 'todos' ? true : filtro === 'concluido' ? i.estado === 'concluido' : i.estado !== 'concluido'))
    .sort((a, b) => (a.estado === 'em_curso' ? -1 : 0) - (b.estado === 'em_curso' ? -1 : 0) || (a.data_inicio ?? '9').localeCompare(b.data_inicio ?? '9'));
  const concluidos = todos.filter((i) => i.estado === 'concluido').length;
  const emCurso = todos.filter((i) => i.estado === 'em_curso').length;
  const valorTotal = todos.reduce((s, i) => s + (i.valor ?? 0), 0);
  const fechar = () => setFolha(null);
  const guardar = (chave: string, acao: () => Promise<void>) => executar(chave, acao).then((ok) => ok && fechar());

  return (
    <div>
      <Cabecalho titulo={config.titulo} sobre={config.sobre} acao={<BotaoTopo onClick={() => setFolha({ tipo: 'item' })}>Novo</BotaoTopo>} />
      <Aviso texto={aviso} />

      <div className="flex flex-col gap-4">
        {todos.length > 0 && (
          <div className={`grid gap-2.5 ${config.rotuloValor ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3'}`}>
            <Metrica valor={String(todos.length)} rotulo={config.itens.replace(/^./, (c) => c.toUpperCase())} />
            <Metrica valor={String(emCurso)} rotulo="Em curso" tom="azul" />
            <Metrica valor={String(concluidos)} rotulo="Concluídos" tom="verde" />
            {config.rotuloValor && <Metrica valor={eur(valorTotal, true)} rotulo={config.rotuloValor} detalhe="soma" tom="roxo" />}
          </div>
        )}

        <Cartao
          titulo="Objetivos"
          subtitulo={objetivos.length ? 'Progresso na janela atual' : undefined}
          acao={<button type="button" className="text-[15px] text-[var(--azul)]" onClick={() => setFolha({ tipo: 'objetivo' })}>+ Objetivo</button>}
        >
          {objetivos.length === 0 ? (
            <p className="subtitulo">Sem objetivos nesta área. Ex.: {config.exemploObjetivo}.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {objetivos.map(({ goal, p, freq }) => (
                <li key={goal.id} className="bloco flex items-center gap-3.5 px-3.5 py-3">
                  <Anel percentagem={p.percentagem} tamanho={46} espessura={5} tom={p.cumprido ? 'verde' : 'azul'}>
                    <span className="numero text-[11px] font-semibold">{Math.round(p.percentagem)}%</span>
                  </Anel>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-medium">{goal.titulo}</div>
                    <div className="etiqueta mt-0.5 truncate text-[13px]">
                      {p.semPeriodo ? 'Sem meta ativa' : `${fmt(p.realizado)} de ${fmt(p.alvo)}${goal.unidade ? ` ${goal.unidade}` : ''} ${POR[freq]}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={p.semPeriodo}
                    onClick={() => setFolha({ tipo: 'registar', goal })}
                    aria-label={`Registar ${goal.titulo}`}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--azul-fundo)] text-[var(--azul)] active:scale-95 disabled:opacity-40"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo={config.itens.replace(/^./, (c) => c.toUpperCase())}>
          {todos.length === 0 ? (
            <Vazio icone={<IconePasta tamanho={34} />} texto={`Ainda sem ${config.itens}. Ex.: ${config.exemploItem}.`}>
              <button type="button" className="btn mt-3" onClick={() => setFolha({ tipo: 'item' })}>
                Adicionar {config.item}
              </button>
            </Vazio>
          ) : (
            <>
              <div className="mb-3">
                <Segmentado
                  rotulo="Filtro"
                  opcoes={[
                    { valor: 'ativos', rotulo: 'Ativos' },
                    { valor: 'concluido', rotulo: 'Concluídos' },
                    { valor: 'todos', rotulo: 'Todos' },
                  ]}
                  valor={filtro}
                  onChange={setFiltro}
                />
              </div>
              {itens.length === 0 ? (
                <p className="subtitulo">Nada para mostrar.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {itens.map((i) => (
                    <li key={i.id}>
                      <button type="button" className="bloco w-full px-3.5 py-3 text-left transition-colors hover:bg-[var(--surface-2)]" onClick={() => setFolha({ tipo: 'item', edita: i })}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate text-[16px] font-medium">{i.titulo}</div>
                            <div className="etiqueta mt-0.5 truncate text-[13px]">
                              <span style={{ color: COR_ESTADO[i.estado] }}>{ESTADOS.find((e) => e.valor === i.estado)?.rotulo}</span>
                              {i.data_inicio && ` · ${dataLonga(i.data_inicio)}`}
                              {i.data_fim && ` → ${dataLonga(i.data_fim)}`}
                            </div>
                          </div>
                          {config.rotuloValor && i.valor !== null && <span className="numero shrink-0 text-[15px]">{eur(i.valor)}</span>}
                        </div>
                        <div className="barra mt-2.5">
                          <div style={{ width: `${i.progresso}%`, background: i.estado === 'concluido' ? 'var(--verde)' : undefined }} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Cartao>

        <p className="subtitulo text-center">
          Para editar metas e corrigir registos, use{' '}
          <Link href="/definicoes/objetivos" className="text-[var(--azul)]">
            Definições › Objetivos
          </Link>
          .
        </p>
      </div>

      <Folha aberta={folha?.tipo === 'item'} titulo={folha?.tipo === 'item' && folha.edita ? 'Editar' : `Novo: ${config.item}`} onFechar={fechar}>
        {folha?.tipo === 'item' && (
          <ItemForm
            config={config}
            edita={folha.edita}
            ocupado={ocupado === 'item'}
            onGuardar={(i) => guardar('item', () => (folha.edita ? repo.atualizarItem(folha.edita.id, i) : repo.criarItem(i)))}
            onArquivar={folha.edita ? () => guardar('item', () => repo.arquivarItem(folha.edita!.id, true)) : undefined}
          />
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'objetivo'} titulo="Novo objetivo" onFechar={fechar}>
        {folha?.tipo === 'objetivo' && <ObjetivoForm config={config} hoje={hoje} ocupado={ocupado === 'obj'} onGuardar={(o) => guardar('obj', () => repo.criarObjetivo(o))} />}
      </Folha>

      <Folha aberta={folha?.tipo === 'registar'} titulo={folha?.tipo === 'registar' ? folha.goal.titulo : ''} onFechar={fechar}>
        {folha?.tipo === 'registar' && (
          <RegistoForm
            goal={folha.goal}
            hoje={hoje}
            ocupado={ocupado === 'reg'}
            onGuardar={(data, valor, nota) => guardar('reg', () => repo.registar({ goal_id: folha.goal.id, data, valor, nota }))}
          />
        )}
      </Folha>
    </div>
  );
}

function ItemForm({ config, edita, ocupado, onGuardar, onArquivar }: { config: ConfigModulo; edita?: Item; ocupado: boolean; onGuardar: (i: NovoItem) => void; onArquivar?: () => void }) {
  const [titulo, setTitulo] = useState(edita?.titulo ?? '');
  const [estado, setEstado] = useState<ItemEstado>(edita?.estado ?? 'por_iniciar');
  const [inicio, setInicio] = useState(edita?.data_inicio ?? '');
  const [fim, setFim] = useState(edita?.data_fim ?? '');
  const [valor, setValor] = useState(edita?.valor != null ? String(edita.valor).replace('.', ',') : '');
  const [prog, setProg] = useState(edita?.progresso ?? 0);
  const [nota, setNota] = useState(edita?.nota ?? '');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={edita ? 'Guardar' : 'Adicionar'}
      onSubmeter={() => {
        const v = valor.trim() === '' ? null : num(valor);
        if (!titulo.trim()) return setErro('Indique o título');
        if (v !== null && !(v >= 0)) return setErro('Valor inválido');
        if (inicio && fim && fim < inicio) return setErro('A data de fim tem de ser igual ou posterior ao início');
        if (nota.length > 1000) return setErro('Nota com no máximo 1000 caracteres');
        setErro(null);
        onGuardar({
          modulo: config.modulo,
          titulo: titulo.trim(),
          estado,
          data_inicio: inicio || null,
          data_fim: fim || null,
          valor: config.rotuloValor ? v : null,
          progresso: estado === 'concluido' ? 100 : prog,
          nota: nota.trim(),
        });
      }}
    >
      <Rotulo texto="Título">
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder={`Ex.: ${config.exemploItem}`} autoFocus={!edita} />
      </Rotulo>
      <Segmentado rotulo="Estado" opcoes={ESTADOS} valor={estado} onChange={(e) => { setEstado(e); if (e === 'concluido') setProg(100); if (e === 'por_iniciar') setProg(0); }} />
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Início">
          <input className="campo" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Fim / prazo">
          <input className="campo" type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
        </Rotulo>
      </div>
      {estado === 'em_curso' && (
        <Rotulo texto={`Progresso: ${prog}%`}>
          <input type="range" min={0} max={100} step={5} value={prog} onChange={(e) => setProg(Number(e.target.value))} className="w-full accent-[var(--azul)]" />
        </Rotulo>
      )}
      {config.rotuloValor && (
        <Rotulo texto={`${config.rotuloValor} (€, opcional)`}>
          <input className="campo numero" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
        </Rotulo>
      )}
      <Rotulo texto="Notas (opcional)">
        <textarea className="campo min-h-[72px]" value={nota} onChange={(e) => setNota(e.target.value)} />
      </Rotulo>
      {onArquivar && (
        <button type="button" className="btn-ghost w-full text-[var(--muted)]" disabled={ocupado} onClick={onArquivar}>
          Arquivar
        </button>
      )}
    </Formulario>
  );
}

function ObjetivoForm({ config, hoje, ocupado, onGuardar }: { config: ConfigModulo; hoje: string; ocupado: boolean; onGuardar: (o: NovoObjetivo) => void }) {
  const [titulo, setTitulo] = useState('');
  const [unidade, setUnidade] = useState('');
  const [frequencia, setFrequencia] = useState<Frequencia>('mensal');
  const [alvo, setAlvo] = useState('');
  const [inicio, setInicio] = useState(hoje);
  const [fim, setFim] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Criar objetivo"
      onSubmeter={() => {
        const r = NovoObjetivoSchema.safeParse({ modulo: config.modulo, titulo, tipo: 'numerico', unidade, data_inicio: inicio, data_fim: fim || null, frequencia, alvo: num(alvo) });
        if (!r.success) return setErro(r.error.issues[0].message);
        if (r.data.alvo <= 0) return setErro('O alvo tem de ser maior que zero');
        setErro(null);
        onGuardar(r.data);
      }}
    >
      <Rotulo texto="Objetivo">
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder={`Ex.: ${config.exemploObjetivo}`} autoFocus />
      </Rotulo>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Alvo">
          <input className="campo numero" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder="0" />
        </Rotulo>
        <Rotulo texto="Unidade">
          <input className="campo" value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder="horas, livros…" />
        </Rotulo>
      </div>
      <Rotulo texto="Frequência">
        <select className="campo" value={frequencia} onChange={(e) => setFrequencia(e.target.value as Frequencia)}>
          {FREQUENCIAS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </Rotulo>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Início">
          <input className="campo" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Fim (opcional)">
          <input className="campo" type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
        </Rotulo>
      </div>
    </Formulario>
  );
}

function RegistoForm({ goal, hoje, ocupado, onGuardar }: { goal: Goal; hoje: string; ocupado: boolean; onGuardar: (data: string, valor: number, nota: string) => void }) {
  const [data, setData] = useState(hoje);
  const [valor, setValor] = useState('');
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Registar"
      onSubmeter={() => {
        const v = num(valor);
        if (!(v > 0)) return setErro('Indique um valor maior que zero');
        if (data > hoje) return setErro('A data não pode ser futura');
        if (data < goal.data_inicio) return setErro('A data é anterior ao início do objetivo');
        if (nota.length > 500) return setErro('Nota com no máximo 500 caracteres');
        setErro(null);
        onGuardar(data, v, nota.trim());
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto={`Quantidade${goal.unidade ? ` (${goal.unidade})` : ''}`}>
          <input className="campo numero text-[20px]" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0" autoFocus />
        </Rotulo>
        <Rotulo texto="Data">
          <input className="campo" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} />
        </Rotulo>
      </div>
      <Rotulo texto="Nota (opcional)">
        <input className="campo" value={nota} onChange={(e) => setNota(e.target.value)} />
      </Rotulo>
    </Formulario>
  );
}

