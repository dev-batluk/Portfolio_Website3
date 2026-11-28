# AFINA Beauty Studio

Премиальная платформа онлайн-записи и CRM-панель для концептуального бьюти-пространства на Патриарших прудах. Построена на **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **Framer Motion** и **Zod**.

## Основные возможности

- **Двойной клиентский интерфейс**:
  - **Mobile Web-App (`< 1024px`)**: нескроллящийся экран-обложка с быстрым входом в приложение и плавающим нижним доком (`BottomDock`) по 4 вкладкам (*О студии*, *Работы*, *Прайс*, *Записаться*).
  - **Desktop Editorial (`>= 1024px`)**: журнальный лендинг с парящей капсульной шапкой, гибридным двухколоночным спа-меню, портретными карточками мастеров, галереей с свайп-лайтбоксом, отзывами и боковым дровером записи с глубиной экрана.
- **4-шаговая онлайн-запись без регистрации**:
  - Предвыбор услуги или мастера с любой карточки, расчёт свободных окон с учётом графиков, перерывов и пересечений, скидка −15% на первый визит и живой билет визита.
- **Раздельная интеграция с двумя Telegram-ботами**:
  - **Бот администратора (`TELEGRAM_ADMIN_BOT_TOKEN`)**: мгновенная отправка новых заявок с инлайн-кнопками **«Подтвердить» / «Отменить»** (`/api/telegram/admin-webhook`).
  - **Клиентский бот (`TELEGRAM_BOT_TOKEN`)**: персональная deep-link привязка, статус записи и автоматические напоминания за **24 ч, 8 ч и 2 ч** до визита через Vercel Schedules (`/api/cron/reminders`, `/api/telegram/webhook`).
- **Панель управления (`/admin`)**:
  - Дашборд, входящие заявки, история визитов, база клиентов, финансовая аналитика, управление мастерами/услугами/графиками и настройки студии.

## Безопасность

- Пароль администратора хранится только в виде солёного **`scrypt`-хеша** (`ADMIN_PASSWORD_HASH`) с проверкой через `crypto.timingSafeEqual`.
- Сессия подписана **JWT (`HS256`)** в `HttpOnly; SameSite=Lax; Secure` cookie (`jose`).
- Защита от CSRF (`verifySameOrigin`), Rate Limiting на вход и создание заявок, скрытое anti-spam поле (honeypot), строгие заголовки **CSP**, `X-Frame-Options: DENY`, `HSTS` и валидация всех API-границ через **Zod**.

## Локальный запуск

1. Установите зависимости и скопируйте пример переменных окружения:
   ```bash
   npm install
   cp .env.example .env.local
   ```
2. Сгенерируйте хеш пароля администратора и добавьте его в `.env.local`:
   ```bash
   npm run admin:hash -- "ВашНадёжныйПароль"
   ```
3. Заполните `SESSION_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET` в `.env.local` и запустите сервер:
   ```bash
   npm run dev
   ```
4. *(Опционально)* Для тестирования кнопок Telegram-бота локально во втором терминале запустите:
   ```bash
   npm run tg:poll
   ```

## Деплой на Vercel

Проект готов к деплою из GitHub в один клик. В настройках проекта Vercel (**Settings → Environment Variables**) задайте:

| Переменная | Назначение |
| --- | --- |
| `ADMIN_LOGIN` | Логин администратора (например, `admin`) |
| `ADMIN_PASSWORD_HASH` | *(Опционально)* Хеш пароля `saltHex:hashHex` (`npm run admin:hash`); без него работает демо-вход `admin / admin` |
| `SESSION_SECRET` | Случайная строка от 32 символов для подписи JWT-сессий |
| `TELEGRAM_BOT_TOKEN` | Токен клиентского бота (напоминания и статус записи) |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | Username клиентского бота без `@` (например, `afina_beauty_bot`) |
| `TELEGRAM_WEBHOOK_SECRET` | Секретный токен webhook клиентского бота |
| `TELEGRAM_ADMIN_BOT_TOKEN` | Токен бота администратора (новые заявки и подтверждение) |
| `TELEGRAM_ADMIN_BOT_USERNAME` | Username бота администратора без `@` (например, `afina_beauty_admin_bot`) |
| `TELEGRAM_ADMIN_WEBHOOK_SECRET` | Секретный токен webhook бота администратора |
| `TELEGRAM_ADMIN_CHAT_ID` | ID чата или группы Telegram для получения заявок (через запятую) |
| `CRON_SECRET` | Секрет для запуска расписания напоминаний `/api/cron/reminders` |
| `DATABASE_URL` | *(Опционально)* Строка подключения к Neon Postgres; без неё работает встроенное хранилище |

После деплоя зарегистрируйте webhook для обоих ботов:
```text
https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<ВАШ-ДОМЕН>/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
https://api.telegram.org/bot<TELEGRAM_ADMIN_BOT_TOKEN>/setWebhook?url=https://<ВАШ-ДОМЕН>/api/telegram/admin-webhook&secret_token=<TELEGRAM_ADMIN_WEBHOOK_SECRET>
```
