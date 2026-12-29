#!/bin/sh
# Starts the API with a new database: every start gives the same clean demo data.
set -e

# The cache holds ids from the database before this one.
php artisan cache:clear
php artisan migrate:fresh --seed --force
chown -R www-data:www-data storage

exec php-fpm8.3 --nodaemonize
