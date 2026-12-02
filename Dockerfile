FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libcurl4-openssl-dev \
    && docker-php-ext-install curl \
    && rm -rf /var/lib/apt/lists/*

COPY index.HTML /var/www/html/index.html
COPY index.HTML /var/www/html/index.HTML
COPY style.css script.js petit-dejeuner-ticket.jpg dejeuner-ticket.jpg /var/www/html/
COPY backend/*.php /var/www/html/backend/

EXPOSE 80
