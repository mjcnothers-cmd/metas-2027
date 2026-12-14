// Datas em YYYY-MM-DD, calculadas em UTC para evitar diferenças de fuso horário.

export const toISO = (d: Date): string =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

export const parseISO = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const addDays = (s: string, n: number): string => {
  const d = parseISO(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
};

/** Segunda-feira da semana que contém a data. */
export const startOfWeek = (s: string): string => {
  const d = parseISO(s);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = segunda
  return addDays(s, -dow);
};

export const endOfWeek = (s: string): string => addDays(startOfWeek(s), 6);

export const startOfMonth = (s: string): string => `${s.slice(0, 7)}-01`;

export const endOfMonth = (s: string): string => {
  const d = parseISO(s);
  return toISO(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
};

export const startOfYear = (s: string): string => `${s.slice(0, 4)}-01-01`;
export const endOfYear = (s: string): string => `${s.slice(0, 4)}-12-31`;

export const diffDays = (a: string, b: string): number =>
  Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86_400_000);
