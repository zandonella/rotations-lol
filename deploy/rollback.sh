#!/usr/bin/env bash
# Puts an earlier release back live with no downtime.
#
#   deploy/rollback.sh          list the kept releases
#   deploy/rollback.sh <id>     make that release live again
#
# The nightly rebuild skips while the checkout's commit differs from the
# live release, so a rollback to older code stays put until you deploy
# again. Rolling back to a release of the same commit does not stop it.
set -euo pipefail

DIR=$(cd "$(dirname "$0")" && pwd)
SITE_ROOT=${SITE_ROOT:-/srv/rotations-lol}
# shellcheck source=/dev/null
[ -f "$SITE_ROOT/deploy.env" ] && . "$SITE_ROOT/deploy.env"
# shellcheck source=deploy/lib.sh
. "$DIR/lib.sh"

WWW="$SITE_ROOT/www"
STATE="$SITE_ROOT/state"
live=$(basename "$(readlink "$WWW/current" 2>/dev/null)" 2>/dev/null || true)

if [ $# -eq 0 ]; then
    find "$WWW/releases" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r |
        while IFS= read -r id; do
            items=$(cat "$STATE/$id.items" 2>/dev/null || echo "?")
            marker=""
            [ "$id" = "$live" ] && marker="  (live)"
            printf '%s  %s item pages%s\n' "$id" "$items" "$marker"
        done
    exit 0
fi

exec 8>"$SITE_ROOT/release.lock"
flock -w 1800 8 || fail "another release is still running"

# An older release can have fewer items, which is expected here.
ALLOW_ITEM_DROP=1 "$DIR/activate-release.sh" "$1"
