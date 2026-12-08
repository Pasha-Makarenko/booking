#!/bin/sh
set -eu

SHA="${GIT_SHA:-$(git rev-parse --verify HEAD 2>/dev/null || echo unknown)}"
SUFFIX="$$"
NET="booking-smoke-$SUFFIX"
DB="booking-smoke-db-$SUFFIX"
APP="booking-smoke-app-$SUFFIX"
IMAGE="booking:smoke-$SUFFIX"
PORT="${SMOKE_PORT:-3999}"

cleanup() {
  docker rm -f "$APP" "$DB" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
  docker rmi "$IMAGE" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker build -q --target production --build-arg "GIT_SHA=$SHA" -t "$IMAGE" . >/dev/null
docker network create "$NET" >/dev/null
docker run -d --name "$DB" --network "$NET" \
  -e POSTGRES_USER=booking -e POSTGRES_PASSWORD=booking -e POSTGRES_DB=booking \
  postgres:18-alpine >/dev/null

i=0
until docker exec "$DB" pg_isready -h 127.0.0.1 -U booking -d booking >/dev/null 2>&1; do
  i=$((i + 1)); [ "$i" -gt 30 ] && { echo "FAIL: БД не стартувала" >&2; exit 1; }
  sleep 1
done

docker exec "$DB" psql -U booking -d booking -c "create role app login password 'app'" \
  -c "alter database booking owner to app" >/dev/null

start_app() {
  docker run -d --name "$APP" --network "$NET" -p "$PORT:3000" \
    -e DB_HOST="$DB" -e DB_PORT=5432 -e DB_USER=app -e DB_PASSWORD=app -e DB_NAME=booking \
    -e API_PORT=3000 -e API_COOKIE_SECRET=smoke -e API_AUTH_SESSION_TTL=86400000 \
    -e API_AUTH_SESSION_REFRESH_FACTOR=0.7 -e API_AUTH_TOKEN_TTL=3600000 \
    -e SEED_ON_START=true "$IMAGE" >/dev/null
  i=0
  until curl -fsS "http://localhost:$PORT/version" >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -gt 90 ] || [ "$(docker inspect -f '{{.State.Running}}' "$APP")" != "true" ]; then
      echo "FAIL: контейнер не став готовим" >&2
      docker logs "$APP" 2>&1 | tail -n 40 >&2
      exit 1
    fi
    sleep 1
  done
}

check_version() {
  got="$(curl -fsS "http://localhost:$PORT/version")"
  if [ "$got" != "$SHA" ]; then
    echo "FAIL: /version віддав $got, очікувався $SHA" >&2
    exit 1
  fi
  echo "/version: $got"
}

check_auth() {
  api="http://localhost:$PORT/api/v1/auth"
  mail="smoke-$$-$(date +%s)@example.com"
  body="{\"email\":\"$mail\",\"password\":\"Passw0rd!x\"}"
  reg="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d "$body" "$api/register")"
  log="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d "$body" "$api/login")"
  bad="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' \
    -d "{\"email\":\"$mail\",\"password\":\"Wrong0pass!x\"}" "$api/login")"
  if [ "$reg" != "201" ] || [ "$log" != "200" ] || [ "$bad" != "401" ]; then
    echo "FAIL: хешування в образі: register $reg, login $log, хибний пароль $bad" >&2
    exit 1
  fi
  echo "register 201, login 200, хибний пароль 401"
}

start_app
check_version
check_auth

resources="$(docker exec "$DB" psql -U booking -d booking -tAc 'select count(*) from resources')"
[ "$resources" = "3" ] || { echo "FAIL: у resources $resources рядків замість 3" >&2; exit 1; }

i=0
until docker exec "$DB" psql -U booking -d booking -tAc \
  "select 1 from pg_indexes where indexname = 'bookings_account_start_index'" | grep -q 1; do
  i=$((i + 1)); [ "$i" -gt 30 ] && { echo "FAIL: індекс не створено" >&2; exit 1; }
  sleep 1
done
echo "індекс створено окремим кроком"

docker rm -f "$APP" >/dev/null
start_app
check_version
resources="$(docker exec "$DB" psql -U booking -d booking -tAc 'select count(*) from resources')"
[ "$resources" = "3" ] || { echo "FAIL: після рестарту у resources $resources рядків" >&2; exit 1; }
echo "OK: image-smoke пройдено"
