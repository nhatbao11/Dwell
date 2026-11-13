#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
base=/opt/dwell
domain=$(sed -n 's/^REDIS_HOSTNAME=//p' "$base/compose.env")
[[ $domain =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] || exit 1
redis_uid=$(docker run --rm redis:7-alpine id -u redis)
cert_dir="/etc/letsencrypt/live/$domain"
openssl x509 -in "$cert_dir/fullchain.pem" -noout -checkend 86400
install -m 0644 "$cert_dir/fullchain.pem" "$base/tls/fullchain.pem"
install -m 0644 /etc/ssl/certs/ca-certificates.crt "$base/tls/ca-certificates.crt"
install -o "$redis_uid" -g "$redis_uid" -m 0400 "$cert_dir/privkey.pem" "$base/tls/privkey.pem"
if [[ -f $base/image.env ]]; then
  docker compose --env-file "$base/compose.env" --env-file "$base/image.env" \
    -f "$base/app/compose.workers.yml" restart redis
fi
