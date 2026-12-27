FROM php:8.4-fpm-alpine

# phpredis vient de son archive GitHub et non de `pecl install` : pecl.php.net est déjà tombé en panne
# pendant une mise à jour de sécurité de PHP. Version ET empreinte sont figées : pour monter de
# version, changer les deux (sha256sum de la nouvelle archive).
ARG PHPREDIS_VERSION=6.3.0
ARG PHPREDIS_SHA256=cb8f81df1a275599e4f8ddcfec7e1f65ed1953e6f5673649149fd680ebff4cad

# Dépendances du système
RUN apk add --no-cache \
    git \
    curl \
    libpng-dev \
    libjpeg-turbo-dev \
    libwebp-dev \
    libxml2-dev \
    libzip-dev \
    icu-dev \
    oniguruma-dev \
    postgresql-dev \
    autoconf \
    gcc \
    g++ \
    make \
    linux-headers

# Extensions PHP
RUN docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-configure intl \
    && docker-php-ext-install -j$(nproc) \
        pdo \
        pdo_pgsql \
        pgsql \
        intl \
        zip \
        opcache \
        gd \
        mbstring \
        xml \
        bcmath \
        sockets

# Extension Redis, depuis l'archive vérifiée
RUN curl -fsSL -o /tmp/phpredis.tar.gz "https://github.com/phpredis/phpredis/archive/refs/tags/${PHPREDIS_VERSION}.tar.gz" \
    && echo "${PHPREDIS_SHA256}  /tmp/phpredis.tar.gz" | sha256sum -c - \
    && mkdir /tmp/phpredis && tar -xzf /tmp/phpredis.tar.gz -C /tmp/phpredis --strip-components=1 \
    && (cd /tmp/phpredis && phpize && ./configure && make -j$(nproc) && make install) \
    && docker-php-ext-enable redis \
    && rm -rf /tmp/phpredis /tmp/phpredis.tar.gz

# Composer
COPY --from=composer:2.9 /usr/bin/composer /usr/bin/composer

# OPcache en développement : un fichier modifié est relu tout de suite
RUN echo "opcache.enable=1" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.enable_cli=1" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.memory_consumption=128" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.interned_strings_buffer=8" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.max_accelerated_files=4000" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.revalidate_freq=0" >> /usr/local/etc/php/conf.d/opcache.ini \
    && echo "opcache.validate_timestamps=1" >> /usr/local/etc/php/conf.d/opcache.ini

WORKDIR /var/www/html

# Jamais root dans le conteneur
RUN addgroup -g 1000 -S app && adduser -u 1000 -S app -G app
USER app

EXPOSE 9000

CMD ["php-fpm"]
