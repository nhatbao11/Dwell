#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
image=${1:?Usage: sudo bash deploy/workers/deploy.sh ghcr.io/OWNER/REPO-workers:COMMIT_SHA}
[[ $image =~ ^ghcr\.io/[a-z0-9._/-]+:[a-f0-9]{40}$ ]] || {
  echo 'Use a GHCR image with a full commit SHA tag.' >&2; exit 1;
}
base=/opt/dwell
exec 9>"$base/deploy.lock"
flock -n 9 || { echo 'Another deployment is running.' >&2; exit 1; }
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo_root=$(cd -- "$source_dir/../.." && pwd)
for file in workers.env compose.env redis.acl redis-password tls/fullchain.pem tls/privkey.pem tls/ca-certificates.crt; do
  [[ -s $base/$file ]] || { echo "Missing /opt/dwell/$file" >&2; exit 1; }
done
if grep -qE 'REPLACE_|USER:PASSWORD@HOST' "$base/workers.env"; then
  echo 'Fill all placeholders in workers.env before deployment.' >&2; exit 1
fi
# No git checkout, database migration, volume deletion, or infrastructure creation.
docker pull "$image"
if [[ $repo_root != "$base/app" ]]; then
  install -d "$base/app/deploy/workers"
  install -m 0644 "$repo_root/compose.workers.yml" "$base/app/compose.workers.yml"
  install -m 0644 "$source_dir/redis.conf" "$base/app/deploy/workers/redis.conf"
fi
previous=$(sed -n 's/^WORKERS_IMAGE=//p' "$base/image.env" 2>/dev/null || true)
export WORKERS_IMAGE="$image"
compose=(docker compose --env-file "$base/compose.env" -f "$base/app/compose.workers.yml")
if ! "${compose[@]}" up -d --wait --wait-timeout 180; then
  echo 'Startup checks failed. Retaining images and Redis data.' >&2
  if [[ -n $previous ]]; then
    export WORKERS_IMAGE="$previous"
    "${compose[@]}" up -d --no-deps --wait --wait-timeout 180 worker-mail worker-media
    echo 'Restored the previous worker image; inspect logs and infrastructure configuration.' >&2
  fi
  exit 1
fi
if [[ -n $previous && $previous != "$image" ]]; then
  printf 'WORKERS_IMAGE=%s\n' "$previous" > "$base/previous-image.env"
  chmod 0600 "$base/previous-image.env"
fi
printf 'WORKERS_IMAGE=%s\n' "$image" > "$base/image.env"
chmod 0600 "$base/image.env"
# Only this repository's worker images. Keep current + previous release for rollback.
keep_previous=$(sed -n 's/^WORKERS_IMAGE=//p' "$base/previous-image.env" 2>/dev/null || true)
repository=${image%:*}
while IFS= read -r candidate; do
  [[ $candidate == "$image" || $candidate == "$keep_previous" ]] && continue
  docker image rm "$candidate" || true
done < <(docker image ls "$repository" --format '{{.Repository}}:{{.Tag}}')
echo 'Workers passed startup checks. Current and previous images retained.'
