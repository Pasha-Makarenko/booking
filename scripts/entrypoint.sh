#!/bin/sh
set -eu

if [ -z "${GIT_SHA:-}" ] || [ "$GIT_SHA" = "unknown" ]; then
  GIT_SHA="${RENDER_GIT_COMMIT:-unknown}"
fi
export GIT_SHA

echo "[entrypoint] migrations"
PGOPTIONS="-c lock_timeout=${MIGRATION_LOCK_TIMEOUT:-10s} -c statement_timeout=${MIGRATION_STATEMENT_TIMEOUT:-60s}" \
  node dist/db/migrate.js

if [ "${SEED_ON_START:-false}" = "true" ]; then
  echo "[entrypoint] seed"
  node dist/db/seed.js
fi

(node dist/db/sql-steps.js sql/data && node dist/db/sql-steps.js sql/indexes) &

echo "[entrypoint] start $GIT_SHA"
exec node dist/main.js
