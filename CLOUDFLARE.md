# Публикация магазина на Cloudflare Workers

API и база остаются на Render. Публикация фронтенда не переносит данные или секреты. Адрес API задаётся в `frontend/public/config.js`.

## Подключение GitHub

1. В Cloudflare откройте **Workers & Pages → Create application → From Git repository → Connect GitHub**. Подключите GitHub и разрешите доступ к репозиторию `RuslanFrontend1/project`.
2. Назовите Worker `velvet-void`. Выберите ветку `master`, корневую папку `frontend`, команду сборки `npm run build` и команду публикации `npx wrangler deploy`. При необходимости задайте переменную `NODE_VERSION` со значением `22`.
3. Запустите публикацию и скопируйте выданный адрес `https://….workers.dev`. Не вводите секреты Render в настройки Cloudflare.

Cloudflare Workers обслуживает маршруты React через `index.html` и отдельную админку по `/admin`. Worker из `frontend/worker.js` заранее добавляет заголовки страниц и карточек товаров, чтобы поисковые роботы и превью ссылок получали название, описание, canonical URL и JSON-LD до запуска JavaScript. `API_ORIGIN` в `frontend/wrangler.jsonc` должен совпадать с адресом Render API и `frontend/public/config.js`. После подключения новые коммиты в `master` запускают сборку автоматически. Используйте бесплатный тариф Workers Free.

## Подключение API

В Render в разделе Environment сервиса Django задайте `FRONTEND_BASE_URL` равным выданному HTTPS-адресу Workers без завершающего `/`. Перезапустите сервис. Этот адрес автоматически включается в разрешённые источники CORS. При использовании собственного домена укажите его вместо адреса Workers. Дополнительные разрешённые адреса можно перечислить через запятую в `FRONTEND_ORIGINS`.

Проверьте главную страницу, `/collection`, `/admin`, загрузку каталога и вход. Старый адрес Netlify по умолчанию не разрешён API. Если его нужно временно оставить, добавьте его в `FRONTEND_ORIGINS` вручную.
