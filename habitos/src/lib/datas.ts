// Datas em AAAA-MM-DD, calculadas em UTC para a mudança de hora não interferir.

/** Dia de hoje no fuso do equipamento. */
export const hojeISO = (agora = new Date()): string =>
  `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;

export const emUTC = (d: string): Date => new Date(`${d}T00:00:00Z`);

export const somarDias = (d: string, n: number): string => {
  const x = emUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

/** 1 = segunda … 7 = domingo. */
export const diaSemana = (d: string): number => emUTC(d).getUTCDay() || 7;

/** Segunda-feira da semana que contém o dia. */
export const segunda = (d: string): string => somarDias(d, 1 - diaSemana(d));

export const formatar = (d: string, opcoes: Intl.DateTimeFormatOptions): string =>
  emUTC(d).toLocaleDateString('pt-PT', { timeZone: 'UTC', ...opcoes });

export const maior = (a: string, b: string): string => (a > b ? a : b);
export const menor = (a: string, b: string): string => (a < b ? a : b);
