-- Metas 2027 · esquema inicial (compatível com Supabase / Postgres 15+)
-- Princípios:
--  * Todas as tabelas têm user_id e RLS: cada utilizador só vê e altera os seus dados.
--  * Registos históricos (registos de objetivos, saldos, movimentos) são só de acrescentar:
--    UPDATE e DELETE são bloqueados por trigger. Uma correção cria um novo registo com substitui_id.
--  * Alterações a objetivos e períodos ficam registadas em audit_log.
--  * Objetivos não se apagam se tiverem registos: arquivam-se.

create extension if not exists pgcrypto;

-- ---------- Perfil ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null default '' check (length(nome) <= 80),
  moeda       text not null default 'EUR' check (moeda in ('EUR')),
  created_at  timestamptz not null default now()
);

-- ---------- Categorias configuráveis ----------
create table if not exists public.categorias (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  modulo        text not null check (length(modulo) between 1 and 40),
  nome          text not null check (length(trim(nome)) between 1 and 80),
  arquivada_em  timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------- Objetivos ----------
do $$ begin
  create type goal_tipo as enum ('numerico', 'sim_nao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type frequencia as enum ('diaria', 'semanal', 'mensal', 'anual', 'unica');
exception when duplicate_object then null; end $$;

create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  modulo        text not null check (length(modulo) between 1 and 40),
  titulo        text not null check (length(trim(titulo)) between 1 and 200),
  tipo          goal_tipo not null default 'numerico',
  unidade       text not null default '' check (length(unidade) <= 20),
  data_inicio   date not null,
  data_fim      date,
  arquivado_em  timestamptz,
  created_at    timestamptz not null default now(),
  check (data_fim is null or data_fim >= data_inicio)
);

-- Períodos: permitem alterar a meta sem alterar código (ex.: 3 -> 4 treinos por semana a partir de uma data).
create table if not exists public.goal_periods (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id     uuid not null references public.goals(id) on delete cascade,
  inicio      date not null,
  fim         date,
  frequencia  frequencia not null,
  alvo        numeric(14,2) not null check (alvo >= 0),
  created_at  timestamptz not null default now(),
  check (fim is null or fim >= inicio)
);

-- Registos de progresso (só acrescentar). Correções: novo registo com substitui_id.
create table if not exists public.goal_entries (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id       uuid not null references public.goals(id) on delete restrict,
  data          date not null,
  valor         numeric(14,2) not null check (valor >= 0),
  nota          text not null default '' check (length(nota) <= 500),
  substitui_id  uuid references public.goal_entries(id) on delete restrict,
  created_at    timestamptz not null default now()
);

-- ---------- Finanças ----------
do $$ begin
  create type conta_tipo as enum ('conta', 'deposito_prazo', 'etf', 'outro_ativo', 'divida');
exception when duplicate_object then null; end $$;

do $$ begin
  create type movimento_tipo as enum ('receita', 'despesa', 'transferencia');
exception when duplicate_object then null; end $$;

create table if not exists public.accounts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 120),
  tipo          conta_tipo not null,
  natureza      text generated always as (case when tipo = 'divida' then 'passivo' else 'ativo' end) stored,
  arquivada_em  timestamptz,
  created_at    timestamptz not null default now()
);

-- Saldos por data de referência (só acrescentar). Património = último saldo válido de cada conta.
create table if not exists public.account_snapshots (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id        uuid not null references public.accounts(id) on delete restrict,
  data_referencia   date not null,
  valor             numeric(14,2) not null check (valor >= 0),
  substitui_id      uuid references public.account_snapshots(id) on delete restrict,
  created_at        timestamptz not null default now()
);

-- Movimentos (só acrescentar). Transferências têm conta de origem e de destino e NÃO contam como receita/despesa.
create table if not exists public.transactions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data              date not null,
  tipo              movimento_tipo not null,
  categoria         text not null default 'Outros' check (length(categoria) between 1 and 80),
  descricao         text not null default '' check (length(descricao) <= 300),
  valor             numeric(14,2) not null check (valor > 0),
  conta_id          uuid not null references public.accounts(id) on delete restrict,
  conta_destino_id  uuid references public.accounts(id) on delete restrict,
  substitui_id      uuid references public.transactions(id) on delete restrict,
  created_at        timestamptz not null default now(),
  check (
    (tipo = 'transferencia' and conta_destino_id is not null and conta_destino_id <> conta_id)
    or (tipo <> 'transferencia' and conta_destino_id is null)
  )
);

-- ---------- Auditoria ----------
create table if not exists public.audit_log (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  entidade        text not null,
  entidade_id     uuid not null,
  campo           text not null,
  valor_anterior  text,
  valor_novo      text,
  alterado_em     timestamptz not null default now()
);

-- ---------- Funções de apoio ----------
create or replace function public.bloquear_alteracoes()
returns trigger language plpgsql as $$
begin
  raise exception 'Registo histórico de "%": não pode ser alterado nem apagado. Crie uma correção com substitui_id.', tg_table_name
    using errcode = 'P0001';
end $$;

create or replace function public.bloquear_eliminacao_com_registos()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.goal_entries where goal_id = old.id) then
    raise exception 'O objetivo tem registos históricos e não pode ser eliminado. Arquive-o.'
      using errcode = 'P0001';
  end if;
  return old;
end $$;

create or replace function public.registar_auditoria()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  k text;
  old_j jsonb := '{}'::jsonb;
  new_j jsonb := '{}'::jsonb;
  uid uuid;
  eid uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then old_j := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then new_j := to_jsonb(new); end if;
  uid := coalesce(
    case when tg_op = 'DELETE' then old.user_id else new.user_id end,
    auth.uid()
  );
  eid := case when tg_op = 'DELETE' then old.id else new.id end;

  if tg_op = 'INSERT' then
    insert into public.audit_log(user_id, entidade, entidade_id, campo, valor_anterior, valor_novo)
    values (uid, tg_table_name, eid, '_criado', null, 'sim');
    return null;
  end if;
  if tg_op = 'DELETE' then
    insert into public.audit_log(user_id, entidade, entidade_id, campo, valor_anterior, valor_novo)
    values (uid, tg_table_name, eid, '_eliminado', 'sim', null);
    return null;
  end if;

  for k in select distinct jsonb_object_keys(old_j || new_j) loop
    continue when k in ('id', 'user_id', 'created_at');
    continue when (old_j -> k) is not distinct from (new_j -> k);
    insert into public.audit_log(user_id, entidade, entidade_id, campo, valor_anterior, valor_novo)
    values (uid, tg_table_name, eid, k, old_j ->> k, new_j ->> k);
  end loop;
  return null;
end $$;

-- ---------- Triggers ----------
-- Histórico: bloqueio por instrução (for each statement), para que também falhe quando não há linhas afetadas.
drop trigger if exists goal_entries_imutaveis on public.goal_entries;
create trigger goal_entries_imutaveis before update or delete on public.goal_entries
  for each statement execute function public.bloquear_alteracoes();

drop trigger if exists account_snapshots_imutaveis on public.account_snapshots;
create trigger account_snapshots_imutaveis before update or delete on public.account_snapshots
  for each statement execute function public.bloquear_alteracoes();

drop trigger if exists transactions_imutaveis on public.transactions;
create trigger transactions_imutaveis before update or delete on public.transactions
  for each statement execute function public.bloquear_alteracoes();

drop trigger if exists goals_nao_eliminar_com_registos on public.goals;
create trigger goals_nao_eliminar_com_registos before delete on public.goals
  for each row execute function public.bloquear_eliminacao_com_registos();

drop trigger if exists goals_auditoria on public.goals;
create trigger goals_auditoria after insert or update or delete on public.goals
  for each row execute function public.registar_auditoria();

drop trigger if exists goal_periods_auditoria on public.goal_periods;
create trigger goal_periods_auditoria after insert or update or delete on public.goal_periods
  for each row execute function public.registar_auditoria();

drop trigger if exists accounts_auditoria on public.accounts;
create trigger accounts_auditoria after insert or update on public.accounts
  for each row execute function public.registar_auditoria();

-- ---------- Segurança por linha (RLS) ----------
alter table public.profiles          enable row level security;
alter table public.categorias        enable row level security;
alter table public.goals             enable row level security;
alter table public.goal_periods      enable row level security;
alter table public.goal_entries      enable row level security;
alter table public.accounts          enable row level security;
alter table public.account_snapshots enable row level security;
alter table public.transactions      enable row level security;
alter table public.audit_log         enable row level security;

drop policy if exists "perfil_proprio" on public.profiles;
create policy "perfil_proprio" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

-- Tabelas editáveis: leitura, criação e alteração do próprio utilizador
do $$
declare t text;
begin
  foreach t in array array['categorias', 'goals', 'goal_periods', 'accounts'] loop
    execute format('drop policy if exists "%1$s_proprio" on public.%1$I', t);
    execute format(
      'create policy "%1$s_proprio" on public.%1$I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Tabelas só de acrescentar: leitura e inserção (updates/deletes já são bloqueados por trigger)
do $$
declare t text;
begin
  foreach t in array array['goal_entries', 'account_snapshots', 'transactions'] loop
    execute format('drop policy if exists "%1$s_ler" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_inserir" on public.%1$I', t);
    execute format('create policy "%1$s_ler" on public.%1$I for select using (user_id = auth.uid())', t);
    execute format('create policy "%1$s_inserir" on public.%1$I for insert with check (user_id = auth.uid())', t);
  end loop;
end $$;

drop policy if exists "audit_ler" on public.audit_log;
create policy "audit_ler" on public.audit_log for select using (user_id = auth.uid());
-- audit_log não tem políticas de escrita: só o trigger (security definer) escreve.

-- Índices para consultas frequentes
create index if not exists goals_user_idx on public.goals(user_id, modulo);
create index if not exists goal_periods_goal_idx on public.goal_periods(goal_id, inicio);
create index if not exists goal_entries_goal_idx on public.goal_entries(goal_id, data);
create index if not exists account_snapshots_idx on public.account_snapshots(account_id, data_referencia);
create index if not exists transactions_user_idx on public.transactions(user_id, data);
create index if not exists audit_log_entidade_idx on public.audit_log(entidade, entidade_id, alterado_em);
