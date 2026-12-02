# Nest + Fastify

## 1. Статус

Прийнято (лаб. 1)

## 2. Контекст

Потрібен каркас HTTP API з шарами presentation / application / domain / infrastructure і модулями identity та booking. Шари нижче presentation не повинні залежати від конкретного фреймворку

## 3. Рішення

Беремо NestJS з `@nestjs/platform-fastify`, збірку через nest-cli + SWC. Nest і Fastify живуть у presentation (контролери, pipes, guards) і в точці входу `main`; application і domain їх не імпортують

## 4. Розглянуті варіанти

1. Чистий Fastify без Nest: швидше за express та менше залежностей відносно Nest. Мінус: самому збирати DI, модулі і middleware
2. Nest + Express: звичний дефолт Nest, багато гайдів. Мінус: Express повільніший за Fastify при подібній моделі адаптера
3. Nest + Fastify: DI/модулі Nest, HTTP на швидшому адаптері. Мінус: більший об'єм пакетів в node_modules порівняно з чистим fastify

## 5. Фактори, які вплинули на прийняття рішення

Nest закриває DI і IoC без самописної збірки модулів. Fastify дає швидший HTTP-шар за Express при тому ж Nest-адаптері. Обмеження фреймворку presentation + `main` тримає domain і application чистими

## 6. Наслідки

Presentation і `main` залежать від Nest/Fastify. Domain і application залишаються без імпортів фреймворку. У теорії адаптер (Express/Fastify) можна змінити пізніше, якщо границі шарів не розмивати
