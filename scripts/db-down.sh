#!/bin/sh
set -eu

BASE_URL="${BASE_URL:-http://localhost:3000}"
API="$BASE_URL/api/v1"
: "${COMPOSE:?потрібна змінна COMPOSE (команда docker compose)}"

restore() { $COMPOSE start database >/dev/null; }
trap restore EXIT

status() { curl -s -m 20 -o /dev/null -w '%{http_code}' "$@"; }
expect() {
  if [ "$1" != "$2" ]; then
    echo "FAIL $3: очікував $1, отримав $2" >&2
    exit 1
  fi
  echo "ok   $3 -> $2"
}

expect 200 "$(status "$API/resources")" "GET /resources, БД працює"

$COMPOSE stop database >/dev/null
echo "БД зупинена"
expect 503 "$(status "$API/resources")" "GET /resources, БД зупинена"
expect 503 "$(status -X POST -H 'content-type: application/json' \
  -d "{\"email\":\"down-$(date +%s)@example.com\",\"password\":\"Passw0rd!x\"}" "$API/auth/register")" \
  "POST /auth/register, БД зупинена"

restore
trap - EXIT
echo "БД запущена, чекаємо відновлення"
i=0
until [ "$(status "$API/resources")" = "200" ]; do
  i=$((i + 1))
  if [ "$i" -gt 30 ]; then
    echo "FAIL: застосунок не відновився за 30 с" >&2
    exit 1
  fi
  sleep 1
done
echo "ok   GET /resources після відновлення -> 200 (за ~${i} с)"
echo "db-down: ok"
