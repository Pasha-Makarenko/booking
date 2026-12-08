#!/bin/sh
set -eu

: "${COMPOSE:?потрібна змінна COMPOSE (команда docker compose)}"
: "${DB_USER:?потрібна змінна DB_USER}"
: "${DB_NAME:?потрібна змінна DB_NAME}"
export LOAD_PASSWORD="${LOAD_PASSWORD:-Passw0rd!x}"

HASH="$(node -e '
const c = require("node:crypto")
const salt = c.randomBytes(16).toString("hex")
process.stdout.write(salt + ":" + c.scryptSync(process.env.LOAD_PASSWORD, salt, 64).toString("hex"))
')"

$COMPOSE exec -T database psql -U "$DB_USER" -d "$DB_NAME" -v pwd_hash="$HASH" -q -t -A -F ' ' < scripts/load/seed.sql
echo "load seed ready, password for load-N@example.com: $LOAD_PASSWORD"
