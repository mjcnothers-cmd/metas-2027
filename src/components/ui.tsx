'use client';

import { useEffect, useId } from 'react';
import { addDays, startOfWeek } from '@/lib/domain/dates';

export type Tom = 'neutro' | 'azul' | 'verde' | 'laranja' | 'roxo';

const COR: Record<Tom, string> = {
  neutro: 'var(--ink)',
  azul: 'var(--azul)',
  verde: 'var(--verde)',
  laranja: 'var(--laranja)',
  roxo: 'var(--roxo)',
};
const FUNDO: Record<Tom, string> = {
  neutro: 'var(--surface)',
  azul: 'var(--azul-fundo)',
  verde: 'var(--verde-fundo)',
  laranja: 'var(--laranja-fundo)',
  roxo: 'var(--roxo-fundo)',
};

/* ---------- Cartão de secção ---------- */
export function Cartao({
  titulo,
  subtitulo,
  acao,
  children,
  className = '',
}: {
  titulo?: string;
  subtitulo?: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`cartao p-5 md:p-6 ${className}`}>
      {(titulo || acao) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {titulo && <h2 className="titulo-cartao">{titulo}</h2>}
            {subtitulo && <p className="subtitulo mt-0.5">{subtitulo}</p>}
          </div>
          {acao}
        </header>
      )}
      {children}
    </section>
  );
}

/* ---------- Controlo segmentado ---------- */
export function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
  rotulo,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  onChange: (v: T) => void;
  rotulo: string;
}) {
  return (
    <div className="segmentado" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" className="segmento" aria-pressed={o.valor === valor} onClick={() => onChange(o.valor)}>
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

/* ---------- Métrica ---------- */
export function Metrica({
  valor,
  rotulo,
  detalhe,
  tom = 'neutro',
  icone,
}: {
  valor: string;
  rotulo: string;
  detalhe?: string;
  tom?: Tom;
  icone?: React.ReactNode;
}) {
  const cor = COR[tom];
  return (
    <div className="relative overflow-hidden rounded-[var(--raio-sm)] p-4" style={{ background: FUNDO[tom] }}>
      {icone && (
        <div className="pointer-events-none absolute right-3 top-3 opacity-30" style={{ color: tom === 'neutro' ? 'var(--muted)' : cor }}>
          {icone}
        </div>
      )}
      <div className="numero text-[30px] font-semibold leading-none" style={{ color: cor }}>
        {valor}
      </div>
      <div className="mt-2 text-[15px] font-medium" style={{ color: tom === 'neutro' ? 'var(--ink)' : cor }}>
        {rotulo}
      </div>
      {detalhe && (
        <div className="mt-0.5 text-[13px]" style={{ color: tom === 'neutro' ? 'var(--muted)' : cor, opacity: tom === 'neutro' ? 1 : 0.75 }}>
          {detalhe}
        </div>
      )}
    </div>
  );
}

/* ---------- Anel de progresso ---------- */
export function Anel({
  percentagem,
  tamanho = 64,
  espessura = 7,
  tom = 'azul',
  children,
}: {
  percentagem: number;
  tamanho?: number;
  espessura?: number;
  tom?: Tom;
  children?: React.ReactNode;
}) {
  const raio = (tamanho - espessura) / 2;
  const perimetro = 2 * Math.PI * raio;
  const v = Math.max(0, Math.min(percentagem, 100));
  return (
    <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
      <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} role="img" aria-label={`${Math.round(v)}%`}>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={raio} fill="none" stroke="var(--surface-2)" strokeWidth={espessura} />
        <circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={raio}
          fill="none"
          stroke={COR[tom]}
          strokeWidth={espessura}
          strokeLinecap="round"
          strokeDasharray={perimetro}
          strokeDashoffset={perimetro * (1 - v / 100)}
          transform={`rotate(-90 ${tamanho / 2} ${tamanho / 2})`}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  );
}

/* ---------- Gráfico de linhas ---------- */
type Ponto = { rotulo: string; valor: number };

/** Curva suave (Catmull-Rom convertida em Bézier). */
function caminhoSuave(pts: [number, number][]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * Linha fina e suave que ocupa a largura e a altura disponíveis.
 * O traço é desenhado num SVG esticado; rótulos e grelha são texto normal, legível em qualquer ecrã.
 */
export function GraficoLinha({
  pontos,
  tom = 'azul',
  alturaMinima = 170,
  className = '',
  decimais = 0,
}: {
  pontos: Ponto[];
  tom?: Tom;
  alturaMinima?: number;
  className?: string;
  decimais?: number;
}) {
  const id = useId().replace(/:/g, '');
  const max = Math.max(...pontos.map((p) => p.valor), 0);
  const topo = max <= 0 ? 1 : decimais > 0 ? Math.ceil(max * 2) / 2 : Math.ceil(max);
  const n = Math.max(1, pontos.length - 1);
  // coordenadas em 0–100 (o SVG estica para o tamanho do contentor)
  const pts: [number, number][] = pontos.map((p, i) => [(i / n) * 100, 4 + (1 - p.valor / topo) * 92]);
  const linha = caminhoSuave(pts);
  const area = linha ? `${linha} L100,100 L0,100 Z` : '';
  const ultimo = pts[pts.length - 1];
  const grelha = [topo, topo / 2, 0];
  const fmtEixo = (v: number) => v.toLocaleString('pt-PT', { maximumFractionDigits: decimais });
  const indicesRotulo = pontos.length > 1 ? [0, Math.floor((pontos.length - 1) / 2), pontos.length - 1] : [0];

  return (
    <div className={`flex flex-col ${className}`} role="img" aria-label="Gráfico de evolução">
      <div className="flex min-h-0 flex-1 gap-2" style={{ minHeight: alturaMinima }}>
        {/* eixo Y */}
        <div className="flex flex-col justify-between py-[2px] text-right text-[11px] leading-none text-[var(--muted-2)]">
          {grelha.map((g, i) => (
            <span key={i} className="numero">{fmtEixo(g)}</span>
          ))}
        </div>
        {/* área do gráfico */}
        <div className="relative min-w-0 flex-1">
          {grelha.map((_, i) => (
            <div
              key={i}
              className="absolute inset-x-0 border-t border-dashed border-white/[0.07]"
              style={{ top: `${4 + i * 46}%` }}
            />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id={`area${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COR[tom]} stopOpacity="0.2" />
                <stop offset="100%" stopColor={COR[tom]} stopOpacity="0" />
              </linearGradient>
            </defs>
            {area && <path d={area} fill={`url(#area${id})`} />}
            {linha && (
              <path d={linha} fill="none" stroke={COR[tom]} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            )}
          </svg>
          {ultimo && (
            <span
              className="absolute h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: `${ultimo[0]}%`, top: `${ultimo[1]}%`, background: COR[tom], boxShadow: '0 0 0 3px var(--card)' }}
            />
          )}
        </div>
      </div>
      {/* eixo X */}
      <div className="mt-2 flex justify-between pl-7 text-[11px] text-[var(--muted-2)]">
        {indicesRotulo.map((i) => (
          <span key={i}>{pontos[i]?.rotulo}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Gráfico de barras ---------- */
export function GraficoBarras({
  pontos,
  tom = 'roxo',
  altura = 160,
  destacarUltima = true,
  formatar = (v: number) => String(v),
  referencia,
}: {
  pontos: Ponto[];
  tom?: Tom;
  altura?: number;
  destacarUltima?: boolean;
  formatar?: (v: number) => string;
  /** Linha horizontal de referência (ex.: valor mensal previsto). */
  referencia?: number;
}) {
  const max = Math.max(1, referencia ?? 0, ...pontos.map((p) => p.valor));
  const util = altura - 44;
  return (
    <div className="relative flex items-end gap-2" style={{ height: altura }} role="img" aria-label="Gráfico de barras">
      {referencia !== undefined && referencia > 0 && (
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--muted-2)] opacity-60"
          style={{ bottom: 22 + (referencia / max) * util }}
          aria-hidden
        />
      )}
      {pontos.map((p, i) => {
        const ultima = destacarUltima && i === pontos.length - 1;
        return (
          <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className="numero whitespace-nowrap text-[11px] text-[var(--muted)]">{p.valor > 0 ? formatar(p.valor) : ''}</span>
            <div
              className="w-full max-w-[28px] rounded-[8px]"
              style={{
                height: `${Math.max(p.valor > 0 ? 6 : 3, (Math.max(0, p.valor) / max) * util)}px`,
                background: p.valor > 0 ? COR[tom] : 'var(--surface-2)',
                opacity: p.valor > 0 ? (ultima ? 1 : 0.55) : 1,
              }}
            />
            <span className="truncate text-[11px] text-[var(--muted-2)]">{p.rotulo}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Calendário de atividade (pontos) ---------- */
export function CalendarioAtividade({
  contagens,
  hoje,
  semanas = 18,
  tom = 'azul',
  inicio: inicioDados,
}: {
  contagens: Map<string, number>;
  hoje: string;
  semanas?: number;
  tom?: Tom;
  /** Dias antes desta data aparecem esbatidos (ainda não havia nada para registar). */
  inicio?: string;
}) {
  const inicio = addDays(startOfWeek(hoje), -(semanas - 1) * 7);
  const colunas = Array.from({ length: semanas }, (_, s) => Array.from({ length: 7 }, (_, d) => addDays(inicio, s * 7 + d)));
  const mes = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '');

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex gap-[6px]">
        {colunas.map((col, s) => {
          const primeiroDoMes = col.find((d) => d.endsWith('-01'));
          const rotulo = s === 0 ? mes(col[0]) : primeiroDoMes ? mes(primeiroDoMes) : '';
          return (
            <div key={s} className="flex flex-col gap-[6px]">
              <span className="h-4 text-[11px] capitalize leading-4 text-[var(--muted)]">{rotulo}</span>
              {col.map((dia) => {
                const n = contagens.get(dia) ?? 0;
                const futuro = dia > hoje;
                const antes = !!inicioDados && dia < inicioDados;
                const eHoje = dia === hoje;
                return (
                  <span
                    key={dia}
                    title={futuro ? undefined : `${dia}: ${n} ${n === 1 ? 'registo' : 'registos'}`}
                    className="block h-[9px] w-[9px] rounded-full"
                    style={{
                      background: futuro ? 'transparent' : n > 0 ? COR[tom] : 'var(--surface-2)',
                      opacity: n > 0 ? Math.min(1, 0.45 + n * 0.2) : antes ? 0.3 : 1,
                      boxShadow: eHoje ? `0 0 0 2px var(--bg), 0 0 0 3.5px ${COR[tom]}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Folha (painel modal) ---------- */
/** No iPhone sobe a partir de baixo; no iPad e no computador aparece centrada. */
export function Folha({
  aberta,
  titulo,
  onFechar,
  children,
}: {
  aberta: boolean;
  titulo: string;
  onFechar: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aberta, onFechar]);

  if (!aberta) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/60" onClick={onFechar} />
      <div
        className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] bg-[#1c1c1e] px-5 pt-3 md:max-w-md md:rounded-[28px] md:pb-6 md:pt-5"
        style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 md:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="titulo-cartao">{titulo}</h2>
          <button
            type="button"
            onClick={onFechar}
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface)] text-[var(--muted)]"
            aria-label="Fechar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Estado vazio ---------- */
export function Vazio({ icone, texto, children }: { icone?: React.ReactNode; texto: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-[var(--muted)]">
      {icone && <div className="opacity-60">{icone}</div>}
      <p className="text-[15px]">{texto}</p>
      {children}
    </div>
  );
}
