#!/bin/sh
set -e
cd /app

# Struktur folder storage (volume kosong saat pertama kali dibuat)
mkdir -p storage/app/public storage/app/private storage/framework/cache/data \
         storage/framework/sessions storage/framework/views storage/logs

[ -e public/storage ] || php artisan storage:link --quiet

if [ "$RUN_MIGRATIONS" = "1" ]; then
  php artisan migrate --force
fi

php artisan config:cache --quiet
php artisan route:cache --quiet
php artisan view:cache --quiet

exec "$@"
