#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
domain=${1:?Usage: sudo bash deploy/workers/prepare-host.sh PUBLIC_IPV4_OR_HOSTNAME}
[[ $domain =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ && $domain == *.* ]] || exit 1
base=/opt/dwell
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
install -d -m 0755 "$base" "$base/tls" "$base/app"
docker pull redis:7-alpine
redis_uid=$(docker run --rm redis:7-alpine id -u redis)
if [[ ! -e $base/redis-password ]]; then
  umask 077
  openssl rand -hex 32 > "$base/redis-password"
fi
password=$(cat "$base/redis-password")
[[ $password =~ ^[a-f0-9]{64}$ ]] || { echo 'Invalid existing Redis password.' >&2; exit 1; }
if [[ ! -e $base/redis.acl ]]; then
  printf 'user default on >%s ~* &* +@all\n' "$password" > "$base/redis.acl"
fi
chown "$redis_uid:$redis_uid" "$base/redis-password" "$base/redis.acl"
chmod 0400 "$base/redis-password" "$base/redis.acl"
if [[ ! -e $base/workers.env ]]; then
  sed -e "s/REPLACE_REDIS_PASSWORD/$password/" \
    "$source_dir/workers.env.example" > "$base/workers.env"
  chmod 0600 "$base/workers.env"
fi
if [[ ! -e $base/compose.env ]]; then
  printf 'REDIS_HOSTNAME=%s\n' "$domain" > "$base/compose.env"
  chmod 0600 "$base/compose.env"
else
  grep -qxF "REDIS_HOSTNAME=$domain" "$base/compose.env" || {
    echo 'Hostname differs from existing setup. Do not rotate credentials automatically.' >&2
    exit 1
  }
fi
echo 'Prepared /opt/dwell. Edit workers.env, issue TLS certificate, then deploy an image.'
