// Contrato de dados da aplicação. A interface é a mesma para Supabase (produção) e para o modo local.
import type {
  Account,
  AccountSnapshot,
  AuditRow,
  ContaTipo,
  Etf,
  EtfCotacao,
  EtfOperacao,
  EtfOperacaoTipo,
  Frequencia,
  Goal,
  GoalEntry,
  GoalPeriod,
  GoalTipo,
  Item,
  ItemEstado,
  Movimento,
  MovimentoTipo,
  PlanoOrigem,
  PlanoPoupanca,
  Prioridade,
  Recorrencia,
  Tarefa,
  TarefaFeita,
  FeriasAno,
  FeriasPeriodo,
} from '../types';

export interface Dados {
  goals: Goal[];
  periods: GoalPeriod[];
  entries: GoalEntry[];
  audit: AuditRow[];
  accounts: Account[];
  snapshots: AccountSnapshot[];
  movimentos: Movimento[];
  etfs: Etf[];
  etfOperacoes: EtfOperacao[];
  etfCotacoes: EtfCotacao[];
  planos: PlanoPoupanca[];
  tarefas: Tarefa[];
  tarefasFeitas: TarefaFeita[];
  itens: Item[];
  ferias: FeriasPeriodo[];
  feriasAnos: FeriasAno[];
}

export const DADOS_VAZIOS: Dados = {
  goals: [], periods: [], entries: [], audit: [],
  accounts: [], snapshots: [], movimentos: [],
  etfs: [], etfOperacoes: [], etfCotacoes: [],
  planos: [], tarefas: [], tarefasFeitas: [], itens: [],
  ferias: [], feriasAnos: [],
};

export interface NovoObjetivo {
  modulo: string;
  titulo: string;
  tipo: GoalTipo;
  unidade: string;
  data_inicio: string;
  data_fim: string | null;
  frequencia: Frequencia;
  alvo: number;
}

export interface NovoRegisto {
  goal_id: string;
  data: string;
  valor: number;
  nota: string;
  substitui_id?: string | null;
}

export type CamposObjetivo = Partial<Pick<Goal, 'titulo' | 'modulo' | 'unidade' | 'data_fim'>>;

// ---------- Finanças ----------
export interface NovaConta { nome: string; tipo: ContaTipo }
export interface NovoSaldo { account_id: string; data_referencia: string; valor: number; substitui_id?: string | null }
export interface NovoMovimento {
  data: string;
  tipo: MovimentoTipo;
  categoria: string;
  descricao: string;
  valor: number;
  conta_id: string;
  conta_destino_id: string | null;
  substitui_id?: string | null;
}
export interface NovoEtf { nome: string; ticker: string; isin: string }
export interface NovaOperacaoEtf {
  etf_id: string;
  data: string;
  tipo: EtfOperacaoTipo;
  unidades: number;
  preco: number;
  comissao: number;
  substitui_id?: string | null;
}
export interface NovaCotacao { etf_id: string; data: string; preco: number; substitui_id?: string | null }
export interface NovoPlano { nome: string; origem: PlanoOrigem; conta_id: string | null; mensal: number; alvo_anual: number | null; ano: number }

// ---------- Planeador ----------
export interface NovaTarefa {
  titulo: string;
  data: string;
  hora: string | null;
  prioridade: Prioridade;
  modulo: string | null;
  recorrencia: Recorrencia;
  nota: string;
}

// ---------- Itens ----------
export interface NovoItem {
  modulo: string;
  titulo: string;
  estado: ItemEstado;
  data_inicio: string | null;
  data_fim: string | null;
  valor: number | null;
  progresso: number;
  nota: string;
}

export interface NovasFerias { inicio: string; fim: string; nota: string }

export interface Repo {
  readonly modo: 'supabase' | 'local';
  carregar(): Promise<Dados>;

  // objetivos
  criarObjetivo(o: NovoObjetivo): Promise<void>;
  atualizarObjetivo(id: string, campos: CamposObjetivo): Promise<void>;
  novoPeriodo(goalId: string, inicio: string, frequencia: Frequencia, alvo: number): Promise<void>;
  arquivar(id: string, arquivado: boolean): Promise<void>;
  eliminar(id: string): Promise<void>;
  registar(r: NovoRegisto): Promise<void>;

  // contas e movimentos
  criarConta(c: NovaConta): Promise<void>;
  atualizarConta(id: string, campos: Partial<Pick<Account, 'nome'>>): Promise<void>;
  arquivarConta(id: string, arquivada: boolean): Promise<void>;
  registarSaldo(s: NovoSaldo): Promise<void>;
  registarMovimento(m: NovoMovimento): Promise<void>;

  // ETF
  criarEtf(e: NovoEtf): Promise<void>;
  atualizarEtf(id: string, campos: Partial<Pick<Etf, 'nome' | 'ticker' | 'isin'>>): Promise<void>;
  arquivarEtf(id: string, arquivado: boolean): Promise<void>;
  registarOperacaoEtf(o: NovaOperacaoEtf): Promise<void>;
  registarCotacao(c: NovaCotacao): Promise<void>;

  // plano de poupança
  criarPlano(p: NovoPlano): Promise<void>;
  atualizarPlano(id: string, campos: Partial<Pick<PlanoPoupanca, 'nome' | 'mensal' | 'alvo_anual'>>): Promise<void>;
  arquivarPlano(id: string, arquivado: boolean): Promise<void>;

  // planeador
  criarTarefa(t: NovaTarefa): Promise<void>;
  atualizarTarefa(id: string, campos: Partial<NovaTarefa>): Promise<void>;
  arquivarTarefa(id: string): Promise<void>;
  marcarTarefa(tarefaId: string, data: string, feita: boolean): Promise<void>;

  // itens dos módulos
  criarItem(i: NovoItem): Promise<void>;
  atualizarItem(id: string, campos: Partial<NovoItem>): Promise<void>;
  arquivarItem(id: string, arquivado: boolean): Promise<void>;

  // férias
  marcarFerias(f: NovasFerias): Promise<void>;
  eliminarFerias(id: string): Promise<void>;
  definirDireitoFerias(ano: number, direito: number, transitados: number): Promise<void>;

  // perfil
  getNome(): Promise<string>;
  setNome(nome: string): Promise<void>;
}
