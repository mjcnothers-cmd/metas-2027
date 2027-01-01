export type Periodo = 'qualquer' | 'manha' | 'tarde' | 'noite';

/** Dias da semana: 1 = segunda … 7 = domingo. */
export type Frequencia = { tipo: 'diaria' } | { tipo: 'dias'; dias: number[] } | { tipo: 'semanal'; vezes: number };

/** Regra em vigor a partir de `desde`. O passado mantém a regra da altura. */
export interface Regra {
  desde: string;
  registo: 'feito' | 'contador' | 'limite';
  meta: number;
  unidade: string;
  frequencia: Frequencia;
}

export type Cor = 'azul' | 'laranja' | 'amarelo' | 'rosa' | 'verde';

export interface Habito {
  id: string;
  nome: string;
  icone: string;
  cor: Cor;
  periodo: Periodo;
  inicio: string;
  arquivadoEm: string | null;
  /** Intervalos em arquivo, de `de` (inclusive) a `ate` (exclusive). Não contam para nada. */
  pausas: { de: string; ate: string }[];
  ordem: number;
  regras: Regra[];
}

/** Valor por dia de um hábito. */
export type RegistosHabito = Record<string, number>;
export type Registos = Record<string, RegistosHabito>;

export interface Estado {
  versao: 1;
  habitos: Habito[];
  registos: Registos;
}
