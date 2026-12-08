GIT_SHA ?= $(shell git rev-parse --verify HEAD 2>/dev/null || echo unknown)
export GIT_SHA

-include .env.development
export

BASE_URL ?= http://localhost:$(API_PORT)
COMPOSE = docker compose -f compose.yaml -f compose.dev.yaml --env-file .env.development

.PHONY: up down logs migrate seed version smoke race down-db fail-fast test test-unit coverage mutation ci ci-audit image-smoke load-seed load profile explain

up:
	pnpm up:dev

down:
	pnpm down:dev

logs:
	docker logs -f booking.server.dev

migrate: export DB_HOST=localhost
migrate:
	pnpm migration:up

seed: export DB_HOST=localhost
seed:
	pnpm seed

version:
	@curl -fsS $(BASE_URL)/version; echo

smoke:
	BASE_URL=$(BASE_URL) sh scripts/smoke.sh

race:
	BASE_URL=$(BASE_URL) sh scripts/race.sh

down-db:
	BASE_URL=$(BASE_URL) COMPOSE="$(COMPOSE)" sh scripts/db-down.sh

fail-fast: export DB_HOST=localhost
fail-fast:
	pnpm build
	COMPOSE="$(COMPOSE)" sh scripts/fail-fast.sh

test:
	pnpm test

test-unit:
	pnpm test:unit

coverage:
	pnpm test:coverage

mutation:
	pnpm mutation

ci:
	pnpm format
	pnpm lint
	pnpm typecheck
	pnpm build
	pnpm test

ci-audit:
	sh scripts/ci-audit.sh

image-smoke:
	sh scripts/image-smoke.sh

load-seed:
	COMPOSE="$(COMPOSE)" sh scripts/load-seed.sh

load:
	BASE_URL=$(BASE_URL) node scripts/load.mjs

profile: export DB_HOST=localhost
profile:
	pnpm build
	sh scripts/profile.sh

explain:
	COMPOSE="$(COMPOSE)" sh scripts/explain.sh
