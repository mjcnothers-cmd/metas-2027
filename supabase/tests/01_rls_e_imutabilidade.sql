\set ON_ERROR_STOP on
-- Testes de segurança e integridade. Cada passo falha o script se o resultado não for o esperado.
create or replace function pg_temp.esperar_erro(sql_txt text, padrao text, descricao text)
returns void language plpgsql as $$
begin
  begin
    execute sql_txt;
  exception when others then
    if sqlerrm ilike '%' || padrao || '%' then
      raise notice 'OK  - %', descricao; return;
    end if;
    raise exception 'FALHOU (erro inesperado) - %: %', descricao, sqlerrm;
  end;
  raise exception 'FALHOU (deveria ter falhado) - %', descricao;
end $$;

insert into auth.users(id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

-- Utilizador A cria dados (como A)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
insert into public.goals(modulo, titulo, tipo, unidade, data_inicio)
  values ('saude', 'Musculação', 'numerico', 'treinos', '2027-01-01');
insert into public.goal_periods(goal_id, inicio, frequencia, alvo)
  select id, '2027-01-01', 'semanal', 3 from public.goals where titulo = 'Musculação';
insert into public.accounts(nome, tipo) values ('Conta à ordem', 'conta');
insert into public.goal_entries(goal_id, data, valor)
  select id, '2027-01-05', 2 from public.goals where titulo = 'Musculação';
reset role;

-- 1. Utilizador B não vê os dados de A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
do $$ begin
  if (select count(*) from public.goals) <> 0 then raise exception 'FALHOU - B vê objetivos de A'; end if;
  if (select count(*) from public.goal_entries) <> 0 then raise exception 'FALHOU - B vê registos de A'; end if;
  if (select count(*) from public.audit_log) <> 0 then raise exception 'FALHOU - B vê auditoria de A'; end if;
  raise notice 'OK  - isolamento de leitura entre utilizadores';
end $$;

-- 2. B não consegue inserir em nome de A
select pg_temp.esperar_erro(
  $q$insert into public.goals(user_id, modulo, titulo, data_inicio)
     values ('00000000-0000-0000-0000-00000000000a', 'saude', 'Intruso', '2027-01-01')$q$,
  'row-level security', 'B não consegue inserir objetivos com user_id de A');

-- 3. B não consegue alterar ou apagar objetos de A (não os vê, por isso não é afetado)
do $$ begin
  update public.goals set titulo = 'Alterado por B';
  if found then raise exception 'FALHOU - B alterou dados de A'; end if;
  raise notice 'OK  - B não consegue alterar objetivos de A';
end $$;
reset role;

-- 4. Registos históricos são imutáveis (também para o próprio dono)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select pg_temp.esperar_erro(
  $q$update public.goal_entries set valor = 99$q$,
  'não pode ser alterado', 'registo de objetivo não pode ser alterado');
select pg_temp.esperar_erro(
  $q$delete from public.goal_entries$q$,
  'não pode ser alterado', 'registo de objetivo não pode ser apagado');

-- 5. Correção por substitui_id: cria novo registo e mantém o original
insert into public.goal_entries(goal_id, data, valor, nota, substitui_id)
  select goal_id, data, 3, 'Correção: afinal foram 3', id from public.goal_entries;
do $$ begin
  if (select count(*) from public.goal_entries) <> 2 then raise exception 'FALHOU - correção não preservou o original'; end if;
  raise notice 'OK  - correção acrescenta registo sem apagar o original';
end $$;

-- 6. Objetivo com registos não pode ser eliminado; arquivar é o caminho
select pg_temp.esperar_erro(
  $q$delete from public.goals where titulo = 'Musculação'$q$,
  'Arquive-o', 'objetivo com histórico não pode ser eliminado');

-- 7. Alteração de meta (período) e de título ficam auditadas com valor anterior e novo
update public.goals set titulo = 'Musculação (2 a 3 por semana)' where titulo = 'Musculação';
update public.goal_periods set fim = '2027-06-30' where alvo = 3;
do $$ declare n int; begin
  select count(*) into n from public.audit_log where campo = 'titulo' and valor_anterior = 'Musculação' and valor_novo like 'Musculação (2%';
  if n <> 1 then raise exception 'FALHOU - auditoria do título (%)', n; end if;
  select count(*) into n from public.audit_log where campo = 'fim' and valor_novo = '2027-06-30';
  if n <> 1 then raise exception 'FALHOU - auditoria do período (%)', n; end if;
  raise notice 'OK  - alterações a objetivos e períodos ficam auditadas';
end $$;

-- 8. Transferências: origem e destino obrigatórios e diferentes; receitas/despesas não aceitam destino
insert into public.accounts(nome, tipo) values ('Depósito', 'deposito_prazo');
select pg_temp.esperar_erro(
  $q$insert into public.transactions(data, tipo, valor, conta_id)
     values ('2027-02-01', 'transferencia', 50, (select id from public.accounts where nome = 'Depósito'))$q$,
  'transactions_check', 'transferência sem conta de destino é recusada');
insert into public.transactions(data, tipo, valor, conta_id, conta_destino_id, descricao)
  select '2027-02-01', 'transferencia', 50, a.id, b.id, 'Poupança mensal'
  from public.accounts a, public.accounts b where a.nome = 'Conta à ordem' and b.nome = 'Depósito';
do $$ begin raise notice 'OK  - transferência entre contas próprias aceite'; end $$;

-- 9. Passivos: dívida é natureza passivo, o resto é ativo
insert into public.accounts(nome, tipo) values ('Crédito automóvel', 'divida');
do $$ begin
  if (select natureza from public.accounts where nome = 'Crédito automóvel') <> 'passivo' then raise exception 'FALHOU - dívida não é passivo'; end if;
  if (select natureza from public.accounts where nome = 'Depósito') <> 'ativo' then raise exception 'FALHOU - depósito não é ativo'; end if;
  raise notice 'OK  - natureza ativo/passivo calculada';
end $$;
reset role;

-- 10. B não consegue ler a auditoria de A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
do $$ begin
  if (select count(*) from public.audit_log) <> 0 then raise exception 'FALHOU - B lê auditoria de A'; end if;
  raise notice 'OK  - auditoria isolada por utilizador';
end $$;
reset role;

-- 11. Objeto sem registos pode ser eliminado, e a eliminação fica auditada
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
insert into public.goals(modulo, titulo, data_inicio) values ('viagens', 'Temporário', '2027-01-01');
delete from public.goals where titulo = 'Temporário';
do $$ begin
  if not exists (select 1 from public.audit_log where entidade = 'goals' and campo = '_eliminado') then
    raise exception 'FALHOU - eliminação não auditada';
  end if;
  raise notice 'OK  - objeto sem registos eliminado e auditado';
end $$;
reset role;
