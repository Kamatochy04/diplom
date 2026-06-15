# Sport Tournaments Grodno

Платформа городских спортивных турниров: регистрация команд, расписание матчей, live-результаты и CMS для контента.

## Стек

| Компонент | Технологии | Порт |
|-----------|------------|------|
| **sport-client** | React 19, Vite, Tailwind, Zustand | 5173 |
| **sport-server** | Express 5, MySQL 8, Zod, Pino | 4000 |
| **sport-strapi** | Strapi 5 (статьи, виды спорта, настройки) | 1337 |

## Быстрый старт

### Требования

- Node.js 22 (см. `.nvmrc`)
- Docker Desktop (для MySQL и Strapi)

### Установка

```bash
npm install
cd apps/sport-server && npm install
cd ../sport-client && npm install
cd ../sport-strapi && npm install
```

### Переменные окружения

Скопируйте примеры в каждом приложении:

```bash
cp apps/sport-server/.env.example apps/sport-server/.env
cp apps/sport-client/.env.example apps/sport-client/.env
cp apps/sport-strapi/.env.example apps/sport-strapi/.env
```

### Запуск разработки

```bash
npm run dev
```

Команда поднимает MySQL и Strapi в Docker, запускает API на `:4000` и клиент на `:5173`.

Отдельные команды:

```bash
npm run dev:db          # только Docker (MySQL + Strapi)
npm run dev:db:down     # остановить контейнеры
npm run seed:demo       # демо-данные в MySQL
```

## Сборка и продакшен

```bash
npm run build
npm run start
```

Клиент собирается в `apps/sport-client/dist`. API запускается из `apps/sport-server/dist`.

## Тесты

```bash
npm test
```

Тесты в корне (`tests/`) проверяют структуру проекта, публичные API-эндпоинты и вебхуки. Дополнительные тесты — в `apps/sport-server` и `apps/sport-client`.

## Структура

```
sport/
├── apps/
│   ├── sport-client/    # React SPA
│   ├── sport-server/    # REST API
│   ├── sport-strapi/    # CMS
│   ├── demo-data/       # JSON для сидов
│   └── scripts/         # dev-db.mjs
├── tests/               # корневые тесты
├── docker-compose.yml
└── package.json
```

## Демо-аккаунты

После `npm run seed:demo`:

| Email | Пароль | Роль |
|-------|--------|------|
| admin@sport.local | admin123 | Админ |
| organizer1@sport.local | demo123 | Организатор |
| player1@sport.local | demo123 | Участник |

## Лицензия

MIT — см. [LICENSE](LICENSE).
# diplom
# eeee
# diplom
