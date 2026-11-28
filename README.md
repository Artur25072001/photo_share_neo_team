# PhotoShare

Соціальна платформа для обміну світлинами. Користувач завантажує фото з описом і тегами, застосовує трансформації через Cloudinary та ділиться посиланням у вигляді QR-коду. Інші користувачі переглядають стрічку, коментують та оцінюють світлини.

> **Статус:** початкове налаштування проєкту.

## Team

| Ім'я | Технічна зона | Організаційна роль |
|---|---|---|
| Ім'я 1 | Auth, користувачі, деплой | Team Lead |
| Ім'я 2 | Світлини, теги, Cloudinary, QR | GitHub Projects owner |
| Ім'я 3 | Коментарі, рейтинг, пошук | QA, автотести, CI |

## Tech stack

| Частина | Технології | Чому |
|---|---|---|
| Frontend | React, TypeScript, Vite | Компонентний підхід і швидка розробка |
| Маршрути та запити | React Router, TanStack Query | Приватні сторінки, стани завантаження та помилок |
| Форми | React Hook Form, Zod | Валідація на клієнті |
| Стилі | Tailwind CSS | Адаптивна верстка |
| Backend | NestJS (ES modules) | Модульна структура, guards для ролей |
| База даних | PostgreSQL, TypeORM | Зв'язки між даними та міграції |
| Авторизація | JWT в httpOnly cookie, argon2 | Вимога ТЗ та хешування паролів |
| Фото | Cloudinary, qrcode | Зберігання, трансформації, QR-коди |
| API docs | Swagger | Документація за окремим маршрутом |
| Тести | Vitest, Supertest | Юніт та e2e тести |
| Деплой (план) | Vercel, Render, Neon | Frontend, backend, база даних |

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

Потрібні Git, Node.js 24 LTS та npm 11.

```powershell
git clone https://github.com/USERNAME/REPOSITORY.git
cd REPOSITORY
```

### Backend

```powershell
cd backend
npm ci
Copy-Item .env.example .env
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

| Змінна | Де | Опис |
|---|---|---|
| `PORT` | backend | Порт сервера, за замовчуванням `3000` |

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

## Links

- Застосунок: _буде додано після деплою_
- Документація API: _буде додано після налаштування Swagger_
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

| Дата | Рішення | Обґрунтування |
|---|---|---|
| 2026-11-28 | Backend використовує ES modules | Типовий формат нового проєкту NestJS 12 |
