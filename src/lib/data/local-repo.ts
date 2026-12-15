// Modo local: guarda no navegador deste dispositivo. Segue as mesmas regras da base de dados:
// históricos só de acrescentar, correções por substitui_id, alterações registadas em auditoria,
// e objetivos com registos não se eliminam.
import type {
  Account,
  AccountSnapshot,
  AuditRow,
  Etf,
  EtfCotacao,
  EtfOperacao,
  Frequencia,
  Goal,
  GoalEntry,
  GoalPeriod,
  Item,
  Movimento,
  PlanoPoupanca,
  Tarefa,
  TarefaFeita,
  FeriasAno,
  FeriasPeriodo,
} from '../types';
import type { CamposObjetivo, Dados, NovoObjetivo, NovoRegisto, Repo } from './repo';
import { DADOS_VAZIOS } from './repo';

export const CHAVE_LOCAL = 'metas-local-v1';
const agora = () => new Date().toISOString();
const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

interface Estado extends Dados {
  nome: string;
}

/** Lê o estado e completa campos em falta (dados guardados por versões anteriores mantêm-se). */
function ler(): Estado {
  try {
    const raw = localStorage.getItem(CHAVE_LOCAL);
    if (raw) return normalizar({ ...DADOS_VAZIOS, nome: '', ...(JSON.parse(raw) as Partial<Estado>) } as Estado);
  } catch {
    /* estado corrompido: começa vazio */
  }
  return { ...structuredClone(DADOS_VAZIOS), nome: '' };
}

/** "Desenvolvimento profissional" foi integrado em "Formação e desenvolvimento". */
function normalizar(e: Estado): Estado {
  const mover = <T extends { modulo: string | null }>(l: T[]) => l.map((x) => (x.modulo === 'desenvolvimento' ? { ...x, modulo: 'formacao' } : x));
  return { ...e, goals: mover(e.goals), itens: mover(e.itens), tarefas: mover(e.tarefas) };
}

function gravar(e: Estado) {
  localStorage.setItem(CHAVE_LOCAL, JSON.stringify(e));
}

function auditar(e: Estado, entidade: string, entidadeId: string, campo: string, anterior: string | null, novo: string | null) {
  const linha: AuditRow = {
    id: e.audit.length + 1, entidade, entidade_id: entidadeId, campo,
    valor_anterior: anterior, valor_novo: novo, alterado_em: agora(),
  };
  e.audit.unshift(linha);
}

/** Atualiza campos de um registo e audita cada alteração. */
function alterar<T extends { id: string }>(e: Estado, lista: T[], entidade: string, rid: string, campos: object, naoEncontrado: string) {
  const alvo = lista.find((x) => x.id === rid);
  if (!alvo) throw new Error(naoEncontrado);
  for (const [k, v] of Object.entries(campos) as [keyof T, unknown][]) {
    if (v === undefined) continue;
    const anterior = alvo[k] as unknown;
    if (anterior === v) continue;
    auditar(e, entidade, rid, String(k), anterior == null ? null : String(anterior), v == null ? null : String(v));
    (alvo as Record<keyof T, unknown>)[k] = v;
  }
}

const positivo = (v: number, msg: string) => {
  if (!(v > 0)) throw new Error(msg);
};

export const localRepo: Repo = {
  modo: 'local',

  async carregar() {
    const { nome: _nome, ...dados } = ler();
    void _nome;
    return dados;
  },

  // ---------- objetivos ----------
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
    alterar(e, e.goals, 'goals', gid, campos, 'Objetivo não encontrado');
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
    alterar(e, e.goals, 'goals', gid, { arquivado_em: arquivado ? agora() : null }, 'Objetivo não encontrado');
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

  // ---------- contas e movimentos ----------
  async criarConta(c) {
    const e = ler();
    if (!c.nome.trim()) throw new Error('Indique o nome da conta');
    const conta: Account = {
      id: id(), nome: c.nome.trim(), tipo: c.tipo, natureza: c.tipo === 'divida' ? 'passivo' : 'ativo',
      arquivada_em: null, created_at: agora(),
    };
    e.accounts.push(conta);
    auditar(e, 'accounts', conta.id, '_criado', null, 'sim');
    gravar(e);
  },

  async atualizarConta(cid, campos) {
    const e = ler();
    alterar(e, e.accounts, 'accounts', cid, campos, 'Conta não encontrada');
    gravar(e);
  },

  async arquivarConta(cid, arquivada) {
    const e = ler();
    alterar(e, e.accounts, 'accounts', cid, { arquivada_em: arquivada ? agora() : null }, 'Conta não encontrada');
    gravar(e);
  },

  async registarSaldo(s) {
    const e = ler();
    if (s.valor < 0) throw new Error('O saldo não pode ser negativo (as dívidas registam-se como valor em dívida)');
    if (!e.accounts.some((c) => c.id === s.account_id)) throw new Error('Conta não encontrada');
    const linha: AccountSnapshot = {
      id: id(), account_id: s.account_id, data_referencia: s.data_referencia, valor: s.valor,
      substitui_id: s.substitui_id ?? null, created_at: agora(),
    };
    e.snapshots.push(linha);
    gravar(e);
  },

  async registarMovimento(m) {
    const e = ler();
    positivo(m.valor, 'O valor tem de ser maior que zero');
    if (m.tipo === 'transferencia' && (!m.conta_destino_id || m.conta_destino_id === m.conta_id)) {
      throw new Error('Uma transferência precisa de uma conta de destino diferente da de origem');
    }
    if (m.tipo !== 'transferencia' && m.conta_destino_id) throw new Error('Só as transferências têm conta de destino');
    const linha: Movimento = {
      id: id(), data: m.data, tipo: m.tipo, categoria: m.categoria || 'Outros', descricao: m.descricao,
      valor: m.valor, conta_id: m.conta_id, conta_destino_id: m.conta_destino_id,
      substitui_id: m.substitui_id ?? null, created_at: agora(),
    };
    e.movimentos.push(linha);
    gravar(e);
  },

  // ---------- ETF ----------
  async criarEtf(n) {
    const e = ler();
    if (!n.nome.trim()) throw new Error('Indique o nome do ETF');
    const etf: Etf = { id: id(), nome: n.nome.trim(), ticker: n.ticker.trim().toUpperCase(), isin: n.isin.trim().toUpperCase(), arquivado_em: null, created_at: agora() };
    e.etfs.push(etf);
    auditar(e, 'etfs', etf.id, '_criado', null, 'sim');
    gravar(e);
  },

  async atualizarEtf(eid, campos) {
    const e = ler();
    alterar(e, e.etfs, 'etfs', eid, campos, 'ETF não encontrado');
    gravar(e);
  },

  async arquivarEtf(eid, arquivado) {
    const e = ler();
    alterar(e, e.etfs, 'etfs', eid, { arquivado_em: arquivado ? agora() : null }, 'ETF não encontrado');
    gravar(e);
  },

  async registarOperacaoEtf(o) {
    const e = ler();
    if (!e.etfs.some((x) => x.id === o.etf_id)) throw new Error('ETF não encontrado');
    // uma correção pode anular (unidades 0); uma operação nova tem de ter unidades e preço
    if (!o.substitui_id) {
      positivo(o.unidades, 'As unidades têm de ser maiores que zero');
      positivo(o.preco, 'O preço tem de ser maior que zero');
    }
    if (o.unidades < 0 || o.preco < 0 || o.comissao < 0) throw new Error('Os valores não podem ser negativos');
    const linha: EtfOperacao = {
      id: id(), etf_id: o.etf_id, data: o.data, tipo: o.tipo, unidades: o.unidades, preco: o.preco,
      comissao: o.comissao, substitui_id: o.substitui_id ?? null, created_at: agora(),
    };
    e.etfOperacoes.push(linha);
    gravar(e);
  },

  async registarCotacao(c) {
    const e = ler();
    if (!e.etfs.some((x) => x.id === c.etf_id)) throw new Error('ETF não encontrado');
    positivo(c.preco, 'A cotação tem de ser maior que zero');
    const linha: EtfCotacao = { id: id(), etf_id: c.etf_id, data: c.data, preco: c.preco, substitui_id: c.substitui_id ?? null, created_at: agora() };
    e.etfCotacoes.push(linha);
    gravar(e);
  },

  // ---------- plano de poupança ----------
  async criarPlano(p) {
    const e = ler();
    if (!p.nome.trim()) throw new Error('Indique o nome do plano');
    if (p.mensal < 0) throw new Error('O valor mensal não pode ser negativo');
    if (p.origem === 'conta' && !p.conta_id) throw new Error('Escolha a conta onde entram as contribuições');
    const plano: PlanoPoupanca = { id: id(), ...p, nome: p.nome.trim(), conta_id: p.origem === 'conta' ? p.conta_id : null, arquivado_em: null, created_at: agora() };
    e.planos.push(plano);
    auditar(e, 'planos_poupanca', plano.id, '_criado', null, 'sim');
    gravar(e);
  },

  async atualizarPlano(pid, campos) {
    const e = ler();
    alterar(e, e.planos, 'planos_poupanca', pid, campos, 'Plano não encontrado');
    gravar(e);
  },

  async arquivarPlano(pid, arquivado) {
    const e = ler();
    alterar(e, e.planos, 'planos_poupanca', pid, { arquivado_em: arquivado ? agora() : null }, 'Plano não encontrado');
    gravar(e);
  },

  // ---------- planeador ----------
  async criarTarefa(t) {
    const e = ler();
    if (!t.titulo.trim()) throw new Error('Indique o título da tarefa');
    const tarefa: Tarefa = { id: id(), ...t, titulo: t.titulo.trim(), arquivada_em: null, created_at: agora() };
    e.tarefas.push(tarefa);
    gravar(e);
  },

  async atualizarTarefa(tid, campos) {
    const e = ler();
    alterar(e, e.tarefas, 'tarefas', tid, campos, 'Tarefa não encontrada');
    gravar(e);
  },

  async arquivarTarefa(tid) {
    const e = ler();
    alterar(e, e.tarefas, 'tarefas', tid, { arquivada_em: agora() }, 'Tarefa não encontrada');
    gravar(e);
  },

  async marcarTarefa(tarefaId, data, feita) {
    const e = ler();
    const existe = e.tarefasFeitas.some((f) => f.tarefa_id === tarefaId && f.data === data);
    if (feita && !existe) {
      const linha: TarefaFeita = { id: id(), tarefa_id: tarefaId, data, created_at: agora() };
      e.tarefasFeitas.push(linha);
    }
    if (!feita) e.tarefasFeitas = e.tarefasFeitas.filter((f) => !(f.tarefa_id === tarefaId && f.data === data));
    gravar(e);
  },

  // ---------- itens ----------
  async criarItem(i) {
    const e = ler();
    if (!i.titulo.trim()) throw new Error('Indique o título');
    if (i.progresso < 0 || i.progresso > 100) throw new Error('O progresso tem de estar entre 0 e 100');
    const item: Item = { id: id(), ...i, titulo: i.titulo.trim(), arquivado_em: null, created_at: agora() };
    e.itens.push(item);
    auditar(e, 'itens', item.id, '_criado', null, 'sim');
    gravar(e);
  },

  async atualizarItem(iid, campos) {
    const e = ler();
    if (campos.progresso !== undefined && (campos.progresso < 0 || campos.progresso > 100)) throw new Error('O progresso tem de estar entre 0 e 100');
    alterar(e, e.itens, 'itens', iid, campos, 'Registo não encontrado');
    gravar(e);
  },

  async arquivarItem(iid, arquivado) {
    const e = ler();
    alterar(e, e.itens, 'itens', iid, { arquivado_em: arquivado ? agora() : null }, 'Registo não encontrado');
    gravar(e);
  },

  // ---------- férias ----------
  async marcarFerias(f) {
    const e = ler();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(f.fim)) throw new Error('Datas inválidas');
    if (f.fim < f.inicio) throw new Error('A data de fim tem de ser igual ou posterior ao início');
    const sobreposto = e.ferias.find((p) => p.inicio <= f.fim && p.fim >= f.inicio);
    if (sobreposto) throw new Error(`Sobrepõe-se a férias já marcadas (${sobreposto.inicio} a ${sobreposto.fim})`);
    const linha: FeriasPeriodo = { id: id(), inicio: f.inicio, fim: f.fim, nota: f.nota.trim(), created_at: agora() };
    e.ferias.push(linha);
    auditar(e, 'ferias', linha.id, '_criado', null, `${f.inicio} a ${f.fim}`);
    gravar(e);
  },

  async eliminarFerias(fid) {
    const e = ler();
    const p = e.ferias.find((x) => x.id === fid);
    if (!p) throw new Error('Período não encontrado');
    e.ferias = e.ferias.filter((x) => x.id !== fid);
    auditar(e, 'ferias', fid, '_eliminado', `${p.inicio} a ${p.fim}`, null);
    gravar(e);
  },

  async definirDireitoFerias(ano, direito, transitados) {
    if (!(direito >= 0 && direito <= 60) || !(transitados >= 0 && transitados <= 60)) throw new Error('Indique valores entre 0 e 60 dias');
    const e = ler();
    const atual = e.feriasAnos.find((x) => x.ano === ano);
    if (atual) {
      alterar(e, e.feriasAnos, 'ferias_anos', atual.id, { direito, transitados }, 'Ano não encontrado');
    } else {
      const linha: FeriasAno = { id: id(), ano, direito, transitados, created_at: agora() };
      e.feriasAnos.push(linha);
    }
    gravar(e);
  },

  // ---------- perfil ----------
  async getNome() {
    return ler().nome;
  },

  async setNome(nome: string) {
    const e = ler();
    e.nome = nome;
    gravar(e);
  },
};

// ---------- Cópia de segurança (só modo local) ----------
export function exportarLocal(): string {
  return JSON.stringify({ versao: 1, exportado_em: agora(), dados: ler() }, null, 2);
}

/** Substitui os dados locais por uma cópia de segurança. Valida a estrutura antes de gravar. */
export function importarLocal(texto: string) {
  let obj: unknown;
  try {
    obj = JSON.parse(texto);
  } catch {
    throw new Error('O ficheiro não é uma cópia de segurança válida (JSON inválido).');
  }
  const dados = (obj as { dados?: Partial<Estado> })?.dados;
  if (!dados || !Array.isArray(dados.goals) || !Array.isArray(dados.entries)) {
    throw new Error('O ficheiro não tem o formato de uma cópia de segurança desta aplicação.');
  }
  const estado: Estado = { ...structuredClone(DADOS_VAZIOS), nome: '', ...dados } as Estado;
  for (const k of Object.keys(DADOS_VAZIOS) as (keyof Dados)[]) {
    if (!Array.isArray(estado[k])) throw new Error(`Cópia de segurança inválida: campo "${k}" em falta.`);
  }
  gravar(estado);
}

export function apagarLocal() {
  localStorage.removeItem(CHAVE_LOCAL);
}
