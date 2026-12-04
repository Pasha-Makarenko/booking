#!/bin/sh
set -eu

BASE_URL="${BASE_URL:-http://localhost:3000}"
API="$BASE_URL/api/v1"
N="${RACE_REQUESTS:-10}"
DIR="$(mktemp -d)"
trap 'rm -rf "$DIR"' EXIT

EMAIL="race-$(date +%s%N)@example.com"
PASSWORD='Passw0rd!x'
H='content-type: application/json'
YEAR=$((2100 + $(date +%s%N) % 800))

curl -fs -o /dev/null -X POST -H "$H" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$API/auth/register"
curl -fs -o /dev/null -c "$DIR/jar" -X POST -H "$H" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$API/auth/login"
RESOURCE_ID="$(curl -fs "$API/resources" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).resources[0].resourceId))')"
BODY="{\"resourceId\":\"$RESOURCE_ID\",\"startDate\":\"$YEAR-01-01T10:00:00Z\",\"endDate\":\"$YEAR-01-01T11:00:00Z\"}"

i=1
while [ "$i" -le "$N" ]; do
  curl -s -o "$DIR/body-$i" -w '%{http_code}\n' -b "$DIR/jar" -X POST -H "$H" -d "$BODY" "$API/bookings" >"$DIR/$i" &
  i=$((i + 1))
done
wait

RESULT="$(cat "$DIR"/[0-9]* | sort | uniq -c)"
echo "$N паралельних запитів на один слот:"
echo "$RESULT"

CREATED="$(cat "$DIR"/[0-9]* | grep -c '^201$' || true)"
CONFLICT="$(cat "$DIR"/[0-9]* | grep -c '^409$' || true)"
for f in "$DIR"/[0-9]*; do
  if [ "$(cat "$f")" = "201" ]; then
    BOOKING_ID="$(tr -d '"' <"$DIR/body-$(basename "$f")")"
    curl -s -o /dev/null -b "$DIR/jar" -X DELETE "$API/bookings/$BOOKING_ID"
  fi
done

if [ "$CREATED" -ne 1 ] || [ "$CONFLICT" -ne $((N - 1)) ]; then
  echo "FAIL: очікував 1x201 і $((N - 1))x409" >&2
  exit 1
fi
echo "race: ok"
