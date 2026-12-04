#!/bin/sh
set -eu

URL="${1:?потрібен URL сервісу}"
SHA="${2:-$(git rev-parse --verify HEAD)}"
MAX_SECONDS="${WAIT_SECONDS:-1500}"

START="$(date +%s)"
while :; do
  got="$(curl -fsS --max-time 10 "$URL/version" 2>/dev/null || true)"
  if [ "$got" = "$SHA" ]; then
    echo "OK: $URL віддає $SHA"
    exit 0
  fi
  if [ $(($(date +%s) - START)) -gt "$MAX_SECONDS" ]; then
    echo "FAIL: за $MAX_SECONDS с /version віддав '$got', очікувався $SHA" >&2
    exit 1
  fi
  echo "зараз '$got', чекаємо $SHA"
  sleep 15
done
