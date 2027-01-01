import type { Sequencia } from '@/lib/estatisticas';
import type { Frequencia } from '@/lib/tipos';

export const numero = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 2 });

export const textoSequencia = ({ unidade }: Pick<Sequencia, 'unidade'>, n: number) =>
  unidade === 'dia' ? `${n} ${n === 1 ? 'dia seguido' : 'dias seguidos'}` : `${n} ${n === 1 ? 'semana seguida' : 'semanas seguidas'}`;

export const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export function textoFrequencia(f: Frequencia): string {
  if (f.tipo === 'diaria') return 'Todos os dias';
  if (f.tipo === 'semanal') return f.vezes === 1 ? '1 vez por semana' : `${f.vezes} vezes por semana`;
  return [...f.dias].sort().map((d) => DIAS[d - 1]).join(', ');
}

/** Lê um número escrito com vírgula ou ponto. Nulo se não for válido. */
export const lerNumero = (s: string): number | null => {
  const t = s.trim().replace(',', '.');
  const n = Number(t);
  return t !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};
