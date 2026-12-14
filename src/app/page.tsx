'use client';

import Link from 'next/link';
import { useDados } from '@/components/use-dados';
import { MODULOS } from '@/lib/types';
import { estado, progresso, proximosDoPrazo, registosEfetivos } from '@/lib/domain/goals';
import { addDays, startOfWeek } from '@/lib/domain/dates';
import { hojeISO } from '@/lib/hoje';

export default function Dashboard() {
  const { dados, erro } = useDados();
  if (erro) return <p className="erro">{erro}</p>;
  if (!dados) return <p className="text-[var(--muted)]">A carregar…</p>;

  const hoje = hojeISO();
  const ativos = dados.goals.filter((g) => !g.arquivado_em);
  const estados = ativos.map((g) => ({
    goal: g,
    p: progresso(g, dados.periods.filter((x) => x.goal_id === g.id), dados.entries.filter((e) => e.goal_id === g.id), hoje),
  }));
  const comPeriodo = estados.filter((x) => !x.p.semPeriodo);
  const media = comPeriodo.length ? Math.round(comPeriodo.reduce((s, x) => s + x.p.percentagem, 0) / comPeriodo.length) : null;
  const concluidos = estados.filter((x) => estado(x.p) === 'Concluída').length;
  const proximos = proximosDoPrazo(ativos, dados.periods, hoje, 60);
  const inicioSemana = startOfWeek(hoje);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const dia = addDays(inicioSemana, i);
    const registos = registosEfetivos(dados.entries).filter((e) => e.data === dia).length;
    return { dia, registos };
  });
  const data = new Date(`${hoje}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="capitalize text-[var(--muted)]">{data}</p>
      </header>

      {ativos.length === 0 ? (
        <div className="glass p-6">
          <p className="text-[var(--muted)]">Ainda não há objetivos. Comece por criar os seus objetivos anuais.</p>
          <Link href="/definicoes/objetivos" className="btn mt-4 inline-flex">Criar objetivos</Link>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi valor={String(ativos.length)} rotulo="Objetivos ativos" />
            <Kpi valor={String(concluidos)} rotulo="Concluídos nesta janela" tom="verde" />
            <div className="glass flex items-center gap-3 p-4">
              <Anel percentagem={media ?? 0} />
              <div>
                <div className="font-mono text-xl font-semibold">{media === null ? '—' : `${media}%`}</div>
                <div className="text-xs text-[var(--muted)]">Progresso médio (janela atual)</div>
              </div>
            </div>
            <Kpi valor={String(proximos.length)} rotulo="Prazo nos próximos 60 dias" tom="laranja" />
          </section>

          <section className="glass p-5">
            <h2 className="mb-3 font-semibold">Esta semana</h2>
            <div className="grid grid-cols-7 gap-2">
              {diasSemana.map(({ dia, registos }) => {
                const hojeDia = dia === hoje;
                return (
                  <div
                    key={dia}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2 ${hojeDia ? 'border-[var(--g1)] bg-white/[0.04]' : 'border-[var(--line)]'}`}
                  >
                    <span className="text-[11px] uppercase text-[var(--muted)]">
                      {new Date(`${dia}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '')}
                    </span>
                    <span className="font-mono text-lg font-semibold">{registos}</span>
                    <span className="text-[10px] text-[var(--muted)]">{registos === 1 ? 'registo' : 'registos'}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="glass p-5">
            <h2 className="mb-3 font-semibold">Progresso desta janela</h2>
            <ul className="flex flex-col gap-3">
              {estados.map(({ goal, p }) => {
                const concluido = !p.semPeriodo && p.percentagem >= 100;
                return (
                  <li key={goal.id}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span className="truncate">{goal.titulo}</span>
                      <span className="shrink-0 font-mono text-[var(--muted)]">
                        {p.semPeriodo ? 'sem período' : `${p.realizado}/${p.alvo} ${goal.unidade} · ${p.percentagem}%`}
                      </span>
                    </div>
                    <div className="barra">
                      <div
                        style={{ width: `${p.semPeriodo ? 0 : Math.min(p.percentagem, 100)}%`, background: concluido ? 'var(--ok)' : 'var(--g1)' }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="glass p-5">
            <h2 className="mb-3 font-semibold">Objetivos próximos do prazo</h2>
            {proximos.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Nenhum objetivo com prazo nos próximos 60 dias.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {proximos.map((g) => (
                  <li key={g.id} className="flex justify-between gap-2">
                    <span className="truncate">{g.titulo}</span>
                    <span className="tag">{g.data_fim}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="glass p-5">
        <h2 className="mb-3 font-semibold">Módulos</h2>
        <p className="text-sm text-[var(--muted)]">
          Património líquido, hábitos, tarefas e evolução mensal aparecem aqui quando os módulos forem implementados (fases 2 e 3). Não são mostrados valores de exemplo.
        </p>
        <p className="mt-2 text-xs text-[var(--muted)]">{MODULOS.length} áreas previstas na estrutura de objetivos.</p>
      </section>
    </div>
  );
}

const TONS = {
  neutro: { fundo: 'bg-[#2a2a2d]', valor: 'text-[var(--ink)]', rotulo: 'text-[var(--muted)]' },
  verde: { fundo: 'bg-[#1e3a28]', valor: 'text-[var(--ok)]', rotulo: 'text-[var(--ok)]' },
  laranja: { fundo: 'bg-[#3d2c17]', valor: 'text-[var(--aviso)]', rotulo: 'text-[var(--aviso)]' },
  magenta: { fundo: 'bg-[#3a1f3d]', valor: 'text-[var(--magenta)]', rotulo: 'text-[var(--magenta)]' },
} as const;

function Kpi({ valor, rotulo, tom = 'neutro' }: { valor: string; rotulo: string; tom?: keyof typeof TONS }) {
  const t = TONS[tom];
  return (
    <div className={`rounded-[20px] p-4 ${t.fundo}`}>
      <div className={`font-mono text-3xl font-bold ${t.valor}`}>{valor}</div>
      <div className={`mt-1 text-xs ${t.rotulo}`}>{rotulo}</div>
    </div>
  );
}

function Anel({ percentagem }: { percentagem: number }) {
  const raio = 26;
  const perimetro = 2 * Math.PI * raio;
  const valor = Math.max(0, Math.min(percentagem, 100));
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${valor}%`} className="shrink-0">
      <circle cx="32" cy="32" r={raio} fill="none" stroke="#3a3a3d" strokeWidth="6" />
      <circle
        cx="32"
        cy="32"
        r={raio}
        fill="none"
        stroke="var(--ok)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={perimetro}
        strokeDashoffset={perimetro * (1 - valor / 100)}
        transform="rotate(-90 32 32)"
      />
    </svg>
  );
}
