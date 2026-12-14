-- 0004: ETF (carteira), planos de poupança, planeador (tarefas) e itens dos módulos.
-- Mesmas regras da 0001: RLS por utilizador, históricos só de acrescentar (correções por substitui_id),
-- auditoria nas tabelas editáveis.

create table if not exists public.etfs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 120),
  ticker        text not null default '' check (length(ticker) <= 20),
  isin          text not null default '' check (isin = '' or isin ~ '^[A-Z]{2}[A-Z0-9]{9}[0-9]$'),
  arquivado_em  timestamptz,
  created_at    timestamptz not null default now()
);

-- Operações: compra/venda. Uma correção (substitui_id) pode ter unidades 0 para anular a original.
create table if not exists public.etf_operacoes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  etf_id        uuid not null references public.etfs(id) on delete restrict,
  data          date not null,
  tipo          text not null check (tipo in ('compra', 'venda')),
  unidades      numeric(18,6) not null check (unidades >= 0),
  preco         numeric(14,4) not null check (preco >= 0),
  comissao      numeric(14,2) not null default 0 check (comissao >= 0),
  substitui_id  uuid references public.etf_operacoes(id) on delete restrict,
  created_at    timestamptz not null default now(),
  check (substitui_id is not null or (unidades > 0 and preco > 0))
);

create table if not exists public.etf_cotacoes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  etf_id        uuid not null references public.etfs(id) on delete restrict,
  data          date not null,
  preco         numeric(14,4) not null check (preco > 0),
  substitui_id  uuid references public.etf_cotacoes(id) on delete restrict,
  created_at    timestamptz not null default now()
);

create table if not exists public.planos_poupanca (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 120),
  origem        text not null check (origem in ('conta', 'etf')),
  conta_id      uuid references public.accounts(id) on delete restrict,
  mensal        numeric(14,2) not null check (mensal >= 0),
  alvo_anual    numeric(14,2) check (alvo_anual is null or alvo_anual >= 0),
  ano           int not null check (ano between 2000 and 2100),
  arquivado_em  timestamptz,
  created_at    timestamptz not null default now(),
  check ((origem = 'conta' and conta_id is not null) or (origem = 'etf' and conta_id is null))
);

create table if not exists public.tarefas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo        text not null check (length(trim(titulo)) between 1 and 200),
  data          date not null,
  hora          time,
  prioridade    text not null default 'media' check (prioridade in ('baixa', 'media', 'alta')),
  modulo        text check (modulo is null or length(modulo) between 1 and 40),
  recorrencia   text not null default 'nenhuma' check (recorrencia in ('nenhuma', 'diaria', 'semanal', 'mensal')),
  nota          text not null default '' check (length(nota) <= 500),
  arquivada_em  timestamptz,
  created_at    timestamptz not null default now()
);

-- Conclusões por ocorrência (uma tarefa recorrente conclui-se dia a dia). Desmarcar apaga a linha.
create table if not exists public.tarefas_feitas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tarefa_id   uuid not null references public.tarefas(id) on delete cascade,
  data        date not null,
  created_at  timestamptz not null default now(),
  unique (tarefa_id, data)
);

create table if not exists public.itens (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  modulo        text not null check (length(modulo) between 1 and 40),
  titulo        text not null check (length(trim(titulo)) between 1 and 200),
  estado        text not null default 'por_iniciar' check (estado in ('por_iniciar', 'em_curso', 'concluido')),
  data_inicio   date,
  data_fim      date,
  valor         numeric(14,2) check (valor is null or valor >= 0),
  progresso     int not null default 0 check (progresso between 0 and 100),
  nota          text not null default '' check (length(nota) <= 1000),
  arquivado_em  timestamptz,
  created_at    timestamptz not null default now(),
  check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

create index if not exists etf_operacoes_etf on public.etf_operacoes(etf_id, data);
create index if not exists etf_cotacoes_etf on public.etf_cotacoes(etf_id, data);
create index if not exists tarefas_data on public.tarefas(user_id, data);
create index if not exists itens_modulo on public.itens(user_id, modulo);

-- ---------- Triggers ----------
drop trigger if exists etf_operacoes_imutaveis on public.etf_operacoes;
create trigger etf_operacoes_imutaveis before update or delete on public.etf_operacoes
  for each statement execute function public.bloquear_alteracoes();

drop trigger if exists etf_cotacoes_imutaveis on public.etf_cotacoes;
create trigger etf_cotacoes_imutaveis before update or delete on public.etf_cotacoes
  for each statement execute function public.bloquear_alteracoes();

do $$
declare t text;
begin
  foreach t in array array['etfs', 'planos_poupanca', 'itens'] loop
    execute format('drop trigger if exists %1$s_auditoria on public.%1$I', t);
    execute format(
      'create trigger %1$s_auditoria after insert or update on public.%1$I for each row execute function public.registar_auditoria()', t);
  end loop;
end $$;

-- ---------- RLS ----------
alter table public.etfs            enable row level security;
alter table public.etf_operacoes   enable row level security;
alter table public.etf_cotacoes    enable row level security;
alter table public.planos_poupanca enable row level security;
alter table public.tarefas         enable row level security;
alter table public.tarefas_feitas  enable row level security;
alter table public.itens           enable row level security;

do $$
declare t text;
begin
  foreach t in array array['etfs', 'planos_poupanca', 'tarefas', 'tarefas_feitas', 'itens'] loop
    execute format('drop policy if exists "%1$s_proprio" on public.%1$I', t);
    execute format(
      'create policy "%1$s_proprio" on public.%1$I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
  foreach t in array array['etf_operacoes', 'etf_cotacoes'] loop
    execute format('drop policy if exists "%1$s_ler" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_inserir" on public.%1$I', t);
    execute format('create policy "%1$s_ler" on public.%1$I for select using (user_id = auth.uid())', t);
    execute format('create policy "%1$s_inserir" on public.%1$I for insert with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------- Permissões (como a 0003) ----------
grant select, insert, update, delete on public.etfs, public.planos_poupanca, public.tarefas, public.tarefas_feitas, public.itens to authenticated;
grant select, insert on public.etf_operacoes, public.etf_cotacoes to authenticated;
revoke all on public.etfs, public.etf_operacoes, public.etf_cotacoes, public.planos_poupanca,
  public.tarefas, public.tarefas_feitas, public.itens from anon;
