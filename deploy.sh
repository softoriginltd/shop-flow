#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose plugin is not installed."
  exit 1
fi

if [ ! -f ".env" ]; then
  echo "Missing .env file."
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

if [ -z "${DOMAIN:-}" ]; then
  echo "DOMAIN is missing in .env."
  exit 1
fi

if [ -z "${SSL_EMAIL:-}" ]; then
  echo "SSL_EMAIL is missing in .env."
  exit 1
fi

issue_ssl=false
if [ "${1:-}" = "--issue-ssl" ]; then
  issue_ssl=true
fi

echo "Building Docker images..."
docker compose build

echo "Starting application services..."
docker compose up -d db backend frontend nginx

if [ "$issue_ssl" = true ]; then
  echo "Requesting Let's Encrypt certificate for ${DOMAIN} and www.${DOMAIN}..."
  docker compose run --rm --entrypoint certbot certbot certonly \
    --webroot \
    -w /var/www/certbot \
    --email "$SSL_EMAIL" \
    --agree-tos \
    --no-eff-email \
    -d "$DOMAIN" \
    -d "www.$DOMAIN"

  echo "Restarting Nginx with the real SSL certificate..."
  docker compose restart nginx
fi

echo "Starting SSL renewal service..."
docker compose up -d certbot

echo "Deployment status:"
docker compose ps

echo "Done."
