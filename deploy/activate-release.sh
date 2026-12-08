#!/usr/bin/env bash
# Puts a built release live on the serving host without restarting nginx.
#
#   deploy/activate-release.sh <release-id>
#
# The release must already sit in $SITE_ROOT/www/releases/<release-id>, with
# its nginx config at $SITE_ROOT/state/<release-id>.nginx.conf. The script
# checks the build, carries the previous release's JS and CSS forward so open
# tabs keep working, installs the nginx config with a graceful reload when it
# changed, swaps the `current` symlink in one rename, checks the live site,
# and swaps back if that check fails. See deploy/README.md for the layout.
set -euo pipefail

SITE_ROOT=${SITE_ROOT:-/srv/rotations-lol}
CONTAINER=${CONTAINER:-rotations-lol}
HEALTH_URL=${HEALTH_URL:-http://127.0.0.1:3002}
KEEP_RELEASES=${KEEP_RELEASES:-3}
MIN_ITEMS=${MIN_ITEMS:-1000}
MIN_ITEM_RATIO=${MIN_ITEM_RATIO:-0.95}
# Set to 1 only when the item count is expected to drop, for example after
# a deliberate catalog cleanup.
ALLOW_ITEM_DROP=${ALLOW_ITEM_DROP:-0}

# shellcheck source=/dev/null
[ -f "$SITE_ROOT/deploy.env" ] && . "$SITE_ROOT/deploy.env"
DIR=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=deploy/lib.sh
. "$DIR/lib.sh"

id=${1:?usage: activate-release.sh <release-id>}
case "$id" in
    *[!A-Za-z0-9._-]*) fail "invalid release id: $id" ;;
esac

WWW="$SITE_ROOT/www"
STATE="$SITE_ROOT/state"
NGINX_DIR="$SITE_ROOT/nginx"
release="$WWW/releases/$id"
mkdir -p "$WWW/releases" "$STATE" "$NGINX_DIR"

exec 9>"$SITE_ROOT/activate.lock"
flock -w 600 9 || fail "another activation is still running"

[ -d "$release" ] || fail "release $id not found in $WWW/releases"
for file in index.html 200.html sitemap.xml sitemap-pages.xml sitemap-items.xml robots.txt; do
    [ -s "$release/$file" ] || fail "release $id is missing $file"
done
[ -d "$release/assets" ] || fail "release $id has no assets folder"
[ -s "$STATE/$id.nginx.conf" ] || fail "release $id has no nginx config"

items=$(grep -o '<loc>' "$release/sitemap-items.xml" | wc -l)
[ "$items" -ge "$MIN_ITEMS" ] || fail "release $id has only $items item pages"

previous=""
if [ -L "$WWW/current" ]; then
    previous=$(basename "$(readlink "$WWW/current")")
fi
if [ -n "$previous" ] && [ "$previous" = "$id" ]; then
    log "release $id is already live"
    exit 0
fi

if [ -n "$previous" ] && [ -f "$STATE/$previous.items" ] && [ "$ALLOW_ITEM_DROP" != 1 ]; then
    before=$(cat "$STATE/$previous.items")
    if ! awk -v now="$items" -v before="$before" -v ratio="$MIN_ITEM_RATIO" \
        'BEGIN { exit !(now >= before * ratio) }'; then
        fail "release $id has $items item pages, down from $before. Set ALLOW_ITEM_DROP=1 if that is expected."
    fi
fi

# The release scripts record which asset files the build itself produced.
# Only those are carried into the next release, so assets do not pile up.
if [ ! -f "$STATE/$id.assets" ]; then
    (cd "$release/assets" && find . -type f | sort) >"$STATE/$id.assets"
fi
echo "$items" >"$STATE/$id.items"

if [ -n "$previous" ] && [ -f "$STATE/$previous.assets" ]; then
    carried=0
    while IFS= read -r file; do
        source="$WWW/releases/$previous/assets/$file"
        target="$release/assets/$file"
        if [ -f "$source" ] && [ ! -e "$target" ]; then
            mkdir -p "$(dirname "$target")"
            cp -p "$source" "$target"
            carried=$((carried + 1))
        fi
    done <"$STATE/$previous.assets"
    log "carried $carried asset files forward from $previous"
fi

# nginx reads its config from $NGINX_DIR. Install the release's config only
# when it changed, test it inside the running container, and reload
# gracefully so open connections finish on the old workers.
config_changed=0
if ! cmp -s "$STATE/$id.nginx.conf" "$NGINX_DIR/default.conf" 2>/dev/null; then
    config_changed=1
    [ -f "$NGINX_DIR/default.conf" ] && cp -p "$NGINX_DIR/default.conf" "$NGINX_DIR/default.conf.previous"
    cp "$STATE/$id.nginx.conf" "$NGINX_DIR/default.conf.next"
    mv -f "$NGINX_DIR/default.conf.next" "$NGINX_DIR/default.conf"
fi

swap_to() {
    ln -sfn "releases/$1" "$WWW/current.next"
    mv -Tf "$WWW/current.next" "$WWW/current"
}

restore_config() {
    if [ "$config_changed" = 1 ] && [ -f "$NGINX_DIR/default.conf.previous" ]; then
        mv -f "$NGINX_DIR/default.conf.previous" "$NGINX_DIR/default.conf"
        docker exec "$CONTAINER" nginx -s reload >/dev/null 2>&1 || true
    fi
}

container_running=0
if docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true; then
    container_running=1
fi

if [ "$config_changed" = 1 ] && [ "$container_running" = 1 ]; then
    if ! docker exec "$CONTAINER" nginx -t >/dev/null 2>&1; then
        restore_config
        fail "nginx rejected the config in release $id"
    fi
fi

swap_to "$id"
if [ "$config_changed" = 1 ] && [ "$container_running" = 1 ]; then
    docker exec "$CONTAINER" nginx -s reload >/dev/null
fi

if [ "$container_running" = 1 ]; then
    healthy=1
    for path in / /sales /sitemap.xml; do
        if ! curl -fsS -o /dev/null --max-time 10 "$HEALTH_URL$path"; then
            healthy=0
            log "health check failed for $path"
        fi
    done
    if [ "$healthy" = 0 ]; then
        if [ -n "$previous" ]; then
            swap_to "$previous"
            restore_config
            fail "release $id failed its health check, so $previous is live again"
        fi
        fail "release $id failed its health check and there is no earlier release"
    fi
else
    log "container $CONTAINER is not running, so the health check was skipped"
fi

# Keep the live release plus the newest $KEEP_RELEASES others for rollback.
live=$(basename "$(readlink "$WWW/current")")
find "$WWW/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r |
    { grep -vx "$live" || true; } | tail -n +$((KEEP_RELEASES + 1)) |
    while IFS= read -r old; do
        rm -rf "${WWW:?}/releases/$old"
        rm -f "$STATE/$old".*
    done
rm -f "$NGINX_DIR/default.conf.previous"

log "release $id is live with $items item pages (previous: ${previous:-none})"
notify "Rotations.lol release $id is live with $items item pages."
