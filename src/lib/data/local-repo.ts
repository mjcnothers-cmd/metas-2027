// Modo local de demonstração: guarda no navegador deste dispositivo. NÃO é o modo de produção.
// Segue as mesmas regras da base de dados: histórico só de acrescentar, correções por substitui_id,
// alterações registadas em auditoria, e objetivos com registos não se eliminam.
import type { AuditRow, Frequencia, Goal, GoalEntry, GoalPeriod } from '../types';
import type { CamposObjetivo, Dados, NovoObjetivo, NovoRegisto, Repo } from './repo';

const CHAVE = 'metas-local-v1';
const agora = () => new Date().toISOString();
const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

interface Estado extends Dados { nome: string; }

function ler(): Estado {
  try {
    const raw = localStorage.getItem(CHAVE);
    if (raw) return JSON.parse(raw) as Estado;
  } catch { /* estado corrompido: começa vazio */ }
  return { goals: [], periods: [], entries: [], audit: [], nome: '' };
}

function gravar(e: Estado) {
  localStorage.setItem(CHAVE, JSON.stringify(e));
}

function auditar(e: Estado, entidade: string, entidadeId: string, campo: string, anterior: string | null, novo: string | null) {
  const linha: AuditRow = {
    id: e.audit.length + 1, entidade, entidade_id: entidadeId, campo,
    valor_anterior: anterior, valor_novo: novo, alterado_em: agora(),
  };
  e.audit.unshift(linha);
}

export const localRepo: Repo = {
  modo: 'local',

  async carregar() {
    const e = ler();
    return { goals: e.goals, periods: e.periods, entries: e.entries, audit: e.audit };
  },

  async criarObjetivo(o: NovoObjetivo) {
    if (o.alvo < 0) throw new Error('O alvo não pode ser negativo');
    const e = ler();
    const gid = id();
    const goal: Goal = {
      id: gid, modulo: o.modulo, titulo: o.titulo, tipo: o.tipo, unidade: o.unidade,
      data_inicio: o.data_inicio, data_fim: o.data_fim, arquivado_em: null, created_at: agora(),
    };
    const periodo: GoalPeriod = {
      id: id(), goal_id: gid, inicio: o.data_inicio, fim: o.data_fim,
      frequencia: o.frequencia, alvo: o.alvo, created_at: agora(),
    };
    e.goals.push(goal);
    e.periods.push(periodo);
    auditar(e, 'goals', gid, '_criado', null, 'sim');
    auditar(e, 'goal_periods', periodo.id, '_criado', null, 'sim');
    gravar(e);
  },

  async atualizarObjetivo(gid: string, campos: CamposObjetivo) {
    const e = ler();
    const g = e.goals.find((x) => x.id === gid);
    if (!g) throw new Error('Objetivo não encontrado');
    for (const [k, v] of Object.entries(campos) as [keyof Goal, unknown][]) {
      const anterior = g[k] as unknown;
      if (anterior === v) continue;
      auditar(e, 'goals', gid, k, anterior == null ? null : String(anterior), v == null ? null : String(v));
      (g as unknown as Record<string, unknown>)[k] = v;
    }
    gravar(e);
  },

  async novoPeriodo(gid: string, inicio: string, frequencia: Frequencia, alvo: number) {
    if (alvo < 0) throw new Error('O alvo não pode ser negativo');
    const e = ler();
    const g = e.goals.find((x) => x.id === gid);
    if (!g) throw new Error('Objetivo não encontrado');
    if (inicio < g.data_inicio) throw new Error('O novo período não pode começar antes do objetivo');
    if (g.data_fim && inicio > g.data_fim) throw new Error('O novo período começa depois do fim do objetivo');
    if (e.periods.some((p) => p.goal_id === gid && p.inicio === inicio)) throw new Error('Já existe um período a começar nesta data');
    const diaAnterior = new Date(`${inicio}T00:00:00Z`);
    diaAnterior.setUTCDate(diaAnterior.getUTCDate() - 1);
    const fimAnterior = diaAnterior.toISOString().slice(0, 10);
    for (const p of e.periods) {
      if (p.goal_id === gid && p.inicio < inicio && (p.fim === null || p.fim >= inicio)) {
        auditar(e, 'goal_periods', p.id, 'fim', p.fim, fimAnterior);
        p.fim = fimAnterior;
      }
    }
    const novo: GoalPeriod = { id: id(), goal_id: gid, inicio, fim: g.data_fim, frequencia, alvo, created_at: agora() };
    e.periods.push(novo);
    auditar(e, 'goal_periods', novo.id, '_criado', null, 'sim');
    gravar(e);
  },

  async arquivar(gid: string, arquivado: boolean) {
    const e = ler();
    const g = e.goals.find((x) => x.id === gid);
    if (!g) throw new Error('Objetivo não encontrado');
    const novo = arquivado ? agora() : null;
    auditar(e, 'goals', gid, 'arquivado_em', g.arquivado_em, novo);
    g.arquivado_em = novo;
    gravar(e);
  },

  async eliminar(gid: string) {
    const e = ler();
    if (e.entries.some((r) => r.goal_id === gid)) {
      throw new Error('O objetivo tem registos históricos e não pode ser eliminado. Arquive-o.');
    }
    e.goals = e.goals.filter((g) => g.id !== gid);
    e.periods = e.periods.filter((p) => p.goal_id !== gid);
    auditar(e, 'goals', gid, '_eliminado', 'sim', null);
    gravar(e);
  },

  async registar(r: NovoRegisto) {
    const e = ler();
    if (r.valor < 0) throw new Error('O valor não pode ser negativo');
    const linha: GoalEntry = {
      id: id(), goal_id: r.goal_id, data: r.data, valor: r.valor, nota: r.nota,
      substitui_id: r.substitui_id ?? null, created_at: agora(),
    };
    e.entries.push(linha);
    gravar(e);
  },

  async getNome() {
    return ler().nome;
  },

  async setNome(nome: string) {
    const e = ler();
    e.nome = nome;
    gravar(e);
  },
};
