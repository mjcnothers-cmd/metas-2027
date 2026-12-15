-- 0006: férias (períodos marcados) e direito anual em dias úteis.
create extension if not exists btree_gist;

create table if not exists public.ferias (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  inicio      date not null,
  fim         date not null,
  nota        text not null default '' check (length(nota) <= 200),
  created_at  timestamptz not null default now(),
  check (fim >= inicio),
  -- períodos do mesmo utilizador não se sobrepõem
  exclude using gist (user_id with =, daterange(inicio, fim, '[]') with &&)
);

create table if not exists public.ferias_anos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ano          int not null check (ano between 2000 and 2100),
  direito      numeric(4,1) not null check (direito between 0 and 60),
  transitados  numeric(4,1) not null default 0 check (transitados between 0 and 60),
  created_at   timestamptz not null default now(),
  unique (user_id, ano)
);

drop trigger if exists ferias_auditoria on public.ferias;
create trigger ferias_auditoria after insert or update or delete on public.ferias
  for each row execute function public.registar_auditoria();
drop trigger if exists ferias_anos_auditoria on public.ferias_anos;
create trigger ferias_anos_auditoria after insert or update on public.ferias_anos
  for each row execute function public.registar_auditoria();

alter table public.ferias      enable row level security;
alter table public.ferias_anos enable row level security;

drop policy if exists "ferias_proprio" on public.ferias;
create policy "ferias_proprio" on public.ferias for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "ferias_anos_proprio" on public.ferias_anos;
create policy "ferias_anos_proprio" on public.ferias_anos for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.ferias, public.ferias_anos to authenticated;
revoke all on public.ferias, public.ferias_anos from anon;
