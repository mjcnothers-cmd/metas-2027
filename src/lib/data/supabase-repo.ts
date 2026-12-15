// Implementação de produção: Supabase (Postgres + RLS). Todas as consultas são filtradas pelo RLS.
import { supabase } from '../supabase/client';
import type {
  Account, AccountSnapshot, AuditRow, Etf, EtfCotacao, EtfOperacao, Frequencia, Goal, GoalEntry, GoalPeriod,
  Item, Movimento, PlanoPoupanca, Tarefa, TarefaFeita, FeriasAno, FeriasPeriodo,
} from '../types';
import type { CamposObjetivo, Dados, NovoObjetivo, NovoRegisto, Repo } from './repo';

const erro = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

export const supabaseRepo: Repo = {
  modo: 'supabase',

  async carregar(): Promise<Dados> {
    const db = supabase();
    const num = <T,>(linhas: unknown[] | null, campos: string[]) =>
      (linhas ?? []).map((l) => {
        const o = { ...(l as Record<string, unknown>) };
        for (const c of campos) if (o[c] != null) o[c] = Number(o[c]);
        return o as T;
      });
    const r = await Promise.all([
      db.from('goals').select('*').order('created_at', { ascending: true }),
      db.from('goal_periods').select('*').order('inicio', { ascending: true }),
      db.from('goal_entries').select('*').order('data', { ascending: true }),
      db.from('audit_log').select('*').order('alterado_em', { ascending: false }).limit(500),
      db.from('accounts').select('*').order('created_at', { ascending: true }),
      db.from('account_snapshots').select('*').order('data_referencia', { ascending: true }),
      db.from('transactions').select('*').order('data', { ascending: true }),
      db.from('etfs').select('*').order('created_at', { ascending: true }),
      db.from('etf_operacoes').select('*').order('data', { ascending: true }),
      db.from('etf_cotacoes').select('*').order('data', { ascending: true }),
      db.from('planos_poupanca').select('*').order('created_at', { ascending: true }),
      db.from('tarefas').select('*').order('data', { ascending: true }),
      db.from('tarefas_feitas').select('*'),
      db.from('itens').select('*').order('created_at', { ascending: true }),
      db.from('ferias').select('*').order('inicio', { ascending: true }),
      db.from('ferias_anos').select('*'),
    ]);
    for (const x of r) erro(x.error);
    const [g, p, e, a, ac, sn, tr, et, op, co, pl, ta, tf, it, fe, fa] = r.map((x) => x.data);
    return {
      goals: (g ?? []) as Goal[],
      periods: num<GoalPeriod>(p, ['alvo']),
      entries: num<GoalEntry>(e, ['valor']),
      audit: (a ?? []) as AuditRow[],
      accounts: (ac ?? []) as Account[],
      snapshots: num<AccountSnapshot>(sn, ['valor']),
      movimentos: num<Movimento>(tr, ['valor']),
      etfs: (et ?? []) as Etf[],
      etfOperacoes: num<EtfOperacao>(op, ['unidades', 'preco', 'comissao']),
      etfCotacoes: num<EtfCotacao>(co, ['preco']),
      planos: num<PlanoPoupanca>(pl, ['mensal', 'alvo_anual']),
      tarefas: (ta ?? []).map((t) => ({ ...(t as Tarefa), hora: (t as Tarefa).hora ? String((t as Tarefa).hora).slice(0, 5) : null })),
      tarefasFeitas: (tf ?? []) as TarefaFeita[],
      itens: num<Item>(it, ['valor']),
      ferias: (fe ?? []) as FeriasPeriodo[],
      feriasAnos: num<FeriasAno>(fa, ['direito', 'transitados']),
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

  // ---------- contas e movimentos ----------
  async criarConta(c) {
    erro((await supabase().from('accounts').insert({ nome: c.nome.trim(), tipo: c.tipo })).error);
  },
  async atualizarConta(id, campos) {
    erro((await supabase().from('accounts').update(campos).eq('id', id)).error);
  },
  async arquivarConta(id, arquivada) {
    erro((await supabase().from('accounts').update({ arquivada_em: arquivada ? new Date().toISOString() : null }).eq('id', id)).error);
  },
  async registarSaldo(s) {
    erro((await supabase().from('account_snapshots').insert({ ...s, substitui_id: s.substitui_id ?? null })).error);
  },
  async registarMovimento(m) {
    erro((await supabase().from('transactions').insert({ ...m, categoria: m.categoria || 'Outros', substitui_id: m.substitui_id ?? null })).error);
  },

  // ---------- ETF ----------
  async criarEtf(n) {
    erro((await supabase().from('etfs').insert({ nome: n.nome.trim(), ticker: n.ticker.trim().toUpperCase(), isin: n.isin.trim().toUpperCase() })).error);
  },
  async atualizarEtf(id, campos) {
    erro((await supabase().from('etfs').update(campos).eq('id', id)).error);
  },
  async arquivarEtf(id, arquivado) {
    erro((await supabase().from('etfs').update({ arquivado_em: arquivado ? new Date().toISOString() : null }).eq('id', id)).error);
  },
  async registarOperacaoEtf(o) {
    erro((await supabase().from('etf_operacoes').insert({ ...o, substitui_id: o.substitui_id ?? null })).error);
  },
  async registarCotacao(c) {
    erro((await supabase().from('etf_cotacoes').insert({ ...c, substitui_id: c.substitui_id ?? null })).error);
  },

  // ---------- plano de poupança ----------
  async criarPlano(p) {
    erro((await supabase().from('planos_poupanca').insert({ ...p, conta_id: p.origem === 'conta' ? p.conta_id : null })).error);
  },
  async atualizarPlano(id, campos) {
    erro((await supabase().from('planos_poupanca').update(campos).eq('id', id)).error);
  },
  async arquivarPlano(id, arquivado) {
    erro((await supabase().from('planos_poupanca').update({ arquivado_em: arquivado ? new Date().toISOString() : null }).eq('id', id)).error);
  },

  // ---------- planeador ----------
  async criarTarefa(t) {
    erro((await supabase().from('tarefas').insert(t)).error);
  },
  async atualizarTarefa(id, campos) {
    erro((await supabase().from('tarefas').update(campos).eq('id', id)).error);
  },
  async arquivarTarefa(id) {
    erro((await supabase().from('tarefas').update({ arquivada_em: new Date().toISOString() }).eq('id', id)).error);
  },
  async marcarTarefa(tarefaId, data, feita) {
    const t = supabase().from('tarefas_feitas');
    if (feita) erro((await t.upsert({ tarefa_id: tarefaId, data }, { onConflict: 'tarefa_id,data', ignoreDuplicates: true })).error);
    else erro((await t.delete().eq('tarefa_id', tarefaId).eq('data', data)).error);
  },

  // ---------- itens ----------
  async criarItem(i) {
    erro((await supabase().from('itens').insert(i)).error);
  },
  async atualizarItem(id, campos) {
    erro((await supabase().from('itens').update(campos).eq('id', id)).error);
  },
  async arquivarItem(id, arquivado) {
    erro((await supabase().from('itens').update({ arquivado_em: arquivado ? new Date().toISOString() : null }).eq('id', id)).error);
  },

  // ---------- férias ----------
  async marcarFerias(f) {
    erro((await supabase().from('ferias').insert({ inicio: f.inicio, fim: f.fim, nota: f.nota.trim() })).error);
  },
  async eliminarFerias(id) {
    erro((await supabase().from('ferias').delete().eq('id', id)).error);
  },
  async definirDireitoFerias(ano, direito, transitados) {
    erro((await supabase().from('ferias_anos').upsert({ ano, direito, transitados }, { onConflict: 'user_id,ano' })).error);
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
