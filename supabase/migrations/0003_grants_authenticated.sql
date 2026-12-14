-- Permissões para o role authenticated (o RLS continua a filtrar linhas por utilizador).
-- Tabelas editáveis: leitura, inserção, alteração e eliminação (o trigger bloqueia eliminações com registos).
grant select, insert, update, delete on public.profiles, public.categorias, public.goals, public.goal_periods, public.accounts to authenticated;
-- Tabelas de histórico (append-only): leitura e inserção. Alterações e eliminações são bloqueadas pelos triggers.
grant select, insert on public.goal_entries, public.account_snapshots, public.transactions to authenticated;
-- Registo de auditoria: só leitura (escrito pelo trigger com security definer).
grant select on public.audit_log to authenticated;
-- anon não recebe qualquer permissão sobre estas tabelas.
revoke all on public.profiles, public.categorias, public.goals, public.goal_periods, public.accounts, public.goal_entries, public.account_snapshots, public.transactions, public.audit_log from anon;
