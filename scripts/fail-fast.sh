#!/bin/sh
set -eu

: "${COMPOSE:?потрібна змінна COMPOSE (команда docker compose)}"
MAX_SECONDS="${FAIL_FAST_SECONDS:-10}"
LOG="$(mktemp)"

restore() { $COMPOSE start database >/dev/null; rm -f "$LOG"; }
trap restore EXIT

$COMPOSE stop database >/dev/null
echo "БД зупинена, стартуємо застосунок"

START="$(date +%s)"
set +e
timeout 60 node dist/main >"$LOG" 2>&1
CODE=$?
set -e
ELAPSED=$(($(date +%s) - START))

if [ "$CODE" -eq 0 ] || [ "$CODE" -eq 124 ]; then
  echo "FAIL: процес не впав на старті (код $CODE)" >&2
  exit 1
fi
if grep -q "successfully started" "$LOG"; then
  echo "FAIL: застосунок дійшов до listen при недоступній БД" >&2
  exit 1
fi
if [ "$ELAPSED" -gt "$MAX_SECONDS" ]; then
  echo "FAIL: впав надто повільно: ${ELAPSED} с (ліміт ${MAX_SECONDS} с)" >&2
  exit 1
fi
echo "fail-fast: ok, код виходу $CODE за ${ELAPSED} с, listen не досягнуто"
