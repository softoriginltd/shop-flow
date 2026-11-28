#!/bin/sh
set -e

CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"

if [ -z "${DOMAIN}" ]; then
    echo "DOMAIN is required"
    exit 1
fi

if [ ! -f "${CERT_DIR}/fullchain.pem" ] || [ ! -f "${CERT_DIR}/privkey.pem" ]; then
    echo "Creating temporary self-signed certificate for ${DOMAIN}"
    mkdir -p "${CERT_DIR}"
    openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
        -keyout "${CERT_DIR}/privkey.pem" \
        -out "${CERT_DIR}/fullchain.pem" \
        -subj "/CN=${DOMAIN}"
fi