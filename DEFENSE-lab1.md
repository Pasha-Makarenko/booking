DEFENSE — Завдання 1: Фундамент і структура застосунку

Що я реалізував:
Nest + Fastify, модулі identity і booking по шарах, cookie-сесії, seed ресурсів, бронювання з 409 на перетин, GET /version. Spec, ADR, standards, lefthook, збірка через pnpm

Топ-3, де я «зрізав кути»:
• Дані в Map в оперативній пам'яті замість збереження в файлах (наприклад csv)
• Ресурси тільки seed при старті, API створення ресурсу немає
• Create/cancel booking і register віддають голий id, не повний DTO

Ключове рішення (ADR 0001 Nest + Fastify):
З чистим Fastify менше DI і модулів з коробки, довелося б реалізовувати самому. Nest + Express ок, але HTTP повільніший. Взяв Nest за DI/модулі і Fastify як адаптер. Фреймворк лишив у presentation і main, domain його не бачить

Перевірка:
1. `pnpm build`: збирається
2. `pnpm start` і `curl -s http://localhost:$API_PORT/version`: повертає SHA коміту
