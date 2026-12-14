\set ON_ERROR_STOP on
create or replace function pg_temp.esperar_erro(sql_txt text, padrao text, descricao text)
returns void language plpgsql as $$
begin
  begin execute sql_txt;
  exception when others then
    if sqlerrm ilike '%' || padrao || '%' then raise notice 'OK  - %', descricao; return; end if;
    raise exception 'FALHOU (erro inesperado) - %: %', descricao, sqlerrm;
  end;
  raise exception 'FALHOU (deveria ter falhado) - %', descricao;
end $$;

insert into auth.users(id) values ('00000000-0000-0000-0000-00000000000c') on conflict do nothing;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
set role authenticated;

-- Criar objetivo com primeiro período (3 treinos por semana)
select public.criar_objetivo('saude', 'Musculação', 'numerico', 'treinos', '2027-01-01', null, 'semanal', 3) as gid \gset
select set_config('test.gid', :'gid', false);
do $$ begin
  if (select count(*) from public.goal_periods where goal_id = current_setting('test.gid')::uuid) <> 1 then raise exception 'FALHOU - período inicial'; end if;
  raise notice 'OK  - criar objetivo cria também o primeiro período';
end $$;

-- Mudar para 4 treinos a partir de 1 de abril: o período anterior fecha em 31 de março
select public.novo_periodo(current_setting('test.gid')::uuid, '2027-04-01', 'semanal', 4);
do $$ declare antigo date; novo int; begin
  select fim into antigo from public.goal_periods where goal_id = current_setting('test.gid')::uuid and alvo = 3;
  if antigo <> '2027-03-31' then raise exception 'FALHOU - fim do período anterior (%)', antigo; end if;
  select alvo into novo from public.goal_periods where goal_id = current_setting('test.gid')::uuid and inicio = '2027-04-01';
  if novo <> 4 then raise exception 'FALHOU - novo alvo'; end if;
  raise notice 'OK  - novo período fecha o anterior no dia anterior';
end $$;

select pg_temp.esperar_erro(format('select public.novo_periodo(%L, %L, %L, 5)', :'gid', '2026-12-01', 'semanal'), 'antes do objetivo', 'período não pode começar antes do objetivo');
select pg_temp.esperar_erro(format('select public.novo_periodo(%L, %L, %L, 5)', :'gid', '2027-04-01', 'semanal'), 'Já existe', 'não duplica período na mesma data');
select pg_temp.esperar_erro(format('select public.criar_objetivo(%L, %L, %L, %L, %L, null, %L, -1)', 'saude', 'Errado', 'numerico', 'x', '2027-01-01', 'diaria'), 'negativo', 'alvo negativo é recusado');

-- Histórico: a alteração de período fica na auditoria
do $$ begin
  if not exists (select 1 from public.audit_log where entidade = 'goal_periods' and campo = 'fim' and valor_novo = '2027-03-31') then
    raise exception 'FALHOU - auditoria do fecho do período';
  end if;
  raise notice 'OK  - fecho de período fica auditado';
end $$;
reset role;
