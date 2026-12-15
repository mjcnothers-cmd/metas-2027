'use client';

import { useMemo, useState } from 'react';
import type { Dados } from '@/lib/data/repo';
import { MODULOS } from '@/lib/types';
import { eventosDoAno, feriados } from '@/lib/domain/calendario-anual';
import type { Evento, TipoEvento } from '@/lib/domain/calendario-anual';
import { Cartao, Folha } from '@/components/ui';
import { Formulario, Rotulo, dataLonga, num } from '@/components/formularios';
import { repo } from '@/lib/data';
import type { FeriasPeriodo } from '@/lib/types';
import { DIREITO_PADRAO, diasDeFerias, diasUteis, resumoFerias } from '@/lib/domain/ferias';
import type { ResumoFerias } from '@/lib/domain/ferias';

const COR: Record<TipoEvento, string> = { feriado: 'var(--vermelho)', tarefa: 'var(--azul)', prazo: 'var(--laranja)', item: 'var(--verde)' };
const LEGENDA: [TipoEvento, string][] = [
  ['tarefa', 'Tarefas'],
  ['prazo', 'Prazos de objetivos'],
  ['item', 'Viagens, cursos e projetos'],
  ['feriado', 'Feriados nacionais'],
];
const COR_FERIAS = 'var(--roxo)';
const dias = (n: number) => `${n.toLocaleString('pt-PT')} ${n === 1 ? 'dia' : 'dias'}`;

type FolhaAno = { tipo: 'dia'; dia: string } | { tipo: 'ferias'; inicio: string } | { tipo: 'direito' };
const INICIAIS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const nomeModulo = (k?: string | null) => MODULOS.find((m) => m.key === k)?.nome ?? null;

export function CalendarioAno({
  dados,
  hoje,
  ocupado,
  onAlternar,
  executar,
}: {
  dados: Dados;
  hoje: string;
  ocupado: string | null;
  onAlternar: (tarefaId: string, data: string, feita: boolean) => void;
  executar: (chave: string, acao: () => Promise<void>) => Promise<boolean>;
}) {
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [folha, setFolha] = useState<FolhaAno | null>(null);
  const dia = folha?.tipo === 'dia' ? folha.dia : null;
  const setDia = (d: string | null) => setFolha(d ? { tipo: 'dia', dia: d } : null);
  const ferias = useMemo(() => resumoFerias(ano, dados.ferias, dados.feriasAnos, hoje), [ano, dados, hoje]);
  const feriasDias = useMemo(() => diasDeFerias(dados.ferias, ano), [ano, dados.ferias]);
  const fechar = () => setFolha(null);
  const guardar = (chave: string, acao: () => Promise<void>) => executar(chave, acao).then((ok) => ok && fechar());
  const eventos = useMemo(() => eventosDoAno(ano, dados), [ano, dados]);
  const nFeriados = useMemo(() => feriados(ano).size, [ano]);
  const marcados = [...eventos.values()].filter((l) => l.some((e) => e.tipo !== 'feriado' && !e.diaria)).length;

  return (
    <>
      <CartaoFerias
        ano={ano}
        r={ferias}
        hoje={hoje}
        ocupado={ocupado}
        onMarcar={() => setFolha({ tipo: 'ferias', inicio: ano === Number(hoje.slice(0, 4)) ? hoje : `${ano}-01-04` })}
        onDireito={() => setFolha({ tipo: 'direito' })}
        onEliminar={(id) => executar(`ferias-${id}`, () => repo.eliminarFerias(id))}
      />
      <Cartao
        titulo={String(ano)}
        subtitulo={`${marcados} ${marcados === 1 ? 'dia' : 'dias'} com eventos · ${nFeriados} feriados`}
        acao={
          <div className="flex gap-1.5">
            <BotaoAno rotulo="Ano anterior" onClick={() => setAno((a) => a - 1)} seta="‹" />
            {ano !== Number(hoje.slice(0, 4)) && (
              <button type="button" className="btn-ghost !min-h-[36px] !px-3 !py-1 text-[14px]" onClick={() => setAno(Number(hoje.slice(0, 4)))}>
                Hoje
              </button>
            )}
            <BotaoAno rotulo="Ano seguinte" onClick={() => setAno((a) => a + 1)} seta="›" />
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5">
          {LEGENDA.map(([t, r]) => (
            <span key={t} className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <span className="h-2 w-2 rounded-full" style={{ background: COR[t] }} />
              {r}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
            <span className="h-2.5 w-3.5 rounded-[3px]" style={{ background: 'var(--roxo-fundo)', boxShadow: `inset 0 0 0 1px ${COR_FERIAS}` }} />
            Férias
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }, (_, m) => (
            <Mes key={m} ano={ano} mes={m} hoje={hoje} eventos={eventos} ferias={feriasDias} onDia={setDia} />
          ))}
        </div>
      </Cartao>

      <Folha aberta={!!dia} titulo={dia ? new Date(`${dia}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase()) : ''} onFechar={() => setDia(null)}>
        {dia && (
          <>
            <DetalheDia dia={dia} eventos={eventos.get(dia) ?? []} ocupado={ocupado} onAlternar={onAlternar} ferias={feriasDias.get(dia)} />
            {feriasDias.get(dia) ? (
              <button
                type="button"
                className="btn-ghost mt-4 w-full text-[var(--vermelho)]"
                disabled={!!ocupado}
                onClick={() => guardar('ferias', () => repo.eliminarFerias(feriasDias.get(dia)!.id))}
              >
                Desmarcar este período de férias
              </button>
            ) : (
              <button type="button" className="btn-ghost mt-4 w-full" onClick={() => setFolha({ tipo: 'ferias', inicio: dia })}>
                Marcar férias a partir deste dia
              </button>
            )}
          </>
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'ferias'} titulo="Marcar férias" onFechar={fechar}>
        {folha?.tipo === 'ferias' && (
          <FeriasForm
            inicial={folha.inicio}
            disponiveis={ferias.disponiveis}
            ano={ano}
            ocupado={ocupado === 'ferias'}
            onGuardar={(f) => guardar('ferias', () => repo.marcarFerias(f))}
          />
        )}
      </Folha>

      <Folha aberta={folha?.tipo === 'direito'} titulo={`Direito a férias ${ano}`} onFechar={fechar}>
        {folha?.tipo === 'direito' && (
          <DireitoForm r={ferias} ocupado={ocupado === 'direito'} onGuardar={(d, t) => guardar('direito', () => repo.definirDireitoFerias(ano, d, t))} />
        )}
      </Folha>
    </>
  );
}

function BotaoAno({ rotulo, seta, onClick }: { rotulo: string; seta: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={rotulo} onClick={onClick} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface)] text-[20px] leading-none hover:bg-[var(--surface-2)]">
      {seta}
    </button>
  );
}

function Mes({ ano, mes, hoje, eventos, ferias, onDia }: { ano: number; mes: number; hoje: string; eventos: Map<string, Evento[]>; ferias: Map<string, FeriasPeriodo>; onDia: (d: string) => void }) {
  const primeiro = new Date(Date.UTC(ano, mes, 1));
  const desvio = (primeiro.getUTCDay() + 6) % 7; // segunda = 0
  const dias = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const nome = primeiro.toLocaleDateString('pt-PT', { month: 'long', timeZone: 'UTC' });
  const mesAtual = hoje.slice(0, 7) === `${ano}-${String(mes + 1).padStart(2, '0')}`;

  return (
    <section aria-label={`${nome} ${ano}`}>
      <h3 className="mb-1.5 text-[14px] font-semibold capitalize" style={{ color: mesAtual ? 'var(--azul)' : 'var(--ink)' }}>
        {nome}
      </h3>
      <div className="grid grid-cols-7 text-center">
        {INICIAIS.map((l, i) => (
          <span key={i} className="pb-1 text-[10px] font-medium text-[var(--muted-2)]">
            {l}
          </span>
        ))}
        {Array.from({ length: desvio }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: dias }, (_, i) => {
          const iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
          const ev = eventos.get(iso) ?? [];
          const feriado = ev.find((e) => e.tipo === 'feriado');
          const tipos = (['tarefa', 'prazo', 'item'] as const).filter((t) => ev.some((e) => e.tipo === t && !e.diaria));
          const fimDeSemana = (desvio + i) % 7 >= 5;
          const eHoje = iso === hoje;
          const deFerias = ferias.has(iso);
          const antes = deFerias && ferias.get(addUm(iso, -1)) === ferias.get(iso) && (desvio + i) % 7 !== 0;
          const depois = deFerias && ferias.get(addUm(iso, 1)) === ferias.get(iso) && (desvio + i) % 7 !== 6;
          const rotulo = [iso, deFerias ? 'férias' : null, feriado?.titulo, ev.filter((e) => e.tipo !== 'feriado').length ? `${ev.filter((e) => e.tipo !== 'feriado').length} eventos` : null].filter(Boolean).join(', ');
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onDia(iso)}
              aria-label={rotulo}
              title={feriado?.titulo}
              className="relative flex h-[30px] flex-col items-center justify-start pt-[3px] transition-colors hover:brightness-125"
              style={{
                background: deFerias ? 'var(--roxo-fundo)' : undefined,
                borderRadius: deFerias ? `${antes ? 0 : 8}px ${depois ? 0 : 8}px ${depois ? 0 : 8}px ${antes ? 0 : 8}px` : 8,
              }}
            >
              <span
                className="numero grid h-[19px] min-w-[19px] place-items-center rounded-full text-[11px] leading-none"
                style={{
                  background: eHoje ? 'var(--azul)' : undefined,
                  color: eHoje ? '#fff' : feriado ? 'var(--vermelho)' : deFerias ? COR_FERIAS : fimDeSemana ? 'var(--muted)' : 'var(--ink)',
                  fontWeight: eHoje || feriado ? 700 : 400,
                }}
              >
                {i + 1}
              </span>
              {tipos.length > 0 && (
                <span className="mt-[2px] flex gap-[2px]">
                  {tipos.map((t) => (
                    <span key={t} className="h-[4px] w-[4px] rounded-full" style={{ background: COR[t] }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DetalheDia({ dia, eventos, ocupado, onAlternar, ferias }: { dia: string; eventos: Evento[]; ocupado: string | null; onAlternar: (tarefaId: string, data: string, feita: boolean) => void; ferias?: FeriasPeriodo }) {
  const blocoFerias = ferias && (
    <li className="bloco flex items-center gap-3 px-3.5 py-3" style={{ background: 'var(--roxo-fundo)' }}>
      <span className="ml-3 mr-2.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COR_FERIAS }} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px]" style={{ color: COR_FERIAS }}>Férias{ferias.nota ? ` · ${ferias.nota}` : ''}</div>
        <div className="truncate text-[12px] text-[var(--muted)]">
          {dataLonga(ferias.inicio)} a {dataLonga(ferias.fim)} · {dias(diasUteis(ferias.inicio, ferias.fim))} úteis
        </div>
      </div>
    </li>
  );
  if (eventos.length === 0) return blocoFerias ? <ul>{blocoFerias}</ul> : <p className="subtitulo">Nada marcado neste dia.</p>;
  const ordem: TipoEvento[] = ['feriado', 'prazo', 'item', 'tarefa'];
  const lista = [...eventos].sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo) || (a.detalhe ?? '').localeCompare(b.detalhe ?? ''));
  return (
    <ul className="flex flex-col gap-2">
      {blocoFerias}
      {lista.map((e, i) => {
        const sub = [e.tipo === 'feriado' ? 'Feriado nacional' : e.detalhe, nomeModulo(e.modulo)].filter(Boolean).join(' · ');
        const chave = `${e.tarefaId}|${dia}`;
        return (
          <li key={i} className="bloco flex items-center gap-3 px-3.5 py-3">
            {e.tipo === 'tarefa' && e.tarefaId ? (
              <button
                type="button"
                disabled={ocupado === chave}
                aria-pressed={!!e.feita}
                aria-label={e.feita ? `Desmarcar ${e.titulo}` : `Concluir ${e.titulo}`}
                onClick={() => onAlternar(e.tarefaId!, dia, !e.feita)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                style={e.feita ? { background: 'var(--verde)', color: '#0e2a1a' } : { boxShadow: 'inset 0 0 0 2px var(--azul)', color: 'transparent' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5.5 12.5 4.2 4 8.8-9" />
                </svg>
              </button>
            ) : (
              <span className="ml-3 mr-2.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COR[e.tipo] }} />
            )}
            <div className="min-w-0 flex-1">
              <div className={`truncate text-[15px] ${e.feita ? 'text-[var(--muted)] line-through' : ''}`}>{e.titulo}</div>
              {sub && <div className="truncate text-[12px] text-[var(--muted)]">{sub}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const addUm = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function CartaoFerias({
  ano,
  r,
  hoje,
  ocupado,
  onMarcar,
  onDireito,
  onEliminar,
}: {
  ano: number;
  r: ResumoFerias;
  hoje: string;
  ocupado: string | null;
  onMarcar: () => void;
  onDireito: () => void;
  onEliminar: (id: string) => void;
}) {
  const usado = r.gozados + r.marcados;
  const pctG = r.total > 0 ? Math.min(100, (r.gozados / r.total) * 100) : 0;
  const pctM = r.total > 0 ? Math.min(100 - pctG, (r.marcados / r.total) * 100) : 0;
  return (
    <Cartao
      titulo={`Férias ${ano}`}
      subtitulo={`${dias(r.total)} úteis${r.transitados ? ` (${r.direito} + ${r.transitados} transitados)` : ''}${r.definido ? '' : ' · valor por defeito'}`}
      acao={
        <button type="button" className="btn shrink-0 !min-h-[38px] !rounded-full !px-4 !py-1.5 text-[15px]" onClick={onMarcar}>
          Marcar
        </button>
      }
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="numero text-[44px] font-semibold leading-none" style={{ color: r.disponiveis < 0 ? 'var(--vermelho)' : COR_FERIAS }}>
            {r.disponiveis.toLocaleString('pt-PT')}
          </div>
          <div className="mt-1 text-[14px] text-[var(--muted)]">{r.disponiveis < 0 ? 'dias acima do direito' : `${r.disponiveis === 1 ? 'dia disponível' : 'dias disponíveis'}`}</div>
        </div>
        <div className="text-right text-[14px]">
          <div>
            <span className="numero font-semibold">{r.gozados}</span> <span className="text-[var(--muted)]">gozados</span>
          </div>
          <div>
            <span className="numero font-semibold">{r.marcados}</span> <span className="text-[var(--muted)]">marcados</span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-[var(--surface-2)]" role="img" aria-label={`${usado} de ${r.total} dias usados ou marcados`}>
        <div style={{ width: `${pctG}%`, background: COR_FERIAS }} />
        <div style={{ width: `${pctM}%`, background: COR_FERIAS, opacity: 0.45 }} />
      </div>
      {r.periodos.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1.5">
          {r.periodos.map(({ periodo: p, dias: n }) => (
            <li key={p.id} className="bloco flex items-center gap-3 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px]">
                  {dataLonga(p.inicio)}
                  {p.fim !== p.inicio ? ` – ${dataLonga(p.fim)}` : ''}
                </div>
                <div className="truncate text-[12px] text-[var(--muted)]">
                  {dias(n)} úteis{p.nota ? ` · ${p.nota}` : ''}
                  {p.fim < hoje ? ' · gozado' : p.inicio <= hoje ? ' · a decorrer' : ''}
                </div>
              </div>
              <button
                type="button"
                className="shrink-0 text-[14px] text-[var(--muted)] hover:text-[var(--vermelho)]"
                disabled={ocupado === `ferias-${p.id}`}
                onClick={() => onEliminar(p.id)}
                aria-label={`Desmarcar férias de ${dataLonga(p.inicio)}`}
              >
                Desmarcar
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="mt-3 text-[14px] text-[var(--azul)]" onClick={onDireito}>
        Alterar direito e dias transitados
      </button>
    </Cartao>
  );
}

function FeriasForm({
  inicial,
  disponiveis,
  ano,
  ocupado,
  onGuardar,
}: {
  inicial: string;
  disponiveis: number;
  ano: number;
  ocupado: boolean;
  onGuardar: (f: { inicio: string; fim: string; nota: string }) => void;
}) {
  const [inicio, setInicio] = useState(inicial);
  const [fim, setFim] = useState(inicial);
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const valido = /^\d{4}-\d{2}-\d{2}$/.test(inicio) && /^\d{4}-\d{2}-\d{2}$/.test(fim) && fim >= inicio;
  const n = valido ? diasUteis(inicio, fim, ano) : 0;
  const nTotal = valido ? diasUteis(inicio, fim) : 0;
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Marcar férias"
      onSubmeter={() => {
        if (!valido) return setErro('A data de fim tem de ser igual ou posterior ao início');
        if (nTotal === 0) return setErro('O período não tem dias úteis');
        if (nota.length > 200) return setErro('Nota com no máximo 200 caracteres');
        setErro(null);
        onGuardar({ inicio, fim, nota: nota.trim() });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Rotulo texto="Primeiro dia">
          <input className="campo" type="date" value={inicio} onChange={(e) => { setInicio(e.target.value); if (fim < e.target.value) setFim(e.target.value); }} />
        </Rotulo>
        <Rotulo texto="Último dia">
          <input className="campo" type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} />
        </Rotulo>
      </div>
      <Rotulo texto="Nota (opcional)">
        <input className="campo" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ex.: Algarve" />
      </Rotulo>
      {valido && (
        <p className="text-[15px]">
          <span className="numero font-semibold" style={{ color: COR_FERIAS }}>{dias(nTotal)} úteis</span>
          {nTotal !== n && <span className="text-[var(--muted)]"> ({n} em {ano})</span>}
          {n > disponiveis && <span className="block text-[14px] text-[var(--laranja)]">Excede os dias disponíveis em {n - disponiveis}.</span>}
        </p>
      )}
      <p className="text-[12px] text-[var(--muted-2)]">Contam só dias úteis: sem fins de semana nem feriados nacionais. O feriado municipal não está incluído.</p>
    </Formulario>
  );
}

function DireitoForm({ r, ocupado, onGuardar }: { r: ResumoFerias; ocupado: boolean; onGuardar: (direito: number, transitados: number) => void }) {
  const [direito, setDireito] = useState(String(r.direito).replace('.', ','));
  const [transitados, setTransitados] = useState(String(r.transitados).replace('.', ','));
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Formulario
      erro={erro}
      ocupado={ocupado}
      textoBotao="Guardar"
      onSubmeter={() => {
        const d = num(direito);
        const t = transitados.trim() === '' ? 0 : num(transitados);
        if (!(d >= 0 && d <= 60) || !(t >= 0 && t <= 60)) return setErro('Indique valores entre 0 e 60 dias');
        setErro(null);
        onGuardar(d, t);
      }}
    >
      <Rotulo texto="Dias úteis de férias do ano" dica={`Base: ${DIREITO_PADRAO} dias úteis, mais 1 dia por cada 10 anos de serviço (LTFP, art. 126.º). Confirme com os Recursos Humanos.`}>
        <input className="campo numero" inputMode="decimal" value={direito} onChange={(e) => setDireito(e.target.value)} />
      </Rotulo>
      <Rotulo texto="Dias transitados do ano anterior">
        <input className="campo numero" inputMode="decimal" value={transitados} onChange={(e) => setTransitados(e.target.value)} />
      </Rotulo>
    </Formulario>
  );
}
