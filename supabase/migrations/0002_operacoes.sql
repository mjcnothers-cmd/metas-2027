-- Operações atómicas usadas pela aplicação. Executam com as permissões do utilizador (RLS aplica-se).

-- Cria o objetivo e o primeiro período numa única transação.
create or replace function public.criar_objetivo(
  p_modulo text, p_titulo text, p_tipo goal_tipo, p_unidade text,
  p_inicio date, p_fim date, p_freq frequencia, p_alvo numeric
) returns uuid language plpgsql security invoker set search_path = public as $$
declare gid uuid;
begin
  if p_alvo < 0 then raise exception 'O alvo não pode ser negativo'; end if;
  insert into public.goals(modulo, titulo, tipo, unidade, data_inicio, data_fim)
  values (p_modulo, p_titulo, p_tipo, p_unidade, p_inicio, p_fim)
  returning id into gid;
  insert into public.goal_periods(goal_id, inicio, fim, frequencia, alvo)
  values (gid, p_inicio, p_fim, p_freq, p_alvo);
  return gid;
end $$;

-- Muda a meta a partir de uma data: fecha o período anterior no dia anterior e abre o novo.
-- Ex.: 3 treinos/semana até 31/03 e 4 treinos/semana a partir de 01/04.
create or replace function public.novo_periodo(
  p_goal uuid, p_inicio date, p_freq frequencia, p_alvo numeric
) returns uuid language plpgsql security invoker set search_path = public as $$
declare
  g record;
  pid uuid;
begin
  if p_alvo < 0 then raise exception 'O alvo não pode ser negativo'; end if;
  select * into g from public.goals where id = p_goal;
  if not found then raise exception 'Objetivo não encontrado'; end if;
  if p_inicio < g.data_inicio then raise exception 'O novo período não pode começar antes do objetivo'; end if;
  if g.data_fim is not null and p_inicio > g.data_fim then raise exception 'O novo período começa depois do fim do objetivo'; end if;
  if exists (select 1 from public.goal_periods where goal_id = p_goal and inicio = p_inicio) then
    raise exception 'Já existe um período a começar nesta data';
  end if;
  -- fecha o período que estava aberto antes desta data
  update public.goal_periods
     set fim = p_inicio - 1
   where goal_id = p_goal and inicio < p_inicio and (fim is null or fim >= p_inicio);
  insert into public.goal_periods(goal_id, inicio, fim, frequencia, alvo)
  values (p_goal, p_inicio, g.data_fim, p_freq, p_alvo)
  returning id into pid;
  return pid;
end $$;
