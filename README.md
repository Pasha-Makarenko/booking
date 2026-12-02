# Booking

API для бронювання ресурсу (кімнати) на часовий інтервал. Ідентифікація через cookie-сесії

Стек: Nest + Fastify, Biome, pnpm

## Вимоги

Node.js: v24.x
pnpm: 10.32.1

## Запуск

Встановіть залежності

```
pnpm ci
```

Створіть файл `.env.development` в корені проєкту і заповніть шаблон:

```env
API_PORT=3000
API_HOST=http://localhost
API_COOKIE_SECRET=secret
API_AUTH_SESSION_TTL=86400000
API_AUTH_SESSION_REFRESH_FACTOR=0.7
API_AUTH_TOKEN_TTL=3600000

NODE_ENV=development
```

Запустіть сервер

```
pnpm start:dev
curl -s http://localhost:$API_PORT/version
```
