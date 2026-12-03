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

# Prints the catalog revision from the public public_api_state row.
# Ingestion raises it only when catalog items are added, changed, or
# removed. Fails when the row cannot be read.
catalog_revision() {
    local env_file=$1 url key body
    url=$(sed -n 's/^VITE_SUPABASE_URL=//p' "$env_file" | tail -n 1 | tr -d "\"'")
    key=$(sed -n 's/^VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY=//p' "$env_file" | tail -n 1 | tr -d "\"'")
    [ -n "$url" ] && [ -n "$key" ] || return 1
    local auth=()
    # Legacy anon keys are JWTs and also go in the Authorization header.
    # Newer publishable keys must only be sent as apikey.
    case "$key" in eyJ*) auth=(-H "Authorization: Bearer $key") ;; esac
    body=$(curl -fsS --max-time 15 -H "apikey: $key" "${auth[@]}"         "$url/rest/v1/public_api_state?id=eq.1&select=catalog_revision") || return 1
    body=${body#'[{"catalog_revision":'}
    body=${body%'}]'}
    case "$body" in
        '' | *[!0-9]*) return 1 ;;
    esac
    printf '%s
' "$body"
}
