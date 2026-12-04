#!/bin/sh
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

copy_clean() {
  rm -rf "$WORK/repo"
  mkdir "$WORK/repo"
  (cd "$ROOT" && tar --exclude=./node_modules --exclude=./.git --exclude=./dist \
    --exclude=./reports --exclude=./.stryker-tmp -cf - .) | tar -xf - -C "$WORK/repo"
  ln -s "$ROOT/node_modules" "$WORK/repo/node_modules"
}

failed=0

expect_fail() {
  name="$1"; check="$2"; break_it="$3"
  copy_clean
  cd "$WORK/repo"
  if ! sh -c "$check" >/dev/null 2>&1; then
    echo "FAIL $name: перевірка падає вже на чистому коді" >&2
    failed=1; return
  fi
  sh -c "$break_it"
  if sh -c "$check" >"$WORK/out.log" 2>&1; then
    echo "FAIL $name: CI пропустив порушення" >&2
    failed=1
  else
    echo "OK   $name: CI падає ($check)"
  fi
}

expect_fail "формат" "pnpm format" \
  "printf 'export const   broken  =  1;;\n' >> src/main.ts"
expect_fail "лінт" "pnpm lint" \
  "printf 'debugger\n' >> src/main.ts"
expect_fail "типи" "pnpm typecheck" \
  "printf 'export const n: number = \"text\"\n' >> src/main.ts"
expect_fail "збірка" "pnpm build" \
  "printf 'export const = \n' >> src/main.ts"
expect_fail "unit тест" "pnpm test:unit" \
  "sed -i 's/this._startDate < this._endDate/this._startDate <= this._endDate/' src/modules/booking/domain/value-objects/timeslot.value-object.ts"

copy_clean
cd "$WORK/repo"
if echo "fixed stuff" | pnpm exec commitlint >/dev/null 2>&1; then
  echo "FAIL commitlint: пропустив повідомлення без типу" >&2
  failed=1
elif echo "fix(booking): reject bad dates" | pnpm exec commitlint >/dev/null 2>&1; then
  echo "OK   commitlint: падає на 'fixed stuff', проходить на conventional"
else
  echo "FAIL commitlint: відхилив коректне повідомлення" >&2
  failed=1
fi

exit "$failed"
