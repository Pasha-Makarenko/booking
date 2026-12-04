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
- `pnpm up:prod` / `pnpm down:prod`: prod оточення
