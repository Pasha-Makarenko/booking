# Перевірки

На commit:

1. `biome check`
2. conventional commit у `commit-msg`

На push:

1. збірка
2. smoke-тест
3. unit тести (`pnpm test:unit`)

У CI з четвертої лаби: лінт, збірка, тести, conventional commits. Мердж без зеленого CI не робимо

Перевірка з цього списку має бути в хуку або в CI. Спочатку рядок сюди, потім автоматизація