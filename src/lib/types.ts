// Tipos partilhados. Espelham as tabelas de supabase/migrations/0001_init.sql.

export type GoalTipo = 'numerico' | 'sim_nao';
export type Frequencia = 'diaria' | 'semanal' | 'mensal' | 'anual' | 'unica';

export interface Goal {
  id: string;
  modulo: string;
  titulo: string;
  tipo: GoalTipo;
  unidade: string;
  data_inicio: string;          // YYYY-MM-DD
  data_fim: string | null;
  arquivado_em: string | null;
  created_at: string;
}

export interface GoalPeriod {
  id: string;
  goal_id: string;
  inicio: string;
  fim: string | null;
  frequencia: Frequencia;
  alvo: number;
  created_at: string;
}

export interface GoalEntry {
  id: string;
  goal_id: string;
  data: string;
  valor: number;
  nota: string;
  substitui_id: string | null;
  created_at: string;
}

export interface AuditRow {
  id: number;
  entidade: string;
  entidade_id: string;
  campo: string;
  valor_anterior: string | null;
  valor_novo: string | null;
  alterado_em: string;
}

export interface Modulo {
  key: string;
  nome: string;
}

export const MODULOS: Modulo[] = [
  { key: 'saude', nome: 'Saúde e hábitos' },
  { key: 'financas', nome: 'Finanças pessoais' },
  { key: 'desenvolvimento', nome: 'Desenvolvimento profissional' },
  { key: 'formacao', nome: 'Formação e aprendizagem' },
  { key: 'viagens', nome: 'Viagens e experiências' },
  { key: 'projetos', nome: 'Hobbies e projetos pessoais' },
];

export const FREQUENCIAS: { value: Frequencia; label: string }[] = [
  { value: 'diaria', label: 'Diária' },
  { value: 'semanal', label: 'Semanal' },
  { value: 'mensal', label: 'Mensal' },
  { value: 'anual', label: 'Anual' },
  { value: 'unica', label: 'Única (todo o período)' },
];

// ---------- Finanças ----------
export type ContaTipo = 'conta' | 'deposito_prazo' | 'etf' | 'outro_ativo' | 'divida';
export type Natureza = 'ativo' | 'passivo';

export interface Account {
  id: string;
  nome: string;
  tipo: ContaTipo;
  natureza: Natureza;
  arquivada_em: string | null;
  created_at: string;
}

export interface AccountSnapshot {
  id: string;
  account_id: string;
  data_referencia: string;
  valor: number;
  substitui_id: string | null;
  created_at: string;
}

export type MovimentoTipo = 'receita' | 'despesa' | 'transferencia';

export interface Movimento {
  id: string;
  data: string;
  tipo: MovimentoTipo;
  categoria: string;
  descricao: string;
  valor: number;
  conta_id: string;
  conta_destino_id: string | null;
  substitui_id: string | null;
  created_at: string;
}
