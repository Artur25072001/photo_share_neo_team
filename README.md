# PhotoShare

Соціальна платформа для обміну світлинами. Користувач завантажує фото з описом і тегами, застосовує трансформації через Cloudinary та ділиться посиланням у вигляді QR-коду. Інші користувачі переглядають стрічку, коментують та оцінюють світлини.

> **Статус:** початкове налаштування проєкту.

## Team

| Ім'я              | Технічна зона                               | Організаційна роль                         |
| ----------------- | ------------------------------------------- | ------------------------------------------ |
| Димчевський Артур | Backend, база даних, інфраструктура, деплой | Team Lead, GitHub Projects owner, QA та CI |
| Діденко Олена     | Frontend                                    | Code review                                |

Команда тимчасово складається з двох людей.

## Tech stack

| Частина            | Технології                    | Чому                                             |
| ------------------ | ----------------------------- | ------------------------------------------------ |
| Frontend           | React, TypeScript, Vite       | Компонентний підхід і швидка розробка            |
| Маршрути та запити | React Router, TanStack Query  | Приватні сторінки, стани завантаження та помилок |
| Форми              | React Hook Form, Zod          | Валідація на клієнті                             |
| Стилі              | Tailwind CSS                  | Адаптивна верстка                                |
| Backend            | NestJS (ES modules)           | Модульна структура, guards для ролей             |
| База даних         | PostgreSQL, TypeORM           | Зв'язки між даними та міграції                   |
| Авторизація        | JWT в httpOnly cookie, argon2 | Вимога ТЗ та хешування паролів                   |
| Фото               | Cloudinary, qrcode            | Зберігання, трансформації, QR-коди               |
| API docs           | Swagger                       | Документація за окремим маршрутом                |
| Тести              | Vitest, Supertest             | Юніт та e2e тести                                |
| Деплой (план)      | Vercel, Render, Neon          | Frontend, backend, база даних                    |

## Features

### MVP

- [ ] Реєстрація та вхід
- [ ] Ролі: користувач, модератор, адміністратор (перший користувач стає адміністратором)
- [ ] Завантаження, редагування та видалення світлин
- [ ] До 5 тегів на світлину
- [ ] Трансформації та QR-код посилання
- [ ] Коментарі
- [ ] Публічний профіль та редагування власного
- [ ] Бан і розбан користувачів
- [ ] Адаптивна верстка (375 / 768 / 1440 px)

### MVP2

- [ ] Logout із чорним списком токенів
- [ ] Рейтинг від 1 до 5
- [ ] Пошук і фільтрація

## Project structure

```text
├── backend/     # NestJS REST API
├── frontend/    # React SPA
├── README.md
└── .gitignore
```

`backend` і `frontend` є незалежними проєктами, кожен зі своїм `package.json`.

## Getting started

Потрібні Git, Node.js 22 LTS та npm 11.

```powershell
git clone https://github.com/USERNAME/REPOSITORY.git
cd REPOSITORY
```

### Backend

```powershell
cd backend
npm ci
Copy-Item .env.example .env
docker compose up -d
npm run migration:run
npm run start:dev
```

API: http://localhost:3000

### Frontend

В окремому терміналі, з кореня проєкту:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Застосунок: http://localhost:5173

## Environment variables

Значення зберігаються у `.env`, який не потрапляє в Git. Кожен новий ключ додається в `.env.example` без значення.

| Змінна                  | Де      | Опис                                        |
| ----------------------- | ------- | ------------------------------------------- |
| `PORT`                  | backend | Порт сервера, за замовчуванням `3000`        |
| `DATABASE_URL`          | backend | Рядок підключення до PostgreSQL             |
| `JWT_SECRET`            | backend | Секрет для підпису JWT                      |
| `JWT_EXPIRES_IN`        | backend | Термін дії JWT, за замовчуванням `7d`       |
| `CLOUDINARY_CLOUD_NAME` | backend | Назва хмари Cloudinary                      |
| `CLOUDINARY_API_KEY`    | backend | Ключ доступу Cloudinary                     |
| `CLOUDINARY_API_SECRET` | backend | Секрет Cloudinary                           |
| `CORS_ORIGINS`          | backend | Необовʼязково: дозволені CORS-адреси через кому |

## Tests

```powershell
cd backend
npm test            # юніт-тести
npm run test:e2e    # e2e тести
npm run test:cov    # покриття, ціль не менше 70%
```

Перевірка коду (в `backend` та `frontend`):

```powershell
npm run lint
npm run build
```

## Deployment

Перший варіант застосунку розгортається на безкоштовних тарифах. Конфігурація backend — у [`render.yaml`](render.yaml) (Render Blueprint).

### 1. База даних — Neon

1. Створити проєкт на [neon.tech](https://neon.tech), регіон — близький до користувачів (Frankfurt).
2. Скопіювати рядок підключення `DATABASE_URL` (з `?sslmode=require`).
3. Застосувати міграції локально тією ж версією коду:

   ```powershell
   cd backend
   $env:DATABASE_URL = "postgres://...neon.tech/..."
   npm run migration:run
   ```

### 2. Backend — Render

1. У [Render Dashboard](https://dashboard.render.com) обрати **New → Blueprint** і вказати цей репозиторій — сервіс `photo-share-api` підніметься за `render.yaml`.
2. У налаштуваннях сервісу заповнити секрети (у репозиторій вони не потрапляють): `DATABASE_URL` (Neon), `JWT_SECRET` (випадковий рядок), ключі Cloudinary, `CORS_ORIGINS` — адресу frontend на Vercel.
3. Деплой: `npm ci && npm run build`, старт: `npm run migration:run && npm run start:prod`, health check `/api`.
4. Перевірити: `https://<backend>.onrender.com/api/docs` відкриває Swagger, вхід зберігає cookie.

### 3. Frontend — Vercel

1. [Import Project](https://vercel.com/new) з цього GitHub-репозиторію; **Root Directory** — `frontend`.
2. Додати rewrite, щоб `/api` ішов на backend і cookie лишався same-origin:

   ```json
   { "rewrites": [{ "source": "/api/:path*", "destination": "https://<backend>.onrender.com/api/:path*" }] }
   ```

3. Перевірити вхід через розгорнутий frontend: сесія має зберігатись після оновлення сторінки.
4. Додати публічні URL цього застосунку в розділ Links нижче.

## Links

- Застосунок: _буде додано після деплою (Vercel)_
- API: _буде додано після деплою (Render)_
- Документація API (локально): http://localhost:3000/api/docs
- Дизайн: _посилання на Figma_

## Git workflow

1. Оновити `main`: `git switch main`, потім `git pull`.
2. Створити гілку: `feature/...`, `fix/...`, `docs/...` або `chore/...`.
3. Зробити коміти (`feat:`, `fix:`, `docs:`, `chore:`) та push.
4. Відкрити Pull Request.
5. Отримати щонайменше 1 approve та зробити merge.

Прямі push у `main` заборонені.

## Decisions

Тут фіксуємо рішення щодо вимог, яких немає в ТЗ або які неоднозначні.

| Дата       | Рішення                         | Обґрунтування                           |
| ---------- | ------------------------------- | --------------------------------------- |
| 2026-11-28 | Backend використовує ES modules | Типовий формат нового проєкту NestJS 12 |
| 2026-12-09 | Пароль: 8–128 символів, хоча б одна літера та одна цифра (argon2id) | ТЗ не деталізує політику паролів |
| 2026-12-09 | Username: 3–20 символів `a-z0-9_`, у нижньому регістрі; email теж у нижньому | ТЗ не деталізує формат username |
| 2026-12-09 | JWT зберігається у httpOnly-cookie `access_token` (sameSite=lax, 7 днів) | Реалізація вимоги ТЗ про httpOnly cookie |
| 2026-12-09 | Локальна база — PostgreSQL 18 у Docker, `backend/compose.yaml` | Однакове середовище обох учасників, Neon для продакшену |
| 2026-12-09 | Звʼязок User 1:N Photo — односторонній (`Photo.owner`), N:M Photo-Tag — двосторонній | Без циклічних ESM-імпортів між entity; деталі в backend/README.md |
| 2026-12-09 | CI (GitHub Actions) працює на Node.js 22 LTS | Відповідає версії на машинах розробників |
| 2026-12-11 | Теги: необовʼязкові, до 5 на світлину; букви/цифри/`_`/`-`, 1–50 символів, у нижньому регістрі; існуючі перевикористовуються | ТЗ не деталізує формат тегів; обмеження зберігають унікальність та цілісність |
| 2026-12-11 | GET-маршрути (стрічка, світлина, коментарі, публічний профіль) публічні; мутації — лише з cookie | Критерій «публічний профіль»; приватність сторінок контролює фронтенд |
| 2026-12-11 | Пагінація світлин: `?page=N&limit=M` (за замовчуванням 20, максимум 100), сортування від нових до старих | Проста пагінація сторінками достатня для стрічки MVP |
| 2026-12-11 | Коментарі: редагує лише автор; видаляють лише модератор та адміністратор | Пряма вимога критеріїв тижня 2; маршрути — вкладені для фото, плоскі для правок |
| 2026-12-11 | PUT /users/me змінює лише name та username; email, role та isActive недоступні | email — логін-ідентифікатор; зайві поля відхиляються з 400 |
| 2026-12-11 | Адміністратор не може забанити/розбанити себе (400) | Інакше можна втратити останній адмін-доступ до API |
| 2026-12-11 | CORS вимкнений за замовчуванням; вмикається через `CORS_ORIGINS` | Продакшен-фронтенд звертається same-origin через rewrite `/api` на Vercel; секрети — у налаштуваннях Render/Neon |
| 2026-12-15 | Logout: JWT отримує унікальний `jti`, токен відкликається до кінця терміну (таблиця `revoked_tokens`), cookie очищається (204) | ТЗ вимагає чорний список; guard відхиляє відкликані токени (401); прострочені записи видаляє щогодинний таймер застосунку |
| 2026-12-15 | Рейтинг 1–5: одна оцінка на користувача (UNIQUE photoId+authorId, повторна — 409), своя світлина — 403; середній рейтинг і кількість перераховуються транзакційно на `photos` | Агрегати дешеві для віддачі та сортування `sort=rating`; перелік і видалення оцінок — лише moderator/admin |
| 2026-12-15 | Пошук: `search` ILIKE за описом і тегами (символи-шаблони екрануються), `tag` — точний збіг, `sort=date/rating` + `order=asc/desc`; `author` лише moderator/admin (іншим 403) | Критерії тижня 3; публічний маршрут з необовʼязковою авторизацією (OptionalJwtAuthGuard) |
| 2026-12-15 | Посилання на трансформації: POST авторизований, GET список публічний; QR-код (PNG data URL) кодує URL трансформованого зображення | Сторінка світлини публічна — список посилань доступний усім; QR сканується телефоном |
