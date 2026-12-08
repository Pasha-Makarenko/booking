# Booking

API для бронювання ресурсу (кімнати) на часовий інтервал. Ідентифікація через cookie-сесії

Стек: Nest + Fastify, PostgreSQL + MikroORM, Biome, pnpm, Docker Compose

## Вимоги

Node.js: v24.x
pnpm: 10.32.1
Docker з compose

## Запуск

Встановіть залежності

```
pnpm install --frozen-lockfile
```

Створіть `.env.development` з шаблону `.env.example` (для prod аналогічно `.env.production`). `DB_PORT` це порт БД на хості, обирайте вільний і не 5432-5434. Всередині compose-мережі сервер сам ходить на `database:5432`

```
cp .env.example .env.development
```

Підняти БД і сервер в docker

```
make up
make version
make smoke
make down
```

Або сервер на хості (БД все одно в docker: `docker compose -f compose.yaml --env-file .env.development up -d database`)

```
pnpm migration:up
pnpm seed
pnpm dev
```

## Команди

- `make up` / `make down`: dev-оточення в docker (міграції і сід накочує одноразовий сервіс migrate)
- `make migrate`, `make seed`: міграції і початкові ресурси з хоста
- `make version`: SHA збірки з `GET /version`
- `make smoke`: наскрізний сценарій через API на запущеній системі
- `make test`: сам піднімає Postgres у Testcontainers, накочує міграції, збирає застосунок і проганяє unit, інтеграційні та e2e тести. Потрібен Docker і Node 24
- `make test-unit`: тільки unit тести, без Docker
- `make coverage`: те саме що `make test`, але зі звітом покриття по рядках, гілках і функціях в консолі
- `make mutation`: Stryker на `Timeslot`, `validators.ts` і `CancelBooking`, звіт у `reports/mutation/index.html`
- `make race`: 10 паралельних бронювань одного слоту, очікується 1x201 і 9x409
- `make down-db`: зупиняє БД, очікує 503, повертає БД і перевіряє відновлення
- `make fail-fast`: зупиняє БД і перевіряє, що застосунок падає на старті
- `make ci`: те саме, що робить CI: формат, лінт, типи, збірка, тести
- `make ci-audit`: у тимчасовій копії ламає код і перевіряє, що кожна перевірка CI падає
- `make image-smoke`: збирає production образ, запускає його на порожній БД і перевіряє міграції, `/version` і повторний старт
- `make load-seed`: дані для навантаження
- `make load`: навантаження, p50 p95 p99 і rps. З `PID=<pid сервера>` ще CPU і RSS
- `make profile`: CPU профіль під навантаженням
- `make explain`: EXPLAIN ANALYZE ключових запитів
- `pnpm up:prod` / `pnpm down:prod`: prod оточення


## CI/CD

CI лежить у `.github/workflows/ci.yml`, обов'язковий чек для мерджа в main називається `ci`. Захист гілки вмикає `scripts/protect-main.sh`

Деплой на staging робить Render за `render.yaml` після зеленого CI на main. Воркфлоу `cd` чекає, поки staging віддасть SHA коміту, адреса береться зі змінної репозиторію `STAGING_URL`

Контейнер на старті сам накочує міграції структури, сід вмикається `SEED_ON_START=true`. Індекси з `sql/indexes` і оновлення даних з `sql/data` виконуються окремим кроком після старту, команди `pnpm db:indexes` і `pnpm db:data`


## Перформанс

Порядок: `make up`, `make load-seed`, `make profile`, `make explain`. Профіль піднімає свій сервер на порту 3100. Звіти в `reports/`. Цифри в `DEFENSE-lab5.md`

Хешування паролів лежить в окремому пакеті `packages/password-hasher`, тому build, typecheck і dev спершу запускають `pnpm build:libs`
