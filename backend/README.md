# PhotoShare Backend

REST API платформи для обміну світлинами: NestJS 12 (ES modules), PostgreSQL + TypeORM, JWT у httpOnly-cookie (argon2), Cloudinary, Swagger.

## Вимоги

- Node.js 22 LTS та npm 11
- Docker (для локальної бази PostgreSQL 18)

## Встановлення та запуск

```powershell
cd backend
npm ci
Copy-Item .env.example .env    # і заповніть значення, JWT_SECRET обовʼязковий
docker compose up -d           # PostgreSQL 18 на localhost:5432
npm run migration:run          # створює таблиці через міграції
npm run start:dev
```

- API: http://localhost:3000/api
- Swagger: http://localhost:3000/api/docs

## Змінні оточення (.env)

| Змінна                  | Опис                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| `PORT`                  | порт сервера, за замовчуванням `3000`                                       |
| `DATABASE_URL`          | рядок підключення, напр. `postgres://photo_share:photo_share@localhost:5432/photo_share` |
| `JWT_SECRET`            | секрет для підпису JWT (обовʼязковий)                                       |
| `JWT_EXPIRES_IN`        | термін дії JWT, за замовчуванням `7d`                                       |
| `CLOUDINARY_CLOUD_NAME` | назва хмари Cloudinary                                                      |
| `CLOUDINARY_API_KEY`    | ключ доступу Cloudinary                                                     |
| `CLOUDINARY_API_SECRET` | секрет Cloudinary                                                           |
| `CORS_ORIGINS`          | необовʼязково: дозволені CORS-адреси через кому (для хмарних превʼю)        |

## База даних та міграції

`synchronize` вимкнено — схема змінюється лише міграціями. Міграції лежать у `src/database/migrations`, CLI TypeORM читає зібраний `dist` (npm-скрипти самі виконують `npm run build`).

```powershell
npm run migration:run     # застосувати всі нові міграції
npm run migration:revert # відкотити останню міграцію
npm run migration:show    # статус міграцій
npm run migration:generate -- src/database/migrations/<Назва>  # згенерувати за entities
```

Міграції перевіряються на порожній базі і локально, і в CI (GitHub Actions піднімає порожній PostgreSQL і робить `migration:run` перед e2e-тестами).

Застосовані міграції:

- `CreateUsersTable` — таблиця `users` (username, email унікальні) + enum `user_role`;
- `CreatePhotosAndTags` — `photos` (ownerId → users, CASCADE), `tags` (name унікальний), `photo_tags` (звʼязок N:M);
- `CreateCommentsTable` — `comments` (text, photoId → photos CASCADE, authorId → users CASCADE) з `createdAt`/`updatedAt`;
- `CreateRatingsTable` — `ratings` (value 1–5, UNIQUE(photoId, authorId)), колонки-агрегати `photos.ratingAvg`/`ratingCount`, індекси `createdAt`/`ratingAvg` та триграмний GIN на `description` (pg_trgm; якщо розширення недоступне — пропускається без помилки);
- `CreateTransformedLinksTable` — `transformed_links` (transformation, url, qrCode, photoId → photos CASCADE);
- `CreateRevokedTokensTable` — `revoked_tokens` (jti унікальний, expiresAt; індекс для очищення).

## API

Усі маршрути починаються з `/api`. Зайві поля у запитах відхиляються з 400 (`ValidationPipe` + `forbidNonWhitelisted`). У відповідях користувача ніколи немає `passwordHash`.

| Метод  | Маршрут                             | Доступ          | Опис                                                              |
| ------ | ----------------------------------- | --------------- | ----------------------------------------------------------------- |
| GET    | `/api`                              | публічний       | опис API                                                           |
| POST   | `/api/auth/register`                | публічний       | реєстрація: name, username, email, password                       |
| POST   | `/api/auth/login`                   | публічний       | вхід, ставить httpOnly-cookie `access_token` з JWT (з унікальним jti) |
| POST   | `/api/auth/logout`                  | авторизований   | вихід: токен у чорний список до кінця терміну дії, cookie очищається (204) |
| GET    | `/api/users/me`                     | авторизований   | дані поточного користувача                                        |
| PUT    | `/api/users/me`                     | авторизований   | змінити name/username (409, якщо username зайнятий)                |
| GET    | `/api/users/:username`              | публічний       | публічний профіль: імʼя, дата реєстрації, кількість світлин, галерея |
| PATCH  | `/api/users/:id/status`             | адміністратор   | бан/розбан (`isActive`), себе змінити не може                      |
| POST   | `/api/photos`                       | авторизований   | multipart: `file` (до 5 МБ) + `description` + `tags` (до 5)        |
| GET    | `/api/photos`                       | публічний       | стрічка/пошук: `?page&limit&search&tag&sort=date\|rating&order=asc\|desc`, `author` лише для модерації |
| GET    | `/api/photos/:id`                   | публічний       | світлина з тегами, автором, рейтингом та URL-ами трансформацій     |
| PUT    | `/api/photos/:id`                   | власник/адмін   | змінити опис                                                       |
| DELETE | `/api/photos/:id`                   | власник/адмін   | видалити світлину і файл із Cloudinary                             |
| POST   | `/api/photos/:photoId/comments`     | авторизований   | додати коментар (text, 1–2000 символів)                            |
| GET    | `/api/photos/:photoId/comments`     | публічний       | коментарі світлини від старих до нових                             |
| PUT    | `/api/comments/:id`                 | автор коментаря | змінити текст (updated_at оновлюється)                             |
| DELETE | `/api/comments/:id`                 | модератор/адмін | видалити коментар (author не може)                                 |
| POST   | `/api/photos/:photoId/rating`       | авторизований   | оцінити світлину 1–5 (свою — 403, повторно — 409)                  |
| GET    | `/api/photos/:photoId/rating-list`  | модератор/адмін | усі оцінки світлини з авторами                                     |
| DELETE | `/api/ratings/:id`                  | модератор/адмін | видалити оцінку, середній рейтинг перераховується                  |
| POST   | `/api/photos/:photoId/links`         | авторизований   | посилання на трансформацію (thumb/card/full) та QR-код             |
| GET    | `/api/photos/:photoId/links`        | публічний       | збережені посилання світлини: URL, QR-код, дата створення          |
| GET    | `/api/docs`                         | публічний       | Swagger UI                                                         |

Відповіді світлин однакового формату всюди: `id, imageUrl, publicId, description, urls{thumb,card,full}, tags[{id,name}], author{id,username,name}, rating, ratingCount, createdAt, updatedAt`.

## Тестування

```powershell
npm test          # юніт-тести (без бази: mocks/vi.fn)
npm run test:e2e  # e2e: потрібні DATABASE_URL та застосовані міграції
npm run test:cov  # покриття
npm run lint      # oxlint
```

## Структура

```text
src/
├── app.module.ts         # кореневий модуль: ConfigModule + TypeORM + планувальник
├── app.setup.ts          # префікс /api, CORS, ValidationPipe, cookies, Swagger
├── auth/                 # DTO, AuthService/Controller, guards, чорний список токенів
├── users/                # entity User, UsersService/Controller (me, профіль, статус)
├── photos/               # entities Photo/Tag, PhotosService/Controller (стрічка, пошук), DTO
├── comments/             # entity Comment, CommentsService, контролери коментарів
├── ratings/              # entity Rating, RatingsService, контролери оцінок
├── links/               # entity TransformedLink, LinksService, контролер посилань
├── transformations/      # побудова URL для трансформацій Cloudinary
├── cloudinary/           # upload/delete у Cloudinary
├── qr/                   # генерація QR-кодів (пакет qrcode)
├── database/             # data-source для CLI, списки entities/migrations
└── common/               # constants, DTO відповідей, декоратори guards
```

## Рішення (вимоги, яких немає в ТЗ)

- **Пароль**: 8–128 символів, хоча б одна літера та одна цифра; зберігається як argon2id-хеш.
- **Username**: 3–20 символів, `a-z0-9_`, нормалізується у нижній регістр; email теж у нижньому регістрі.
- **Перший користувач** отримує роль `admin`, наступні — `user` (модератор призначається адміном пізніше).
- **JWT**: cookie `access_token` — httpOnly, sameSite=lax, secure у продакшені, термін 7 днів (`JWT_EXPIRES_IN`). Guard перед кожним запитом читає користувача з бази, тому токен забаненого одразу перестає працювати.
- **Звʼязок User 1:N Photo** — односторонній relation `Photo.owner` (без inverse-властивості у `User`), щоб уникнути циклічних ESM-імпортів між entity-файлами; світлини користувача шукаються через `where: { owner: { id } }`. Звʼязок **Photo N:M Tag** — двосторонній, через таблицю `photo_tags`.
- **Трансформації Cloudinary** (обрано три):
  - `thumb` — `w_200,h_200,c_thumb` — квадратні аватари й плитки галереї;
  - `card` — `w_600,h_450,c_fill,q_auto` — картки у стрічці одного стандартного співвідношення;
  - `full` — `w_1200,c_limit,q_auto,f_auto` — сторінка світлини: не масштабує вгору й віддає оптимальний формат.
  Інші трансформації відхиляються з 400 — набір варіантів контрольований. URL будується через `cloudinary.url(publicId, { transformation })`.
- **Завантаження**: лише зображення, максимум 5 МБ, збереження у папку `photo_share` Cloudinary; видалення — за `publicId`. Файл обовʼязковий, більше 5 тегів — 400 ще до завантаження файлу. Якщо запис у базі не вдалося, завантажений файл видаляється з Cloudinary.
- **Теги**: необовʼязкові, максимум 5; формат — букви/цифри/`_`/`-`, 1–50 символів, приводяться до нижнього регістру, дублікати в запиті прибираються. Готові теги перевикористовуються за назвою (той самий `id`), відсутні створюються.
- **Пагінація світлин**: `GET /api/photos` і галерея профілю приймають `?page=N&limit=M` (за замовчуванням 1/20, максимум 100), сортування `createdAt DESC`; відповідь — `{ items, meta { page, limit, total, totalPages } }`.
- **Публічні GET-маршрути** (стрічка, світлина, коментарі, публічний профіль) доступні без авторизації — «неавторизований не відкриває приватні сторінки» забезпечує фронтенд; мутації та `/users/me` вимагають cookie.
- **Права на фото**: опис змінює і фото видаляє лише власник або адміністратор (інші — 403). Фото видаляється спочатку з бази, потім з Cloudinary — «битий» запис гірший за зайвий файл у сховищі.
- **Коментарі**: додавати — авторизований, редагувати — лише автор (403 іншим, навіть адміну), видаляти — лише модератор та адміністратор (автор не може, за критеріями). Текст 1–2000 символів, порожній — 400. Маршрути: створення/список вкладені у світлину (`/photos/:photoId/comments`), редагування/видалення — плоскі (`/comments/:id`).
- **PUT /api/users/me**: змінює лише `name` і `username` (зайнятий username — 409). `email` не редагується (це логін), `role` та `isActive` не входять у DTO і відхиляються з 400.
- **Бан користувача**: `PATCH /api/users/:id/status` доступний лише адміністратору. Адміністратор не може змінити власний статус (400): якщо банить сам себе — втратить останній адміністративний доступ до API і не зможе розбанитись. Після бану JwtAuthGuard одразу перестає пропускати старі токени.
- **CORS**: вимкнений за замовчуванням (same-origin через Vercel rewrite `/api`); за потреби вмикається змінною `CORS_ORIGINS` зі списком дозволених адрес і `credentials: true`.

### Рішення тижня 3

- **Logout і чорний список токенів**: кожен вхід підписує JWT з унікальним `jti` (randomUUID). `POST /api/auth/logout` читає токен з cookie, відкликає його — запис у `revoked_tokens` зі строком `expiresAt` (до кінця дії токена) — і очищає cookie тими самими атрибутами (204). `JwtAuthGuard` після верифікації звіряє `jti` з чорним списком: відкликаний токен — 401, навіть поки формально не прострочений. Токени, видані до цього релізу (без jti), пропускаються як раніше — до закінчення свого строку. Прострочені записи видаляються автоматично: щогодинний таймер (хук життєвого циклу `onApplicationBootstrap`, без зовнішніх пакетів) плюс зачистка під час кожного logout.
- **Оцінки (1–5)**: одна оцінка на користувача — `UNIQUE (photoId, authorId)`, повторна — 409 (перевірка + відлов гонки за кодом 23505). Власну світлину оцінити не можна (403). Середній рейтинг (`ratingAvg`, double precision) і кількість (`ratingCount`) зберігаються на `photos` і перераховуються `AVG/COUNT`-запитом у тій самій транзакції, що й оцінка, — агрегати залишаються консистентними для сортування і стрічки. Список оцінок (`GET rating-list`) і видалення (`DELETE /api/ratings/:id`) — лише moderator/admin (403 іншим), після видалення агрегати перераховуються транзакційно.
- **Пошук і фільтри стрічки**: `search` шукає ILIKE за описом і назвами тегів одночасно (символи `%_\` екрануються — шукається літерал), `tag` — точний збіг (нижній регістр, за unique-індексом), `sort=date|rating` × `order=asc|desc` (за замовчуванням дата, новіші перші; стабільний tiebreak за id). Фільтр `author` (username) — службовий для модерації: маршрут публічний, авторизація необовʼязкова (OptionalJwtAuthGuard), і прохід з author-параметром без ролі moderator/admin — 403; невідомий username — 404. Пагінація (take/skip + getManyAndCount) працює разом з усіма фільтрами. Індекси: `photos.createdAt`, `photos.ratingAvg`, триграмний GIN на `photos.description` (pg_trgm; DO-блок безпомилково пропускає, якщо розширення недоступне), теги — наявний unique-індекс.
- **Посилання на трансформації та QR-коди**: `POST /api/photos/:id/links` (авторизований) приймає одну з трьох трансформацій (`thumb`, `card`, `full`; невідома — 400 через DTO і дублем у TransformationsService), будує Cloudinary-URL і генерує QR-код (пакет `qrcode`, PNG data URL, 300px) саме на цей URL — скан телефоном відкриває трансформоване зображення. У базі зберігаються `url` і `qrCode`. `GET /api/photos/:id/links` публічний (як і сторінка світлини): усі посилання від нових до старих з URL, QR-кодом і датою створення. QR-генерація винесена в `QrService`-обгортку — у тестах мокується, як і Cloudinary.
