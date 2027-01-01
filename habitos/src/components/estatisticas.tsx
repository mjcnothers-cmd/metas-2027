import { comparar, sequencia } from '@/lib/estatisticas';
import { Cabecalho } from './cabecalho';
import { corCSS, Icone } from './icones';
import { textoSequencia } from './texto';
import { ativos, type Acoes } from './use-estado';

const pct = (n: number | null) => (n === null ? '—' : `${n}%`);

export function Estatisticas({ acoes }: { acoes: Acoes }) {
  const { estado, hoje } = acoes;
  const lista = ativos(estado.habitos);
  const globais = [
    { titulo: 'Esta semana', anterior: 'semana anterior', c: comparar(estado.habitos, estado.registos, 'semana', hoje) },
    { titulo: 'Este mês', anterior: 'mês anterior', c: comparar(estado.habitos, estado.registos, 'mes', hoje) },
  ];

  return (
    <div className="px-[14px]">
      <Cabecalho titulo="Estatísticas" />
      <div className="grid grid-cols-2 gap-3">
        {globais.map(({ titulo, anterior, c }) => (
          <section key={titulo} className="rounded-[13px] bg-[var(--cartao)] p-4">
            <h2 className="text-[14px] text-[var(--suave)]">{titulo}</h2>
            <p className="mt-1 text-[34px] font-bold leading-tight">{pct(c.atual)}</p>
            <p className="mt-1 text-[13px]">
              {c.diferenca === null ? (
                <span className="text-[var(--suave)]">Sem comparação</span>
              ) : (
                <>
                  <b style={{ color: c.diferenca > 0 ? '#6bb49b' : c.diferenca < 0 ? 'var(--laranja)' : undefined }}>
                    {c.diferenca > 0 ? '+' : c.diferenca < 0 ? '−' : ''}{Math.abs(c.diferenca)} p.p.
                  </b>{' '}
                  <span className="text-[var(--suave)]">face aos mesmos dias ({anterior}: {pct(c.anterior)})</span>
                </>
              )}
            </p>
          </section>
        ))}
      </div>
      <p className="my-4 text-center text-[13px] text-[var(--suave)]">Contam os dias fechados, até ontem.</p>

      {lista.length === 0 && <p className="py-4 text-center text-[var(--suave)]">Ainda não tem hábitos.</p>}
      <ul className="flex flex-col gap-3">
        {lista.map((h) => {
          const r = estado.registos[h.id] ?? {};
          const s = sequencia(h, r, hoje);
          const taxas = [
            ['Semana', comparar([h], estado.registos, 'semana', hoje).atual],
            ['Mês', comparar([h], estado.registos, 'mes', hoje).atual],
          ] as const;
          return (
            <li key={h.id} className="rounded-[13px] bg-[var(--cartao)] p-4">
              <div className="mb-3 flex items-center gap-3"><Icone nome={h.icone} cor={h.cor} tamanho={24} /><h3 className="min-w-0 break-words text-[17px]">{h.nome}</h3></div>
              <dl className="grid grid-cols-2 gap-3 text-[13px] text-[var(--suave)]">
                <div><dt>Sequência atual</dt><dd className="text-[15px] font-semibold text-[var(--texto)]">{textoSequencia(s, s.atual)}</dd></div>
                <div><dt>Melhor sequência</dt><dd className="text-[15px] font-semibold text-[var(--texto)]">{textoSequencia(s, s.melhor)}</dd></div>
                {taxas.map(([rotulo, t]) => (
                  <div key={rotulo}>
                    <dt>{rotulo}</dt>
                    <dd className="text-[15px] font-semibold text-[var(--texto)]">{pct(t)}</dd>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--fundo)]" aria-hidden><div className="h-full rounded-full" style={{ width: `${t ?? 0}%`, background: corCSS(h.cor) }} /></div>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
