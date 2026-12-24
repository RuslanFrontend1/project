#!/bin/sh
set -eu

python manage.py migrate --noinput
python manage.py bootstrap_admin
if [ "${LOAD_DEMO_CATALOG:-false}" = "true" ]; then
  python manage.py seed_products
fi
exec gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-10000}" --workers 2
