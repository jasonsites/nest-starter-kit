#!/bin/bash

set -euo pipefail

PGUSER="${POSTGRES_USER:?POSTGRES_USER is required}" \
PGPASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}" \
PGHOST="${POSTGRES_HOST:?POSTGRES_HOST is required}" \
PGPORT="${POSTGRES_PORT:-5432}" \
PGDATABASE="${POSTGRES_DB:?POSTGRES_DB is required}" \
kysely-codegen \
  --dialect=postgres \
  --out-file=src/database/database.ts \
  --url=postgres:// \
  --exclude-pattern="+(schema_migrations|kysely_migration|kysely_migration_lock)"
