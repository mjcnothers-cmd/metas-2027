// Implementação de produção: Supabase (Postgres + RLS). Todas as consultas são filtradas pelo RLS.
import { supabase } from '../supabase/client';
import type { AuditRow, Frequencia, Goal, GoalEntry, GoalPeriod } from '../types';
import type { CamposObjetivo, Dados, NovoObjetivo, NovoRegisto, Repo } from './repo';

const erro = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

export const supabaseRepo: Repo = {
  modo: 'supabase',

  async carregar(): Promise<Dados> {
    const db = supabase();
    const [g, p, e, a] = await Promise.all([
      db.from('goals').select('*').order('created_at', { ascending: true }),
      db.from('goal_periods').select('*').order('inicio', { ascending: true }),
      db.from('goal_entries').select('*').order('data', { ascending: true }),
      db.from('audit_log').select('*').order('alterado_em', { ascending: false }).limit(500),
    ]);
    erro(g.error); erro(p.error); erro(e.error); erro(a.error);
    return {
      goals: (g.data ?? []) as Goal[],
      periods: (p.data ?? []) as GoalPeriod[],
      entries: (e.data ?? []) as GoalEntry[],
      audit: (a.data ?? []) as AuditRow[],
    };
  },

  async criarObjetivo(o: NovoObjetivo) {
    const { error } = await supabase().rpc('criar_objetivo', {
      p_modulo: o.modulo, p_titulo: o.titulo, p_tipo: o.tipo, p_unidade: o.unidade,
      p_inicio: o.data_inicio, p_fim: o.data_fim, p_freq: o.frequencia, p_alvo: o.alvo,
    });
    erro(error);
  },

  async atualizarObjetivo(id: string, campos: CamposObjetivo) {
    const { error } = await supabase().from('goals').update(campos).eq('id', id);
    erro(error);
  },

  async novoPeriodo(goalId: string, inicio: string, frequencia: Frequencia, alvo: number) {
    const { error } = await supabase().rpc('novo_periodo', {
      p_goal: goalId, p_inicio: inicio, p_freq: frequencia, p_alvo: alvo,
    });
    erro(error);
  },

  async arquivar(id: string, arquivado: boolean) {
    const { error } = await supabase()
      .from('goals')
      .update({ arquivado_em: arquivado ? new Date().toISOString() : null })
      .eq('id', id);
    erro(error);
  },

  async eliminar(id: string) {
    const { error } = await supabase().from('goals').delete().eq('id', id);
    erro(error);
  },

  async registar(r: NovoRegisto) {
    const { error } = await supabase().from('goal_entries').insert({
      goal_id: r.goal_id, data: r.data, valor: r.valor, nota: r.nota, substitui_id: r.substitui_id ?? null,
    });
    erro(error);
  },

  async getNome() {
    const { data: { user } } = await supabase().auth.getUser();
    if (!user) return '';
    const { data } = await supabase().from('profiles').select('nome').eq('id', user.id).maybeSingle();
    return (data?.nome as string) ?? '';
  },

  async setNome(nome: string) {
    const { data: { user } } = await supabase().auth.getUser();
    if (!user) throw new Error('Sessão terminada. Volte a entrar.');
    const { error } = await supabase().from('profiles').upsert({ id: user.id, nome });
    erro(error);
  },
};
