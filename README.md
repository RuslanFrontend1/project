# VELVET & VOID

Магазин разделён на независимые части:

- `frontend/` — React-магазин на Vite и отдельная HTML-админка. Публикация настроена на Cloudflare Workers; см. [инструкцию](CLOUDFLARE.md).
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
4. При первом запуске сервис выполнит миграции. Демо-каталог автоматически не создаётся; добавьте товары в админке после настройки администратора.
5. Для автоматического создания администратора задайте `DJANGO_SUPERUSER_EMAIL` и `DJANGO_SUPERUSER_PASSWORD`. Команда не меняет существующий аккаунт. Если значения не заданы, создайте администратора в Render Shell командой `python manage.py createsuperuser`.
6. Проверьте `https://<ваш-api>.onrender.com/api/health` — ответ должен содержать `"ok": true` и `"database": "ok"`.

Для кодов входа на бесплатном Render можно использовать Resend через HTTPS API: создайте API key, подтвердите домен отправителя, которым вы владеете, и задайте в Render `RESEND_API_KEY` и `DEFAULT_FROM_EMAIL` с адресом этого домена. `gmail.com` нельзя добавить как свой домен отправки: Resend требует подтвердить DNS-записи домена ([инструкция Resend для Cloudflare DNS](https://resend.com/docs/guides/dns/cloudflare)). Ключ храните только в Render Environment, не в репозитории. Приложение пробует настроенные почтовые провайдеры. Для Gmail API включите Gmail API в Google Cloud, создайте OAuth-клиент, получите refresh token с областью `https://www.googleapis.com/auth/gmail.send` и задайте в Render `EMAIL_HOST_USER`, `GMAIL_API_CLIENT_ID`, `GMAIL_API_CLIENT_SECRET` и `GMAIL_API_REFRESH_TOKEN`. `EMAIL_HOST_USER`/`DEFAULT_FROM_EMAIL` должны соответствовать почтовому ящику Gmail, выдавшему разрешение.

`render.yaml` не создаёт базу данных автоматически. Важно: [бесплатная PostgreSQL-база Render истекает через 30 дней](https://render.com/docs/free#free-postgres), а после истечения данные удаляются после льготного периода. Простое создание новой базы повторяет эту проблему. [Render Free Web Service засыпает после 15 минут без запросов](https://render.com/docs/free#spinning-down-on-idle), а пробуждение может занять около минуты. Если бюджет строго $0, можно подключить совместимую PostgreSQL-базу другого провайдера; например, [Neon Free](https://neon.com/docs/introduction/plans) сейчас включает до 1 ГБ, 100 CU-часов и 5 ГБ исходящего трафика на проект, но приостанавливает вычисления после пяти минут простоя. Перед переключением экспортируйте текущую базу и измените `DATABASE_URL` в Render. Бесплатные планы не обещают постоянную доступность или автоматическое восстановление магазина после исчерпания лимитов; порядок резервного копирования и передачи описан в [HANDOFF.md](HANDOFF.md).

### Фронтенд на Cloudflare Workers

`frontend/wrangler.jsonc` публикует только собранную папку `frontend/dist/`. После создания Render API:

1. Проверьте `apiBaseUrl` в `frontend/public/config.js`.
2. Разверните корень `frontend/` на Cloudflare Workers, выполнив `npm run build` и `npx wrangler deploy`.
3. Убедитесь, что адрес Workers совпадает с `FRONTEND_BASE_URL` и `FRONTEND_ORIGINS` у Render. Если адрес отличается, обновите обе переменные и перезапустите Render-сервис.

Пункты верхнего меню открывают отдельные маршруты (`/collection`, `/story`, `/reviews`, `/faq`, `/atelier`); Workers направляет их в React-приложение без смены URL. Документы магазина доступны по `/terms`, `/delivery`, `/returns` и `/privacy`; перед запуском реальных продаж проверьте и заполните их данными продавца.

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

Stripe Checkout выключен по умолчанию. Для тестовой настройки задайте `STRIPE_ENABLED=true`, тестовый `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` и валюту, поддерживаемую Stripe для вашего аккаунта. Добавьте webhook `https://<ваш-api>.onrender.com/api/payments/stripe/webhook` для событий Checkout Session. Для реальных списаний дополнительно требуется `STRIPE_LIVE_PAYMENTS_ENABLED=true`. В [списке доступных стран Stripe](https://stripe.com/global) Кыргызстан сейчас отсутствует, поэтому местный продавец не может открыть стандартный Stripe-аккаунт. Не включайте live-режим только заменой ключа. Пока провайдер не настроен, вариант оплаты картой недоступен.

MBANK / O! Банк доступен как ручной способ оплаты. Если `MBANK_PAYMENT_INSTRUCTIONS` задан в Render, покупатель увидит эти реквизиты; без них после оформления менеджер связывается с покупателем и отправляет инструкции отдельно. Администратор подтверждает оплату вручную в панели заказов.

Этот вариант является переводом с ручным подтверждением, а не автоматической онлайн-оплатой. Не выдавайте заказ как оплаченный, пока поступление денег не проверено. Для автоматического QR/карточного платежа нужен договор с местным эквайером, sandbox/API-документация и отдельная интеграция. На момент проверки подключение GoPay для сайтов временно приостановлено; у Элдик Банка и FINCA заявлены услуги интернет-эквайринга по договору. До получения актуальной документации и реквизитов мерчанта платёжные настройки оставлены выключенными. Смотрите [статус готовности](HANDOFF.md#онлайн-оплата).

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
