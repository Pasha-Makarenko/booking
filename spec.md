# Специфікація booking

## 1. Намір

Сервіс дає API для бронювання ресурсу на часовий інтервал; активні бронювання одного ресурсу не перетинаються. Користувач реєструється, логіниться через cookie-сесію і далі працює зі своїми бронюваннями

## 2. Out of scope

Платежі, фронтенд, Redis, черги, підтвердження email, ролі, адмін CRUD ресурсів (ресурси лише seed), список усіх сесій користувача, повторювані бронювання

## 3. Модулі і хто кого викликає

Два доменні модулі: `identity` і `booking`. Усередині кожного є шари presentation, application, domain, infrastructure. Це не окремі HTTP-модулі. Спільні інтерфейси, утліти, котракти лежать у shared

1. `identity`: register, login, logout, get-me; сесія в cookie `sid`; refresh лише внутрішньо в middleware
2. `booking` бере accountId з IdentityProvider (інтерфейс в shared) і працює з ресурсами та бронюваннями. Ресурси підставляються seed-ом у infrastructure при старті

## 4. Доменна модель і бізнес логіка

Сутності: 

1. Account (id, email, hashedPassword)
2. Session (id, account, userAgent, expiredAt)
3. Resource (id, name, description)
4. Booking (id, accountId, resource, timeslot start/end, cancelledAt)

Сценарії: 
* register створює акаунт
* login ставить `sid`
* logout знищує сесію
* get-me повертає поточного користувача
* create booking (потрібна сесія): новий запис, якщо інтервал коректний і ресурс є. Gеретин активних на тому ж ресурсі дає 409 Conflict, end <= start дає 400, невідомий ресурс 404
* cancel лише власником (інакше 403), повторне скасування 409
* get by id/get list броней з фільтрами. 
* get by id/get list ресурсів; опційно startDate/endDate і onlyAvailable для відбору за вільністю у вікні
* `GET /version` повертає GIT_SHA збірки

Критерії приймання (лаб. 1):
1. Застосунок збирається і запускається; хуки commit і push зі стандартів проходять на чистому дереві
2. `GET /version` віддає SHA зібраного коміту
3. Модулі `identity` і `booking` відповідають розділу 3
4. Сценарії з розділу 4 перевіряються через API (auth, ресурси, бронювання, 409 на перетин)
