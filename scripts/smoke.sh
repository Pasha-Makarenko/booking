#!/bin/sh
set -eu

BASE_URL="${BASE_URL:-http://localhost:3000}"
API="$BASE_URL/api/v1"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

EMAIL="smoke-$(date +%s%N)@example.com"
PASSWORD='Passw0rd!x'
START="2030-01-01T10:00:00.000Z"
END="2030-01-01T11:00:00.000Z"

call() {
  expected="$1"; method="$2"; path="$3"; data="${4:-}"
  if [ -n "$data" ]; then
    BODY="$(curl -s -o /dev/stdout -w '\n%{http_code}' -X "$method" -b "$JAR" -c "$JAR" \
      -H 'content-type: application/json' -d "$data" "$API$path")"
  else
    BODY="$(curl -s -o /dev/stdout -w '\n%{http_code}' -X "$method" -b "$JAR" -c "$JAR" "$API$path")"
  fi
  status="$(printf '%s' "$BODY" | tail -n1)"
  BODY="$(printf '%s' "$BODY" | sed '$d')"
  if [ "$status" != "$expected" ]; then
    echo "FAIL $method $path: очікував $expected, отримав $status: $BODY" >&2
    exit 1
  fi
  echo "ok   $method $path -> $status"
}

echo "version: $(curl -fsS "$BASE_URL/version")"

call 401 GET /bookings
call 401 POST /auth/login "{\"email\":\"nobody-$(date +%s%N)@example.com\",\"password\":\"$PASSWORD\"}"
call 201 POST /auth/register "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
call 200 POST /auth/login "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
call 200 GET /auth/me

call 200 GET /resources
RESOURCE_ID="$(printf '%s' "$BODY" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).resources[0].resourceId))')"

call 400 POST /bookings "{\"resourceId\":\"$RESOURCE_ID\",\"startDate\":\"$END\",\"endDate\":\"$START\"}"
call 404 POST /bookings "{\"resourceId\":\"00000000-0000-7000-8000-000000000000\",\"startDate\":\"$START\",\"endDate\":\"$END\"}"
call 201 POST /bookings "{\"resourceId\":\"$RESOURCE_ID\",\"startDate\":\"$START\",\"endDate\":\"$END\"}"
BOOKING_ID="$(printf '%s' "$BODY" | tr -d '"')"
call 409 POST /bookings "{\"resourceId\":\"$RESOURCE_ID\",\"startDate\":\"$START\",\"endDate\":\"$END\"}"
call 200 GET "/bookings/$BOOKING_ID"
call 200 GET /bookings
call 400 GET "/resources?onlyAvailable=true"
call 200 GET "/resources?search=%25%25%25"
call 200 GET "/resources?startDate=$START&endDate=$END&onlyAvailable=true"
call 200 DELETE "/bookings/$BOOKING_ID"
call 409 DELETE "/bookings/$BOOKING_ID"
call 200 POST /auth/logout
call 401 GET /bookings

echo "smoke: all scenarios passed"
