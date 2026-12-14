#!/usr/bin/env bash
# Testa o esquema num Postgres local (ex.: docker run -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:16-alpine).
# Uso: PGPASSWORD=pw PGPORT=55432 ./scripts/test-db.sh
set -euo pipefail
PSQL="psql -h ${PGHOST:-localhost} -p ${PGPORT:-5432} -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1"
DB=metas_test
$PSQL -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
$PSQL -q -d $DB -f supabase/tests/00_shim_supabase.sql
$PSQL -q -d $DB -f supabase/migrations/0001_init.sql >/dev/null
$PSQL -q -d $DB -f supabase/migrations/0002_operacoes.sql
for t in supabase/tests/01_rls_e_imutabilidade.sql supabase/tests/02_operacoes.sql; do
  $PSQL -d $DB -f "$t" | grep -E "NOTICE: +OK" | sed 's/^.*NOTICE:  //'
done
echo "Testes de base de dados concluídos."
