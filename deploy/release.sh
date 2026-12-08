#!/usr/bin/env bash
# Full release for code changes. Builds the checked-out code, stores the
# result as a new release folder, and puts it live with no downtime.
#
#   deploy/release.sh          build what is checked out now
#   deploy/release.sh --pull   git pull --ff-only first
#
# The live site keeps serving the current release the whole time. If the
# build, the checks, or the health check fail, nothing changes for visitors.
set -euo pipefail

DIR=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$DIR/.." && pwd)
SITE_ROOT=${SITE_ROOT:-/srv/rotations-lol}
# shellcheck source=/dev/null
[ -f "$SITE_ROOT/deploy.env" ] && . "$SITE_ROOT/deploy.env"
# shellcheck source=deploy/lib.sh
. "$DIR/lib.sh"

WWW="$SITE_ROOT/www"
STATE="$SITE_ROOT/state"
INCOMING="$SITE_ROOT/incoming"
mkdir -p "$WWW/releases" "$STATE" "$INCOMING" "$SITE_ROOT/nginx"

exec 8>"$SITE_ROOT/release.lock"
flock -w 1800 8 || fail "another release is still running"

cd "$REPO"
if [ "${1:-}" = "--pull" ]; then
    git pull --ff-only
fi
[ -f .env ] || fail ".env is missing in $REPO, so the build has no Supabase settings"

commit=$(git rev-parse --short HEAD)
id="$(date -u +%Y%m%dT%H%M%SZ)-$commit"
image="rotations-lol-build:$id"
staging="$INCOMING/$id"

# Read the catalog revision before building. If ingestion adds items during
# the build, the stored revision stays older and the next nightly run
# rebuilds again.
revision=$(catalog_revision "$REPO/.env" || true)

cleanup() {
    rm -rf "$staging"
    [ -n "${cid:-}" ] && docker rm -f "$cid" >/dev/null 2>&1 || true
    # The build image is only needed to copy dist/ out.
    docker image rm "$image" >/dev/null 2>&1 || true
}
trap cleanup EXIT

log "building release $id"
docker build --target builder --build-arg CACHE_BUST="$id" -t "$image" . ||
    fail "the build for $id failed"

cid=$(docker create "$image")
docker cp "$cid:/app/dist" "$staging"
docker rm "$cid" >/dev/null
cid=""

cp nginx.conf "$STATE/$id.nginx.conf"
echo "$commit" >"$STATE/$id.commit"
(cd "$staging/assets" && find . -type f | sort) >"$STATE/$id.assets"
mv "$staging" "$WWW/releases/$id"

if ! "$DIR/activate-release.sh" "$id"; then
    live=$(basename "$(readlink "$WWW/current" 2>/dev/null)" 2>/dev/null || true)
    if [ "$live" != "$id" ]; then
        rm -rf "${WWW:?}/releases/$id"
        rm -f "$STATE/$id".*
    fi
    exit 1
fi

[ -n "$revision" ] && echo "$revision" >"$STATE/catalog-revision"
log "done. Roll back with deploy/rollback.sh if anything looks wrong."
