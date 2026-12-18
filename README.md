# Supaku

Це браузерна піксельна 2D-гра про подорожі різними локаціями столиці Австрії — Відня. У грі беруть участь персонажі на вибір, а головна суть у тому, що кожне місце — це окрема міні-гра, яка за своєю ідеєю має бути дуже складною для проходження. При проходженні міні-ігор гравець отримує нові предмети до інвентаря, які згодом можна витрачати на бонуси в магазині. Серверна частина проєкту відповідає за збереження ігрового процесу, результатів міні-ігор, стану сесій та профілів гравців у PostgreSQL.

## Члени команди

- **Пращук Данило Павлович** — Full-Stack Developer (ігровий клієнт на Phaser.js, бекенд на Express.js, база даних PostgreSQL з Prisma ORM, тестування)

## Технологічний стек

- **Мова програмування:** TypeScript `^6.0.3`
- **Ігровий рушій та фронтенд:** Phaser `^4.2.1`, Vite `^8.3.5`
- **Веб-фреймворк:** Express `^5.3.0` (`cors` `^2.8.6`, `bcrypt` `^6.0.0`, `dotenv` `^18.0.9`)
- **ORM та база даних:** `@prisma/orm-postgres` `8.0.0-rc.20`, CLI `prisma` `8.0.0-rc.28`, `@prisma/dev` `0.25.2`, `pg` `^8.23.1` (PostgreSQL)
- **Фреймворк тестування:** Vitest (`vitest` / `@effect/vitest` `4.0.3`)
- **Інфраструктура:** Docker Compose

## Інструкції з налаштування

1. Клонуйте репозиторій та перейдіть у директорію проєкту:
   ```bash
   git clone https://github.com/prashchukdanylo-stack/GoodTime.git
   cd GoodTime
   ```
2. Запустіть сервіси:
   ```bash
   docker compose up --build -d
   ```

## Запуск додатку

- Виконайте кроки з розділу **«Інструкції з налаштування»**.
- Запустіть клієнт Vite: `npm run dev`
- Сервер (локальний режим з автоперезапуском): `npm run dev:server`
- Збірка клієнта та сервера: `npm run build` та `npm run build:server`
- Запуск зібраного сервера: `npm start`
- Прямий запуск сервера через `tsx`: `npm run server`

## Запуск тестів

- Для тестів потрібен файл `.env.test` з рядком:
  ```env
  DATABASE_URL="postgresql://postgres:mysecretpassword@localhost:5432/goodtimes_test?schema=public"
  ```
- Переконайтеся, що PostgreSQL запущений.
- Спочатку створіть тестову базу даних: `npm run test:db:create`
- Потім запустіть міграції та наповніть тестову базу даних: `npm run test:db:prepare`
- Запуск усіх тестів: `npm test`
- Запуск інтеграційних тестів: `npm run test:integration`
- Запуск unit-тестів: `npm run test:unit`
- Режим спостереження: `npm run test:watch`

## Структура проєкту

```
├── dist/                 # Зібраний клієнтський бандл (генерується після npm run build)
├── docker-compose.yml    # Оркестрація сервісів (БД та застосунок)
├── Dockerfile            # Збірка контейнера застосунку
├── docs/                 # Додаткова документація проєкту
├── index.html            # Головна HTML-сторінка клієнта
├── migrations/           # Міграції та знімки контракту БД
├── package.json          # Залежності та npm-скрипти
├── prisma.config.ts      # Конфігурація роботи з БД / контрактом
├── README.md             # Опис проєкту та інструкції запуску
├── src/
│   ├── assets/           # Спрайти, фони, іконки та фрагменти пазлів для сцен і міні-ігор
│   ├── controllers/      # Обробники HTTP-запитів (auth, catalog, gameplay, leaderboard, player)
│   ├── game/             # Клієнтська логіка гри на Phaser
│   │   ├── api/          # Клієнтські запити до бекенду
│   │   ├── scenes/       # Сцени гри, меню, магазин та міні-ігри (Albertina, Prater, Schonbrun)
│   │   ├── styles/       # Стилі модальних вікон та сповіщень
│   │   └── ui/           # UI-компоненти та хелпери
│   ├── helpers/          # Допоміжні серверні хелпери (зокрема робота з БД)
│   ├── middleware/       # Express-middleware (обробка помилок, перевірка активного гравця)
│   ├── prisma/           # Підключення до БД, міграції, seed і генерація контракту
│   ├── repositories/     # Шар доступу до даних (гравці, сесії, інвентар, прогрес, лідерборд)
│   ├── routes/           # Оголошення та композиція HTTP-роутів API
│   ├── services/         # Бізнес-логіка (сесії, інвентар, лідерборд, прогрес і правила рівнів)
│   ├── types.ts          # Спільні TypeScript-типи
│   ├── utils/            # Допоміжні утиліти (зокрема хешування паролів)
│   ├── validation/       # Валідація вхідних даних
│   ├── app.ts            # Конфігурація Express-застосунку та підключення роутів/middleware
│   ├── errors.ts         # Опис помилок застосунку
│   ├── main.ts           # Точка входу клієнта
│   └── server.ts         # Точка входу Express-сервера
├── tests/
│   ├── integration/      # Інтеграційні тести (API, БД, транзакції та сценарії сервісів)
│   ├── unit/             # Unit-тести сервісів, валідаторів і помилок
│   └── setup.ts          # Загальна конфігурація тестового середовища
├── tsconfig.json         # Конфігурація TypeScript
├── vite.config.ts        # Конфігурація збірки клієнта (Vite)
└── vitest.config.ts      # Конфігурація тестового фреймворку Vitest
```

## Змінні оточення

- `.env` — локальні налаштування (за потреби створюється з `.env.example`), містить зокрема `DATABASE_URL` та параметри сервісу.
- `.env.test` — окрема конфігурація для тестової БД (`goodtimes_test`).

## Корисні команди для роботи з БД

- Заповнити базу початковими даними (персонажі, рівні, предмети): `npm run seed`
- Підготувати тестову базу (міграції + seed): `npm run test:db:prepare`
- Документація схеми бази даних та аналітичних запитів: [docs/schema.md](docs/schema.md), [docs/queries.md](docs/queries.md)

## Приклади API та використання

Базовий URL локального сервера: `http://localhost:3000`.

### 1. Реєстрація та вхід гравця

```bash
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "Danylo",
    "email": "danylo@example.com",
    "password": "strong_password"
  }'
```

Відповідь (`201 Created`):
```json
{
  "id": "01945c1a-0000-7000-8000-000000000001",
  "username": "Danylo",
  "email": "danylo@example.com",
  "deletedAt": null,
  "createdAt": "2026-12-16T12:00:00.000Z",
  "updatedAt": "2026-12-16T12:00:00.000Z",
  "maleCharacterId": null,
  "femaleCharacterId": null
}
```

```bash
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "danylo@example.com",
    "password": "strong_password"
  }'
```

### 2. Збереження результату міні-гри (транзакція: сесія + прогрес + нагорода)

```bash
curl -X POST http://localhost:3000/api/level-result \
  -H "Content-Type: application/json" \
  -d '{
    "playerId": "01945c1a-0000-7000-8000-000000000001",
    "levelId": 1,
    "roundsCompleted": 3,
    "won": true
  }'
```

### 3. Отримання сесій та інвентаря гравця

```bash
# Історія сесій з фільтрацією, сортуванням та пагінацією
curl "http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/sessions?status=completed&won=true&limit=10&offset=0"

# Інвентар гравця
curl "http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/inventory"

# Використання предмета (транзакція з FOR UPDATE блокуванням)
curl -X POST http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/inventory/use/01945c1a-0000-7000-8000-000000000099 \
  -H "Content-Type: application/json" \
  -d '{ "quantity": 1 }'
```

### 4. Фіналізація, soft delete та hard delete

```bash
# Завершення незакінченої сесії (перевірка стану + FOR UPDATE)
curl -X POST http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/sessions/01945c1a-0000-7000-8000-000000000055/finalize \
  -H "Content-Type: application/json" \
  -d '{ "targetStatus": "completed", "roundsCompleted": 3 }'

# М'яке видалення та відновлення гравця
curl -X DELETE http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001
curl -X POST http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/restore

# Жорстке видалення сесії
curl -X DELETE http://localhost:3000/api/players/01945c1a-0000-7000-8000-000000000001/sessions/01945c1a-0000-7000-8000-000000000055
```

### 5. Аналітичний рейтинг гравців (Leaderboard)

```bash
# Загальний топ-10 по кожному активному рівню
curl "http://localhost:3000/api/leaderboard?limit=10"

# Рейтинг для конкретного рівня
curl "http://localhost:3000/api/levels/1/leaderboard?limit=10"
```

### Основні ендпоїнти API

| Метод | Шлях | Призначення |
|---|---|---|
| `POST` | `/api/register` | Реєстрація нового гравця |
| `POST` | `/api/login` | Автентифікація гравця |
| `GET` | `/api/players` | Список усіх гравців (`limit`, `offset`) |
| `GET` | `/api/players/active` | Список активних (`deleted_at IS NULL`) гравців |
| `GET` | `/api/players/:id` | Профіль активного гравця |
| `PUT` | `/api/players/:id/characters` | Оновлення вибраних персонажів |
| `DELETE` | `/api/players/:playerId` | М'яке видалення гравця |
| `POST` | `/api/players/:playerId/restore` | Відновлення гравця |
| `GET` | `/api/characters` | Список доступних персонажів |
| `GET` | `/api/levels` | Список активних рівнів |
| `GET` | `/api/player-progress/:playerId` | Прогрес гравця по рівнях |
| `POST` | `/api/level-result` | Запис результату проходження рівня (транзакція) |
| `GET` | `/api/players/:playerId/sessions` | Сесії гравця з фільтрами (`status`, `won`, `limit`, `offset`) |
| `POST` | `/api/players/:playerId/sessions/:sessionId/finalize` | Фіналізація сесії у статусі `in_progress` |
| `DELETE` | `/api/players/:playerId/sessions/:sessionId` | Видалення конкретної сесії |
| `GET` | `/api/players/:id/inventory` | Інвентар гравця |
| `POST` | `/api/players/:playerId/inventory/use/:itemId` | Використання предмета з інвентаря |
| `GET` | `/api/leaderboard`, `/api/levels/:levelId/leaderboard` | Рейтинг гравців по рівнях |