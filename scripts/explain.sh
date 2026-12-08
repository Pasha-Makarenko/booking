#!/bin/sh
set -eu

: "${COMPOSE:?потрібна змінна COMPOSE (команда docker compose)}"
: "${DB_USER:?потрібна змінна DB_USER}"
: "${DB_NAME:?потрібна змінна DB_NAME}"

$COMPOSE exec -T database psql -U "$DB_USER" -d "$DB_NAME" < scripts/load/explain.sql
