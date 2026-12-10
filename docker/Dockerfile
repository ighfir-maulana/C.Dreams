# syntax=docker/dockerfile:1
# Image produksi C.Dreams: FrankenPHP (Caddy + PHP 8.3, HTTPS otomatis) + ffmpeg.
# Dipakai oleh tiga service di docker-compose.yml: app (web), worker (queue), scheduler.

# 1) Build aset React/Vite
FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.js tsconfig*.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

# 2) Dependensi Composer (tanpa paket dev)
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --optimize --no-dev --no-scripts

# 3) Runtime
FROM dunglas/frankenphp:1-php8.3-alpine
RUN install-php-extensions pdo_mysql gd exif opcache pcntl zip intl bcmath \
    && apk add --no-cache ffmpeg
WORKDIR /app
COPY docker/php.ini $PHP_INI_DIR/conf.d/zz-cdreams.ini
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY docker/entrypoint.sh /usr/local/bin/cdreams-entrypoint
COPY --from=vendor /app /app
COPY --from=assets /app/public/build /app/public/build
RUN chmod +x /usr/local/bin/cdreams-entrypoint \
    && rm -f public/hot \
    && php artisan package:discover --ansi
ENTRYPOINT ["cdreams-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]
