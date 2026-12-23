# VELVET & VOID

Магазин разделён на независимые части:

- `frontend/` — React-магазин на Vite и отдельная HTML-админка. Для переноса на Cloudflare Workers см. [инструкцию](CLOUDFLARE.md). Конфигурация Netlify сохранена.
- `backend/` — Django REST API и PostgreSQL, размещаемые на Render.

Фронтенд вызывает Django API по адресу из `frontend/public/config.js`. Секреты хранятся только в локальном `backend/.env` или в настройках окружения Render.

## Локальный запуск на Windows

1. Установите Python 3.12 и Node.js 20 или новее.
2. В корне проекта создайте и активируйте окружение:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. Установите серверные зависимости и подготовьте базу:

   ```powershell
   cd backend
   pip install -r requirements.txt
   Copy-Item .env.example .env
   python manage.py migrate
   python manage.py seed_products
   python manage.py createsuperuser
   ```

   Если `DATABASE_URL` пуст, для локальной разработки используется SQLite. На Render обязательно укажите URL PostgreSQL.

4. В первом терминале, из папки `backend`, запустите API:

   ```powershell
   python manage.py runserver 8000
   ```

5. Во втором терминале запустите фронтенд:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

6. Откройте адрес Vite, обычно `http://localhost:5173`. Для `localhost` и `127.0.0.1` фронтенд автоматически использует локальный API через Vite proxy на `http://127.0.0.1:8000`; CORS на локальной машине настраивать не нужно. Если сервер Django остановлен, запустите его в первом терминале. На опубликованном сайте продолжает использоваться Render API из `frontend/public/config.js`.

Для демонстрационного режима можно открыть сайт с `?demo`; он не отправляет реальные заказы в API.

## Развёртывание

### PostgreSQL и Django на Render

1. Создайте PostgreSQL database в Render и скопируйте **Internal Database URL**.
2. Создайте Web Service из этого репозитория по `render.yaml`, указав Render URL базы в переменной `DATABASE_URL`. Текущий API-адрес: `https://project-bj2y.onrender.com`; если Render назначит другой адрес, обновите `frontend/public/config.js`.
3. Добавьте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` в переменные окружения Render, если нужны уведомления. Не добавляйте их во фронтенд.
4. При первом запуске сервис выполнит миграции и заполнит пустой каталог командой `seed_products`.
5. Создайте администратора командой Render Shell: `python manage.py createsuperuser`.
6. Проверьте `https://<ваш-api>.onrender.com/api/health` — ответ должен содержать `"ok": true` и `"database": "ok"`.

Для кодов входа на бесплатном Render можно использовать Resend через HTTPS API: создайте API key в Resend, подтвердите домен отправителя и задайте в Render `RESEND_API_KEY` и `DEFAULT_FROM_EMAIL` (адрес с подтверждённого домена). Ключ храните только в Render Environment, не в репозитории. При наличии `RESEND_API_KEY` приложение отправляет письма через Resend; иначе использует Gmail API, затем Brevo или SMTP. Для Gmail API включите Gmail API в Google Cloud, создайте OAuth-клиент, получите refresh token с областью `https://www.googleapis.com/auth/gmail.send` и задайте в Render `EMAIL_HOST_USER`, `GMAIL_API_CLIENT_ID`, `GMAIL_API_CLIENT_SECRET` и `GMAIL_API_REFRESH_TOKEN`. `EMAIL_HOST_USER`/`DEFAULT_FROM_EMAIL` должны соответствовать почтовому ящику Gmail, выдавшему разрешение. SMTP с паролем приложения подходит только для хостинга, где исходящие SMTP-порты доступны: Render Free блокирует порты `465` и `587`.

`render.yaml` не создаёт платную базу автоматически: тариф PostgreSQL выберите в Render отдельно. У бесплатных тарифов могут быть ограничения хранения, времени работы и доступности.

### Фронтенд на Netlify

`netlify.toml` публикует только папку `frontend/`. После создания Render API:

1. Проверьте `apiBaseUrl` в `frontend/public/config.js`.
2. Разверните корень репозитория на Netlify.
3. Убедитесь, что адрес сайта совпадает с `FRONTEND_ORIGINS` у Render. Если адрес Netlify отличается, обновите переменную и перезапустите Render-сервис.

Пункты верхнего меню открывают отдельные маршруты (`/collection`, `/story`, `/reviews`, `/faq`, `/atelier`); Netlify перенаправляет их на React-приложение без смены URL. Документы магазина доступны по `/terms`, `/delivery`, `/returns` и `/privacy`; сейчас это черновики с незаполненными данными, перед публикацией их нужно проверить и заполнить.

## Основные API-маршруты

- `GET /api/config`, `GET /api/health`
- `GET /api/products`, `POST /api/products`, `PATCH/DELETE /api/products/<id>`
- `POST /api/orders`; `GET /api/admin/orders`, `GET /api/admin/stats`
- `POST /api/bookings`, `GET /api/admin/bookings`
- `GET/POST /api/reviews`, `GET /api/products/<id>/reviews`
- `POST /api/newsletter`
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`

Для административных запросов требуется JWT пользователя с флагом Django `is_staff` или `is_superuser`. Django Admin доступен по `/admin/`.

Остатки у новых товаров начинаются с нуля, поэтому перед продажей администратор должен указать количество по каждому размеру и статус товара в панели управления. Заказ резервирует остатки; отмена заказа или завершение неудачной Stripe-сессии возвращает их.

Stripe Checkout выключен по умолчанию. Для тестовой настройки задайте `STRIPE_ENABLED=true`, тестовый `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` и валюту, поддерживаемую Stripe для вашего аккаунта. Добавьте webhook `https://<ваш-api>.onrender.com/api/payments/stripe/webhook` для событий Checkout Session. Для реальных списаний дополнительно требуется `STRIPE_LIVE_PAYMENTS_ENABLED=true`; сначала подтвердите страну регистрации продавца и поддержку валюты у Stripe. Не включайте live-режим только заменой ключа. Пока провайдер не настроен, вариант оплаты картой недоступен.

Письма покупателям о принятии заказа, оплате и изменении статуса используют те же настройки email, что и письма восстановления пароля. Если email не настроен или отправка не удалась, приложение явно сообщит об этом.

## Проверки

Из папки `backend`:

```powershell
python manage.py check
python manage.py test
```

Из корня проекта:

```powershell
cd frontend
npm run build
```
