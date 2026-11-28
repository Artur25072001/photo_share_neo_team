# Створює мітки, milestones та issues і додає їх у GitHub Project.
# Спочатку перевірка без змін:  powershell -ExecutionPolicy Bypass -File .\create-issues.ps1 -DryRun
# Потім створення:              powershell -ExecutionPolicy Bypass -File .\create-issues.ps1
param([switch]$DryRun)

# ===== ЗАПОВНІТЬ =====
$Repo          = 'OWNER/REPOSITORY'
$ProjectOwner  = 'OWNER'
$ProjectNumber = 0            # число з адреси проєкту: .../projects/1
$Users = @{
    1 = 'github-login-1'      # ви: backend та інфраструктура
    2 = 'github-login-2'      # другий учасник: frontend
}
$Week1Due = '2026-12-06'
$Week2Due = '2026-12-13'
# =====================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Stop-OnError($step) {
    if ($LASTEXITCODE -ne 0) { throw "Помилка: $step" }
}

$issues = @(
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Налаштувати базу API: префікс /api, ValidationPipe, cookie-parser, Swagger'
       Depends = ''
       Criteria = @('Усі маршрути починаються з /api', 'Зайві поля у запиті відхиляються з 400', 'Swagger відкривається за /api/docs', 'Конфігурація читається з .env', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'infra'
       Title = 'Налаштувати CI в GitHub Actions'
       Depends = ''
       Criteria = @('Workflow запускається для кожного Pull Request у main', 'Backend: npm ci, lint, test, build', 'Frontend: npm ci, lint, build', 'Усі jobs проходять успішно', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Підключити TypeORM та створити entity User з першою міграцією'
       Depends = ''
       Criteria = @('Backend підключається до PostgreSQL через DATABASE_URL, synchronize вимкнено', 'Таблиця users має username, email, name, passwordHash, role, isActive, createdAt', 'username та email унікальні', 'Міграція застосовується на порожній базі, команди описані в README', 'Нові ключі додані в .env.example', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Реалізувати POST /api/auth/register з валідацією та хешуванням пароля'
       Depends = 'TypeORM та entity User'
       Criteria = @('Приймає name, username, email, password, некоректні дані повертають 400', 'Зайнятий username або email повертає 409', 'Пароль зберігається як argon2 hash і не повертається у відповіді', 'Перший користувач отримує роль admin, наступні роль user', 'Є юніт-тести успішного та помилкових сценаріїв', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Реалізувати POST /api/auth/login з JWT у httpOnly cookie'
       Depends = 'реєстрація'
       Criteria = @('Правильні дані встановлюють httpOnly cookie з JWT, термін дії задано', 'Неправильний email або пароль повертає 401', 'Неактивний користувач не може увійти (403)', 'JWT_SECRET читається з .env і доданий у .env.example', 'Є юніт-тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Додати guards перевірки токена та ролей і GET /api/users/me'
       Depends = 'вхід'
       Criteria = @('Без токена або з недійсним токеном повертається 401', 'Недостатня роль повертає 403', 'Неактивний користувач із раніше виданим токеном не проходить перевірку', 'GET /api/users/me повертає дані поточного користувача без passwordHash', 'Є тести guards', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Створити entities Photo і Tag з міграцією'
       Depends = 'TypeORM та entity User'
       Criteria = @('Photo має власника, imageUrl, publicId, description, дати', 'Tag має унікальне name', 'Налаштовані звʼязки User 1:N Photo та Photo N:M Tag', 'Міграція застосовується без помилок', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Реалізувати CloudinaryService для завантаження та видалення зображень'
       Depends = ''
       Criteria = @('Метод upload повертає URL та publicId', 'Метод delete видаляє файл за publicId', 'Приймаються лише зображення з обмеженням розміру', 'Ключі Cloudinary читаються з .env і додані в .env.example', 'Юніт-тести використовують mock замість реального Cloudinary', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 1; Area = 'backend'
       Title = 'Обрати трансформації Cloudinary та реалізувати побудову URL'
       Depends = 'CloudinaryService'
       Criteria = @('Обрано щонайменше три трансформації, рішення записане в README', 'Функція повертає URL для кожної обраної трансформації', 'Невідома трансформація відхиляється', 'Є юніт-тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 2; Area = 'frontend'
       Title = 'Налаштувати Tailwind та створити базові UI-компоненти'
       Depends = ''
       Criteria = @('Задані breakpoints 375, 768 та 1440 px', 'Створені Button, Input, Loader та повідомлення про помилку', 'Кольори і шрифти відповідають макету', 'Компоненти мають стани disabled та error, де це потрібно', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 2; Area = 'frontend'
       Title = 'Налаштувати маршрути, Layout з навігацією та API-клієнт'
       Depends = ''
       Criteria = @('Є маршрути для всіх сторінок із ТЗ, поки з заглушками', 'Header відповідає макету та адаптивний', 'Vite проксіює /api на backend', 'API-клієнт повертає зрозумілу помилку від сервера', 'Невідома адреса показує сторінку 404', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 2; Area = 'frontend'
       Title = 'Зверстати WelcomePage за макетом'
       Depends = 'компоненти UI'
       Criteria = @('Є опис застосунку та посилання на реєстрацію і вхід', 'Вигляд відповідає макету на 375, 768 та 1440 px', 'До 375 px верстка не має горизонтального прокручування', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 2; Area = 'frontend'
       Title = 'Реалізувати форму реєстрації з валідацією полів'
       Depends = 'компоненти UI, API реєстрації'
       Criteria = @('Поля name, username, email, password перевіряються до відправлення', 'Помилки показуються біля полів, серверні помилки у формі', 'Під час запиту кнопка неактивна та видно стан завантаження', 'Успішна реєстрація веде до форми входу', 'Вигляд відповідає макету на 375, 768 та 1440 px', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 1; User = 2; Area = 'frontend'
       Title = 'Реалізувати форму входу та приватні маршрути'
       Depends = 'API входу, маршрути'
       Criteria = @('Форма email і password має клієнтську валідацію', 'Після входу відбувається перехід на головну сторінку', 'Неавторизований користувач не відкриває приватні сторінки', 'Після оновлення сторінки сесія відновлюється через GET /api/users/me', 'Помилка 401 або 403 показується у формі', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'infra'
       Title = 'Розгорнути перший варіант застосунку: Neon, Render, Vercel'
       Depends = 'вхід'
       Criteria = @('Frontend і backend доступні за публічними URL', 'Міграції застосовані на базі Neon', 'Вхід через розгорнутий frontend зберігає cookie', 'Посилання додані в README, секрети не в репозиторії', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати POST /api/photos для завантаження світлини з описом і тегами'
       Depends = 'entities Photo і Tag, CloudinaryService, guards'
       Criteria = @('Доступно лише авторизованому користувачу', 'Файл завантажується в Cloudinary, запис зберігається в базі', 'Теги необовʼязкові, не більше 5, існуючі перевикористовуються', 'Некоректний файл або 6 тегів повертають 400', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати GET /api/photos та GET /api/photos/:id'
       Depends = 'entities Photo і Tag'
       Criteria = @('Список відсортований від нових до старих і має пагінацію', 'Окрема світлина повертається з тегами та автором без приватних даних', 'Неіснуючий id повертає 404', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати PUT та DELETE /api/photos/:id'
       Depends = 'POST /api/photos'
       Criteria = @('Власник редагує опис та видаляє свою світлину', 'Адміністратор може це робити з будь-якою світлиною', 'Інші користувачі отримують 403', 'Видалення прибирає файл із Cloudinary', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Створити entity Comment та POST і GET коментарів світлини'
       Depends = 'entities Photo, guards'
       Criteria = @('Звʼязок Photo 1:N Comment, є created_at та updated_at', 'Авторизований користувач додає коментар', 'Порожній текст повертає 400, неіснуюча світлина 404', 'Міграція та тести проходять', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати редагування та видалення коментарів з перевіркою прав'
       Depends = 'створення коментарів'
       Criteria = @('Автор редагує свій коментар, updated_at змінюється', 'Чужий коментар редагувати не можна (403)', 'Видаляти можуть лише модератор та адміністратор', 'Є тести всіх ролей', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати PUT /api/users/me для редагування власного профілю'
       Depends = 'guards'
       Criteria = @('Можна змінити дозволені поля свого профілю', 'Роль та isActive змінити цим запитом неможливо', 'Зайнятий username повертає 409', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати GET /api/users/:username для публічного профілю'
       Depends = 'entities User і Photo'
       Criteria = @('Повертає імʼя, дату реєстрації, кількість світлин та галерею', 'email і passwordHash не повертаються', 'Неіснуючий username повертає 404', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 1; Area = 'backend'
       Title = 'Реалізувати бан і розбан користувача адміністратором'
       Depends = 'guards'
       Criteria = @('PATCH /api/users/:id/status змінює isActive', 'Доступно лише адміністратору, інші отримують 403', 'Адміністратор не може заблокувати себе (рішення записане в README)', 'Є тести', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 2; Area = 'frontend'
       Title = 'Реалізувати стрічку світлин на HomePage'
       Depends = 'GET /api/photos'
       Criteria = @('Світлини завантажуються з API', 'Є стани завантаження, помилки та порожнього списку', 'Клік по світлині відкриває PhotoPage', 'Можна завантажити наступну сторінку', 'Сітка адаптивна', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 2; Area = 'frontend'
       Title = 'Реалізувати PhotoPage з описом, тегами та коментарями'
       Depends = 'GET /api/photos/:id, API коментарів'
       Criteria = @('Показує зображення, опис, теги та автора', 'Список коментарів і форма додавання працюють', 'Автор може редагувати свій коментар', 'Є стани завантаження та помилок', 'Сторінка адаптивна', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 2; Area = 'frontend'
       Title = 'Реалізувати UploadPage з формою завантаження'
       Depends = 'POST /api/photos'
       Criteria = @('Є вибір файлу, попередній перегляд, опис, теги та трансформація', 'Валідація не дає додати більше 5 тегів', 'Є стан завантаження та показ помилок сервера', 'Після успіху відкривається сторінка світлини', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 2; Area = 'frontend'
       Title = 'Реалізувати ProfilePage'
       Depends = 'публічний профіль API'
       Criteria = @('Показує імʼя, дату реєстрації, кількість світлин та галерею', 'Є стани завантаження та 404', 'Клік по світлині відкриває PhotoPage', 'Сторінка адаптивна', 'Pull Request має approve, CI проходить, зміни в main') }
    @{ Week = 2; User = 2; Area = 'frontend'
       Title = 'Реалізувати SettingsPage з формою редагування профілю'
       Depends = 'PUT /api/users/me'
       Criteria = @('Форма заповнена поточними даними', 'Є валідація, стан завантаження та показ помилок', 'Після збереження дані оновлюються без перезавантаження', 'Сторінка адаптивна та приватна', 'Pull Request має approve, CI проходить, зміни в main') }
)

if (-not $DryRun) {
    if ($Repo -eq 'OWNER/REPOSITORY' -or $ProjectNumber -eq 0 -or $Users[1] -like 'github-login-*' -or $Users[2] -like 'github-login-*') {
        throw 'Спочатку заповніть блок ЗАПОВНІТЬ на початку файлу.'
    }
    gh auth status | Out-Null
    Stop-OnError 'виконайте gh auth login'
    gh project view $ProjectNumber --owner $ProjectOwner | Out-Null
    Stop-OnError 'проєкт недоступний, виконайте gh auth refresh -s project'

    foreach ($label in 'backend', 'frontend', 'infra') {
        gh label create $label --repo $Repo --force | Out-Null
        Stop-OnError "мітка $label"
    }

    $milestones = @(gh api "repos/$Repo/milestones?state=all" --jq '.[].title')
    Stop-OnError 'читання milestones'
    foreach ($week in 1, 2) {
        $name = "Week $week"
        $due = if ($week -eq 1) { $Week1Due } else { $Week2Due }
        if ($milestones -notcontains $name) {
            gh api "repos/$Repo/milestones" -f "title=$name" -f "due_on=${due}T23:59:59Z" | Out-Null
            Stop-OnError "milestone $name"
        }
    }

    $existing = @(gh issue list --repo $Repo --state all --limit 500 --json title --jq '.[].title')
    Stop-OnError 'читання issues'
}

foreach ($issue in $issues) {
    $login = $Users[$issue.User]
    if ($DryRun) {
        Write-Host "[Week $($issue.Week)] $login | $($issue.Area) | $($issue.Title)"
        continue
    }
    if ($existing -contains $issue.Title) {
        Write-Host "Вже існує, пропускаю: $($issue.Title)"
        continue
    }

    $body = ''
    if ($issue.Depends) { $body += "Залежить від: $($issue.Depends).`n`n" }
    $body += "## Критерії готовності`n`n"
    $body += ($issue.Criteria | ForEach-Object { "- [ ] $_" }) -join "`n"

    $url = gh issue create --repo $Repo --title $issue.Title --body $body --assignee $login --label $issue.Area --milestone "Week $($issue.Week)"
    Stop-OnError "issue '$($issue.Title)' (чи прийняв $login запрошення в репозиторій?)"

    gh project item-add $ProjectNumber --owner $ProjectOwner --url $url | Out-Null
    Stop-OnError "додавання в проєкт: $url"
    Write-Host "Створено: $url"
}

Write-Host "Готово. Issues у списку: $($issues.Count)"
