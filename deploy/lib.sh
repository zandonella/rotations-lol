# Shared helpers for the deploy scripts. Source this file, do not run it.

log() {
    printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >&2
}

# Posts to Discord when DEPLOY_DISCORD_WEBHOOK_URL is set. Failures to post
# never fail the deploy.
notify() {
    [ -n "${DEPLOY_DISCORD_WEBHOOK_URL:-}" ] || return 0
    local body
    body=$(printf '%s' "$1" | python3 -c 'import json, sys; print(json.dumps({"content": sys.stdin.read()[:1900]}))') || return 0
    curl -fsS -o /dev/null --max-time 10 -H 'Content-Type: application/json' \
        -d "$body" "$DEPLOY_DISCORD_WEBHOOK_URL" || log "could not post to Discord"
}

fail() {
    log "error: $*"
    notify "Rotations.lol deploy failed: $*"
    exit 1
}

# Read the revision used by the cached export.
catalog_revision() {
    local body
    body=$(curl -fsS --max-time 15 https://api.rotations.lol/v1/catalog/revision) || return 1
    case "$body" in
        '' | *[!0-9]*) return 1 ;;
    esac
    printf '%s
' "$body"
}
