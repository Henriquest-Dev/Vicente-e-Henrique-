#!/bin/sh
# Cria uma base temporária, corre os testes de acesso e apaga-a. Precisa de um PostgreSQL 15+ local.
# Ex.: PGUSER=postgres PGHOST=/var/run/postgresql sh tests/rls.sh
cd "$(dirname "$0")/.." || exit 1
DB="moz_teste_$$"
createdb "$DB" || exit 1
psql -d "$DB" -qAt -f tests/rls.sql 2>&1 | sed 's/^psql:[^ ]* //; /^$/d; s/^NOTICE:  ok/ok/'  | grep -v 'does not exist, skipping\|already exists, skipping'
psql -d "$DB" -qAtc "select 1" >/dev/null; dropdb "$DB"
