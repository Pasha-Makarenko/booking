#!/bin/sh
set -eu

OUT_DIR="${PROFILE_DIR:-reports/profile}"
PORT="${PROFILE_PORT:-3100}"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

API_PORT="$PORT" NODE_ENV=production GIT_SHA="${GIT_SHA:-profile}" \
  node --cpu-prof --cpu-prof-dir="$OUT_DIR" dist/main >"$OUT_DIR/server.log" 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT

BASE_URL="http://localhost:$PORT"
i=0
until curl -fs "$BASE_URL/version" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 60 ]; then
    echo "сервер не стартував, лог: $OUT_DIR/server.log" >&2
    exit 1
  fi
  sleep 0.5
done

PID="$SERVER" BASE_URL="$BASE_URL" OUT="$OUT_DIR/load.json" \
  RUNS="${RUNS:-1}" DURATION="${DURATION:-20}" node scripts/load.mjs

kill -INT "$SERVER"
wait "$SERVER" 2>/dev/null || true
trap - EXIT

FILE="$(ls "$OUT_DIR"/*.cpuprofile | head -n 1)"
echo
node scripts/profile-report.mjs "$FILE" 12
