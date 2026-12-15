'use client';

import { useMemo, useState } from 'react';
import { useDados } from '@/components/use-dados';
import { Aviso, BotaoTopo, Cabecalho, Formulario, Rotulo, dataCurta, useExecutar } from '@/components/formularios';
import { Cartao, Folha, Metrica, Segmentado, Vazio } from '@/components/ui';
import { IconeCalendario, IconeCheck } from '@/components/icones';
import { repo } from '@/lib/data';
import type { NovaTarefa } from '@/lib/data/repo';
import { MODULOS } from '@/lib/types';
import type { Prioridade, Recorrencia, Tarefa } from '@/lib/types';
import { addDays, endOfWeek, startOfWeek } from '@/lib/domain/dates';
import { atrasadas, ocorrencias } from '@/lib/domain/tarefas';
import type { Ocorrencia } from '@/lib/domain/tarefas';
import { hojeISO } from '@/lib/hoje';
import { CalendarioAno } from './ano';
import { icsTarefas, linkGoogle } from '@/lib/domain/calendario';
import { descarregar } from '@/lib/domain/exportar';

const exportarIcs = (tarefas: Tarefa[], nome: string) =>
  descarregar(nome, icsTarefas(tarefas, new Date().toISOString()), 'text/calendar;charset=utf-8');

type Vista = 'hoje' | 'semana' | 'todas' | 'ano';
const COR_PRIORIDADE: Record<Prioridade, string> = { alta: 'var(--vermelho)', media: 'var(--laranja)', baixa: 'var(--muted-2)' };
const TEXTO_RECORRENCIA: Record<Recorrencia, string> = { nenhuma: '', diaria: 'todos os dias', semanal: 'todas as semanas', mensal: 'todos os meses' };
const nomeModulo = (k: string | null) => MODULOS.find((m) => m.key === k)?.nome.split(' ')[0] ?? null;
const diaSemana = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'short' });

export function PlaneadorClient() {
  const { dados, erro, recarregar } = useDados();
  const { ocupado, aviso, executar } = useExecutar(recarregar);
  const [vista, setVista] = useState<Vista>('hoje');
  const [folha, setFolha] = useState<{ edita?: Tarefa } | null>(null);
  const hoje = dados ? hojeISO() : '';

  const { lista, atraso, semana } = useMemo(() => {
    if (!dados || !hoje) return { lista: [] as Ocorrencia[], atraso: [] as Ocorrencia[], semana: [] as Ocorrencia[] };
    const semana = ocorrencias(dados.tarefas, dados.tarefasFeitas, startOfWeek(hoje), endOfWeek(hoje));
    const fim = vista === 'hoje' ? hoje : vista === 'semana' ? endOfWeek(hoje) : addDays(hoje, 60);
    const inicio = vista === 'semana' ? startOfWeek(hoje) : hoje;
    let lista = ocorrencias(dados.tarefas, dados.tarefasFeitas, inicio, fim);
    // na vista "Todas", as recorrentes aparecem só na próxima ocorrência
    if (vista === 'todas') {
      const vistas = new Set<string>();
      lista = lista.filter((o) => {
        if (o.tarefa.recorrencia === 'nenhuma') return true;
        if (vistas.has(o.tarefa.id)) return false;
        vistas.add(o.tarefa.id);
        return true;
      });
    }
    return { lista, atraso: atrasadas(dados.tarefas, dados.tarefasFeitas, hoje), semana };
  }, [dados, hoje, vista]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!dados) return <p className="p-2 text-[var(--muted)]">A carregar…</p>;

  const semTarefas = dados.tarefas.filter((t) => !t.arquivada_em).length === 0;
  const deHoje = semana.filter((o) => o.data === hoje);
  const feitasSemana = semana.filter((o) => o.feita).length;
  const grupos = lista.reduce<Map<string, Ocorrencia[]>>((m, o) => m.set(o.data, [...(m.get(o.data) ?? []), o]), new Map());
  const alternar = (o: Ocorrencia) => executar(`${o.tarefa.id}|${o.data}`, () => repo.marcarTarefa(o.tarefa.id, o.data, !o.feita));
  const fechar = () => setFolha(null);

  return (
    <div>
      <Cabecalho titulo="Planeador" sobre={diaSemana(hoje)} acao={<BotaoTopo onClick={() => setFolha({})}>Nova tarefa</BotaoTopo>} />
      <Aviso texto={aviso} />

      {semTarefas && vista !== 'ano' && (
        <div className="mb-4">
          <SegVista vista={vista} onChange={setVista} />
        </div>
      )}
      {vista === 'ano' ? (
        <div className="flex flex-col gap-4">
          <SegVista vista={vista} onChange={setVista} />
          <CalendarioAno dados={dados} hoje={hoje} ocupado={ocupado} onAlternar={(id, data, feita) => executar(`${id}|${data}`, () => repo.marcarTarefa(id, data, feita))} executar={executar} />
        </div>
      ) : semTarefas ? (
        <Cartao>
          <Vazio icone={<IconeCalendario tamanho={36} />} texto="Sem tarefas. Crie tarefas com data, hora, prioridade e repetição (diária, semanal ou mensal).">
            <button type="button" className="btn mt-3" onClick={() => setFolha({})}>
              Criar tarefa
            </button>
          </Vazio>
        </Cartao>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2.5">
            <Metrica valor={`${deHoje.filter((o) => o.feita).length}/${deHoje.length}`} rotulo="Hoje" tom="verde" icone={<IconeCheck tamanho={28} />} />
            <Metrica valor={`${feitasSemana}/${semana.length}`} rotulo="Semana" tom="azul" />
            <Metrica valor={String(atraso.length)} rotulo="Em atraso" tom={atraso.length ? 'laranja' : 'neutro'} />
          </div>

          <SegVista vista={vista} onChange={setVista} />

          {atraso.length > 0 && vista !== 'semana' && (
            <Cartao titulo="Em atraso">
              <ul className="flex flex-col gap-2">
                {atraso.map((o) => (
                  <LinhaTarefa key={`${o.tarefa.id}|${o.data}`} o={o} mostrarData ocupado={ocupado === `${o.tarefa.id}|${o.data}`} onAlternar={() => alternar(o)} onAbrir={() => setFolha({ edita: o.tarefa })} />
                ))}
              </ul>
            </Cartao>
          )}

          {vista === 'hoje' ? (
            <Cartao titulo="Hoje">
              {lista.length === 0 ? (
                <p className="subtitulo">Nada marcado para hoje.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {lista.map((o) => (
                    <LinhaTarefa key={`${o.tarefa.id}|${o.data}`} o={o} ocupado={ocupado === `${o.tarefa.id}|${o.data}`} onAlternar={() => alternar(o)} onAbrir={() => setFolha({ edita: o.tarefa })} />
                  ))}
                </ul>
              )}
            </Cartao>
          ) : grupos.size === 0 ? (
            <Cartao>
              <p className="subtitulo">Sem tarefas neste período.</p>
            </Cartao>
          ) : (
            [...grupos.entries()].map(([dia, os]) => (
              <Cartao key={dia} titulo={dia === hoje ? 'Hoje' : diaSemana(dia).replace(/^./, (c) => c.toUpperCase())}>
                <ul className="flex flex-col gap-2">
                  {os.map((o) => (
                    <LinhaTarefa key={`${o.tarefa.id}|${o.data}`} o={o} ocupado={ocupado === `${o.tarefa.id}|${o.data}`} onAlternar={() => alternar(o)} onAbrir={() => setFolha({ edita: o.tarefa })} />
                  ))}
                </ul>
              </Cartao>
            ))
          )}
          <Cartao titulo="Calendário" subtitulo="Envie as tarefas para o Calendário da Apple, Google ou Outlook">
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() => exportarIcs(dados.tarefas, `tarefas-${hoje}.ics`)}
            >
              Exportar todas as tarefas (.ics)
            </button>
            <p className="mt-2 text-[12px] text-[var(--muted-2)]">
              No iPhone e no iPad, o ficheiro abre no Calendário. No Google Calendar (computador): Definições › Importar e exportar. Alterações posteriores
              na aplicação não atualizam o calendário; volte a exportar só as tarefas novas.
            </p>
          </Cartao>
        </div>
      )}

      <Folha aberta={!!folha} titulo={folha?.edita ? 'Editar tarefa' : 'Nova tarefa'} onFechar={fechar}>
        {folha && (
          <TarefaForm
            edita={folha.edita}
            hoje={hoje}
            ocupado={ocupado === 'tarefa'}
            onGuardar={(t) => executar('tarefa', () => (folha.edita ? repo.atualizarTarefa(folha.edita.id, t) : repo.criarTarefa(t))).then((ok) => ok && fechar())}
            onApagar={folha.edita ? () => executar('tarefa', () => repo.arquivarTarefa(folha.edita!.id)).then((ok) => ok && fechar()) : undefined}
          />
        )}
      </Folha>
    </div>
  );
}

function SegVista({ vista, onChange }: { vista: Vista; onChange: (v: Vista) => void }) {
  return (
    <Segmentado
      rotulo="Vista"
      opcoes={[
        { valor: 'hoje', rotulo: 'Hoje' },
        { valor: 'semana', rotulo: 'Semana' },
        { valor: 'todas', rotulo: 'Próximas' },
        { valor: 'ano', rotulo: 'Ano' },
      ]}
      valor={vista}
      onChange={onChange}
    />
  );
}

function LinhaTarefa({ o, ocupado, mostrarData, onAlternar, onAbrir }: { o: Ocorrencia; ocupado: boolean; mostrarData?: boolean; onAlternar: () => void; onAbrir: () => void }) {
  const t = o.tarefa;
  const detalhe = [mostrarData ? dataCurta(o.data) : null, t.hora, TEXTO_RECORRENCIA[t.recorrencia] || null, nomeModulo(t.modulo)].filter(Boolean).join(' · ');
  return (
    <li className="bloco flex items-center gap-3 px-3 py-2.5">
      <button
        type="button"
        onClick={onAlternar}
        disabled={ocupado}
        aria-pressed={o.feita}
        aria-label={o.feita ? `Desmarcar ${t.titulo}` : `Concluir ${t.titulo}`}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all active:scale-95"
        style={o.feita ? { background: 'var(--verde)', color: '#0e2a1a' } : { boxShadow: `inset 0 0 0 2px ${COR_PRIORIDADE[t.prioridade]}`, color: 'transparent' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m5.5 12.5 4.2 4 8.8-9" />
        </svg>
      </button>
      <button type="button" onClick={onAbrir} className="min-w-0 flex-1 text-left">
        <div className={`truncate text-[16px] ${o.feita ? 'text-[var(--muted)] line-through' : ''}`}>{t.titulo}</div>
        {detalhe && <div className="truncate text-[13px] text-[var(--muted)]">{detalhe}</div>}
      </button>
    </li>
  );
}

function TarefaForm({ edita, hoje, ocupado, onGuardar, onApagar }: { edita?: Tarefa; hoje: string; ocupado: boolean; onGuardar: (t: NovaTarefa) => void; onApagar?: () => void }) {
  const [titulo, setTitulo] = useState(edita?.titulo ?? '');
  const [data, setData] = useState(edita?.data ?? hoje);
  const [hora, setHora] = useState(edita?.hora ?? '');
  const [prioridade, setPrioridade] = useState<Prioridade>(edita?.prioridade ?? 'media');
  const [modulo, setModulo] = useState(edita?.modulo ?? '');
  const [recorrencia, setRecorrencia] = useState<Recorrencia>(edita?.recorrencia ?? 'nenhuma');
  const [nota, setNota] = useState(edita?.nota ?? '');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao={edita ? 'Guardar' : 'Criar tarefa'}
      onSubmeter={() => {
        if (!titulo.trim()) return setErro('Indique o título');
        if (titulo.length > 200) return setErro('Máximo de 200 caracteres');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return setErro('Data inválida');
        if (nota.length > 500) return setErro('Nota com no máximo 500 caracteres');
        setErro(null);
        onGuardar({ titulo: titulo.trim(), data, hora: hora || null, prioridade, modulo: modulo || null, recorrencia, nota: nota.trim() });
      }}
    >
      <Rotulo texto="Tarefa">
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Pagar seguro do carro" autoFocus={!edita} />
      </Rotulo>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto={recorrencia === 'nenhuma' ? 'Data' : 'A partir de'}>
          <input className="campo" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </Rotulo>
        <Rotulo texto="Hora (opcional)">
          <input className="campo" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
        </Rotulo>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="etiqueta">Prioridade</span>
        <Segmentado
          rotulo="Prioridade"
          opcoes={[
            { valor: 'baixa', rotulo: 'Baixa' },
            { valor: 'media', rotulo: 'Média' },
            { valor: 'alta', rotulo: 'Alta' },
          ]}
          valor={prioridade}
          onChange={setPrioridade}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Repetir">
          <select className="campo" value={recorrencia} onChange={(e) => setRecorrencia(e.target.value as Recorrencia)}>
            <option value="nenhuma">Não repetir</option>
            <option value="diaria">Todos os dias</option>
            <option value="semanal">Todas as semanas</option>
            <option value="mensal">Todos os meses</option>
          </select>
        </Rotulo>
        <Rotulo texto="Área">
          <select className="campo" value={modulo} onChange={(e) => setModulo(e.target.value)}>
            <option value="">Nenhuma</option>
            {MODULOS.map((m) => (
              <option key={m.key} value={m.key}>{m.nome}</option>
            ))}
          </select>
        </Rotulo>
      </div>
      <Rotulo texto="Nota (opcional)">
        <textarea className="campo min-h-[72px]" value={nota} onChange={(e) => setNota(e.target.value)} />
      </Rotulo>
      {edita && (
        <div className="flex flex-col gap-1.5">
          <span className="etiqueta">Adicionar ao calendário</span>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost text-[15px]" onClick={() => exportarIcs([edita], `${edita.titulo.slice(0, 40).replace(/[^\p{L}\p{N}]+/gu, '-')}.ics`)}>
              Apple / Outlook
            </button>
            <a className="btn-ghost inline-flex items-center justify-center text-[15px]" href={linkGoogle(edita)} target="_blank" rel="noopener noreferrer">
              Google Calendar
            </a>
          </div>
          <span className="text-[12px] text-[var(--muted-2)]">Usa os dados guardados da tarefa, com alerta 15 minutos antes (ou às 9h, se não tiver hora).</span>
        </div>
      )}
      {onApagar && (
        <button type="button" className="btn-ghost w-full text-[var(--vermelho)]" disabled={ocupado} onClick={onApagar}>
          Remover tarefa
        </button>
      )}
    </Formulario>
  );
}
