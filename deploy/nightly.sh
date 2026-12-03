#!/usr/bin/env bash
# Run by the rotations-lol-nightly systemd timer at 3:30 AM Eastern.
#
# Prerendered item pages and sitemap-items.xml are made at build time, so new
# skins only get them after a rebuild. Ingestion raises catalog_revision in
# the public public_api_state row whenever catalog items are added, changed,
# or removed. This reads that one number and runs deploy/release.sh only when
# it went up since the last release. Otherwise it does nothing.
#
# It never ships code that is not already live. If the checkout's commit
# differs from the live release's commit, or tracked files have local edits,
# it skips the rebuild and alerts instead.
set -euo pipefail

DIR=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$DIR/.." && pwd)
SITE_ROOT=${SITE_ROOT:-/srv/rotations-lol}
# A revision whose rebuild failed is not retried for this long, so one
# problem sends one alert instead of one every night.
RETRY_AFTER_MINUTES=${RETRY_AFTER_MINUTES:-1440}
# shellcheck source=/dev/null
[ -f "$SITE_ROOT/deploy.env" ] && . "$SITE_ROOT/deploy.env"
# shellcheck source=deploy/lib.sh
. "$DIR/lib.sh"

WWW="$SITE_ROOT/www"
STATE="$SITE_ROOT/state"

if [ ! -L "$WWW/current" ]; then
    log "no live release yet, so there is nothing to rebuild"
    exit 0
fi

if ! revision=$(catalog_revision "$REPO/.env"); then
    log "could not read the catalog revision, will try again next run"
    exit 0
fi

built=$(cat "$STATE/catalog-revision" 2>/dev/null || true)
if [ "$revision" = "$built" ]; then
    log "catalog revision $revision is already built"
    exit 0
fi

failed="$STATE/failed-revision"
if [ "$revision" = "$(cat "$failed" 2>/dev/null || true)" ] &&
    [ -n "$(find "$failed" -mmin -"$RETRY_AFTER_MINUTES" 2>/dev/null)" ]; then
    log "the rebuild for catalog revision $revision failed recently, so it waits"
    exit 0
fi

live=$(basename "$(readlink "$WWW/current")")
live_commit=$(cat "$STATE/$live.commit" 2>/dev/null || true)
checkout_commit=$(git -C "$REPO" rev-parse --short HEAD)
if [ "$checkout_commit" != "$live_commit" ]; then
    echo "$revision" >"$failed"
    fail "nightly rebuild skipped because the checkout is at $checkout_commit but the live site is at ${live_commit:-unknown}. Run deploy/release.sh to ship or check out $live_commit."
fi
if ! git -C "$REPO" diff --quiet HEAD --; then
    echo "$revision" >"$failed"
    fail "nightly rebuild skipped because tracked files in $REPO have local edits"
fi

log "catalog revision changed from ${built:-none} to $revision, rebuilding $checkout_commit"
if "$DIR/release.sh"; then
    rm -f "$failed"
else
    echo "$revision" >"$failed"
    exit 1
fi
