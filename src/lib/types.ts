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
  { key: 'formacao', nome: 'Formação e desenvolvimento' },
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

// ---------- ETF ----------
export interface Etf {
  id: string;
  nome: string;
  ticker: string;
  isin: string;
  arquivado_em: string | null;
  created_at: string;
}

export type EtfOperacaoTipo = 'compra' | 'venda';

/** Compra ou venda (só acrescentar; correções por substitui_id). */
export interface EtfOperacao {
  id: string;
  etf_id: string;
  data: string;
  tipo: EtfOperacaoTipo;
  unidades: number;
  preco: number;        // preço por unidade (€)
  comissao: number;     // €
  substitui_id: string | null;
  created_at: string;
}

/** Cotação registada manualmente (só acrescentar). */
export interface EtfCotacao {
  id: string;
  etf_id: string;
  data: string;
  preco: number;
  substitui_id: string | null;
  created_at: string;
}

// ---------- Plano de poupança ----------
export type PlanoOrigem = 'conta' | 'etf';

/** Meta de contribuição mensal. Contribuições reais: transferências para a conta, ou compras de ETF. */
export interface PlanoPoupanca {
  id: string;
  nome: string;
  origem: PlanoOrigem;
  conta_id: string | null;
  mensal: number;
  alvo_anual: number | null;
  ano: number;
  arquivado_em: string | null;
  created_at: string;
}

// ---------- Planeador ----------
export type Prioridade = 'baixa' | 'media' | 'alta';
export type Recorrencia = 'nenhuma' | 'diaria' | 'semanal' | 'mensal';

export interface Tarefa {
  id: string;
  titulo: string;
  data: string;               // primeira ocorrência
  hora: string | null;        // HH:MM
  prioridade: Prioridade;
  modulo: string | null;
  recorrencia: Recorrencia;
  nota: string;
  arquivada_em: string | null;
  created_at: string;
}

/** Conclusão de uma ocorrência (data) de uma tarefa. */
export interface TarefaFeita {
  id: string;
  tarefa_id: string;
  data: string;
  created_at: string;
}

// ---------- Itens dos módulos (cursos, viagens, projetos, certificações) ----------
export type ItemEstado = 'por_iniciar' | 'em_curso' | 'concluido';

export interface Item {
  id: string;
  modulo: string;
  titulo: string;
  estado: ItemEstado;
  data_inicio: string | null;
  data_fim: string | null;
  valor: number | null;       // orçamento ou custo (€)
  progresso: number;          // 0–100
  nota: string;
  arquivado_em: string | null;
  created_at: string;
}

// ---------- Férias ----------
export interface FeriasPeriodo {
  id: string;
  inicio: string;
  fim: string;
  nota: string;
  created_at: string;
}

/** Direito a férias de um ano (dias úteis) e dias transitados do ano anterior. */
export interface FeriasAno {
  id: string;
  ano: number;
  direito: number;
  transitados: number;
  created_at: string;
}
