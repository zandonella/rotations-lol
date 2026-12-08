#!/usr/bin/env bash
# Usage: serve.sh [port] [distDir] [containerName]
# Serves ./dist with the repo's nginx.conf in a stock nginx:alpine container
# on http://localhost:8080. Usage: perf/scripts/serve.sh [port]
# The image bakes dist/ in (a bind mount of 16k files is slow on Docker Desktop).
set -euo pipefail
PORT="${1:-8080}"
DIST="${2:-dist}"
NAME="${3:-perf-nginx}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STAGE="$ROOT/perf/.stage"; rm -rf "$STAGE"; mkdir -p "$STAGE"
cp -r "$(cd "$ROOT" && cd "$DIST" && pwd)" "$STAGE/dist"
cp "$(cd "$(dirname "$0")/../.." && pwd)/nginx.conf" "$STAGE/nginx.conf"
cat > "$STAGE/Dockerfile" <<'DF'
FROM nginx:alpine
COPY dist /srv/site/current
COPY nginx.conf /etc/nginx/conf.d/default.conf
DF
docker rm -f "$NAME" >/dev/null 2>&1 || true
docker build -q -t "$NAME" "$(cygpath -m "$STAGE")" >/dev/null
docker run -d --rm --name "$NAME" -p "$PORT:80" "$NAME" >/dev/null
rm -rf "$STAGE" || true
for i in $(seq 1 120); do
  curl -sf "http://localhost:$PORT/" -o /dev/null && { echo "serving on http://localhost:$PORT"; exit 0; }
  sleep 1
done
echo "nginx did not come up" >&2; exit 1
