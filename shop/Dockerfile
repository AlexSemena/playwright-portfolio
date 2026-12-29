# syntax=docker/dockerfile:1

# Builds a private copy of Toolshop to test against. shop/compose.yml starts it.
#
# The shop's code is not in this repo: the build downloads one fixed commit of it from GitHub.
# The shop's license allows a private, non-commercial copy, but no public one.
# So do not push these images to a registry, and do not upload them as CI artifacts.
ARG SHOP_REPO=https://github.com/testsmith-io/practice-software-testing.git
ARG SHOP_COMMIT=ad841089801f45233bc37338763f497362388e9c

# ---- The shop's API: PHP 8.3 and Laravel ----
# Ubuntu 24.04 has PHP 8.3 and its extensions as packages, so the build does not compile them.
FROM ubuntu:24.04 AS api
RUN apt-get update \
  && apt-get install --yes --no-install-recommends \
    ca-certificates unzip php8.3-cli php8.3-fpm php8.3-curl php8.3-gd php8.3-intl php8.3-mbstring php8.3-mysql php8.3-xml php8.3-zip \
  && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

WORKDIR /var/www
ARG SHOP_REPO SHOP_COMMIT
ADD ${SHOP_REPO}#${SHOP_COMMIT}:sprint5/API ./
# The shop needs FFI and the plugins only for its own contract tests.
ENV COMPOSER_ALLOW_SUPERUSER=1
RUN composer install --no-dev --no-interaction --no-progress --no-plugins --ignore-platform-req=ext-ffi \
  && chown -R www-data:www-data storage bootstrap/cache

COPY php-fpm.conf /etc/php/8.3/fpm/pool.d/www.conf
COPY start-api.sh /usr/local/bin/start-api
CMD ["start-api"]

# ---- The shop's UI: Angular ----
FROM node:22-alpine AS ui
WORKDIR /ui
ARG SHOP_REPO SHOP_COMMIT
ADD ${SHOP_REPO}#${SHOP_COMMIT}:sprint5/UI ./
ENV NG_CLI_ANALYTICS=false
RUN npm ci --legacy-peer-deps --no-audit --no-fund
# The production build calls the public API. The development build calls http://localhost:8091.
RUN npx ng build --configuration development

# ---- nginx: serves the UI on port 4200 and passes API calls on port 8091 to PHP ----
FROM nginx:1.29-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=ui /ui/dist/toolshop /usr/share/nginx/html
