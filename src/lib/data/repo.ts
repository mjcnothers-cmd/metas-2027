// Contrato de dados da aplicação. A interface é a mesma para Supabase (produção) e para o modo local (testes).
import type { AuditRow, Frequencia, Goal, GoalEntry, GoalPeriod, GoalTipo } from '../types';

export interface Dados {
  goals: Goal[];
  periods: GoalPeriod[];
  entries: GoalEntry[];
  audit: AuditRow[];
}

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

export interface Repo {
  readonly modo: 'supabase' | 'local';
  carregar(): Promise<Dados>;
  criarObjetivo(o: NovoObjetivo): Promise<void>;
  atualizarObjetivo(id: string, campos: CamposObjetivo): Promise<void>;
  novoPeriodo(goalId: string, inicio: string, frequencia: Frequencia, alvo: number): Promise<void>;
  arquivar(id: string, arquivado: boolean): Promise<void>;
  eliminar(id: string): Promise<void>;
  registar(r: NovoRegisto): Promise<void>;
  getNome(): Promise<string>;
  setNome(nome: string): Promise<void>;
}
